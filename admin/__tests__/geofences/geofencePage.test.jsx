/**
 * Geofences (B56): the header count stayed at 1 after the last zone was deleted, and a zone
 * could not be edited, alerted or inspected. These cover the count, the helpers, editing and
 * sending an alert with a confirm.
 *
 * @jest-environment jsdom
 */

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import GeofenceAdminPage from '../../app/dashboard/geofence/page';
import { ConfirmProvider } from '@/components/ui/ConfirmDialog';
import { adminCommsApi } from '@/features/adminComms/adminComms.api';
import {
  findPageAfterDelete,
  parseZoneForm,
  removeZoneFromPage,
} from '@/features/adminComms/geofences.utils';

// The map libraries need a browser canvas; the page's own logic does not.
jest.mock('@/components/map/CivicMap', () => ({
  CivicMap: ({ children }) => <div data-testid="map">{children}</div>,
  MapCircle: () => null,
  MapMarker: () => null,
  useCivicMap: () => ({ isReady: false }),
}));
jest.mock('@/components/map/PanToPosition', () => () => null);

const ZONE = {
  id: 'zone-1',
  name: 'TEST zone 1',
  latitude: 22.4244,
  longitude: 71.1992,
  radius_km: 0.3,
  created_by_name: 'State Admin',
  created_at: '2026-12-10T10:00:00Z',
};

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <ConfirmProvider>
        <GeofenceAdminPage />
      </ConfirmProvider>
    </QueryClientProvider>,
  );
}

const headerCount = () => within(screen.getByRole('heading', { level: 1 }).parentElement).queryByText(/^\d+$/);

afterEach(() => jest.restoreAllMocks());

describe('geofences.utils', () => {
  it('lowers the total with the deleted zone', () => {
    const zonePage = { items: [ZONE], total: 1, page: 1, size: 6 };
    expect(removeZoneFromPage(zonePage, 'zone-1')).toEqual({ items: [], total: 0, page: 1, size: 6 });
    expect(removeZoneFromPage(zonePage, 'other')).toBe(zonePage);
    expect(removeZoneFromPage(undefined, 'zone-1')).toBeUndefined();
  });

  it('steps back a page when the last zone on it went', () => {
    expect(findPageAfterDelete(3, 0)).toBe(2);
    expect(findPageAfterDelete(1, 0)).toBe(1);
    expect(findPageAfterDelete(2, 4)).toBe(2);
  });

  it('explains a bad zone in plain words', () => {
    const valid = { name: 'Market', latitude: '22.3', longitude: '70.8', radius_km: '1' };
    expect(parseZoneForm(valid)).toEqual({ zone: { name: 'Market', latitude: 22.3, longitude: 70.8, radius_km: 1 } });
    expect(parseZoneForm({ ...valid, name: ' ' })).toEqual({ error: 'Give the zone a name.' });
    expect(parseZoneForm({ ...valid, latitude: '95' })).toEqual({ error: 'Latitude must be between -90 and 90.' });
    expect(parseZoneForm({ ...valid, radius_km: '0' })).toEqual({ error: 'The radius must be more than 0 km.' });
  });
});

it('drops the header count when the last zone is deleted', async () => {
  // The first load has one zone; the refetch after the delete never answers, so what the
  // header shows comes from the page itself.
  jest
    .spyOn(adminCommsApi, 'listGeofences')
    .mockResolvedValueOnce({ items: [ZONE], total: 1, page: 1, size: 6 })
    .mockImplementation(() => new Promise(() => {}));
  jest.spyOn(adminCommsApi, 'deleteGeofence').mockResolvedValue(null);
  renderPage();

  await screen.findByText('TEST zone 1');
  expect(headerCount()).toHaveTextContent('1');

  await userEvent.click(screen.getByRole('button', { name: 'Delete TEST zone 1' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Delete zone' }));

  await waitFor(() => expect(headerCount()).toHaveTextContent('0'));
  expect(adminCommsApi.deleteGeofence).toHaveBeenCalledWith('zone-1');
});

it('edits a zone with PATCH', async () => {
  jest.spyOn(adminCommsApi, 'listGeofences').mockResolvedValue({ items: [ZONE], total: 1, page: 1, size: 6 });
  jest.spyOn(adminCommsApi, 'updateGeofence').mockResolvedValue({ ...ZONE, radius_km: 1 });
  renderPage();

  await userEvent.click(await screen.findByRole('button', { name: 'Edit TEST zone 1' }));
  const radius = screen.getByLabelText(/^Radius/);
  await userEvent.clear(radius);
  await userEvent.type(radius, '1');
  await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

  await waitFor(() =>
    expect(adminCommsApi.updateGeofence).toHaveBeenCalledWith('zone-1', {
      name: 'TEST zone 1',
      latitude: 22.4244,
      longitude: 71.1992,
      radius_km: 1,
    }),
  );
  // Let the dialog close before the next test opens one.
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument());
});

it('sends an alert to the zone only after confirming', async () => {
  jest.spyOn(adminCommsApi, 'listGeofences').mockResolvedValue({ items: [ZONE], total: 1, page: 1, size: 6 });
  jest
    .spyOn(adminCommsApi, 'sendGeofenceAlert')
    .mockResolvedValue({ id: 'alert-1', recipients_notified: 4, recipients_failed: 0 });
  renderPage();

  await userEvent.click(await screen.findByRole('button', { name: 'Send alert to this zone' }));
  // Set directly: in jsdom, userEvent.type closed this dialog when the edit test ran first,
  // though not when this test ran alone. The send and its confirm are what is under test.
  fireEvent.change(await screen.findByLabelText(/^Title/), { target: { value: 'Water cut' } });
  fireEvent.change(screen.getByLabelText(/^Message/), { target: { value: 'No water after 6 pm.' } });
  await userEvent.click(screen.getByRole('button', { name: 'Send alert' }));

  expect(await screen.findByText('Send to everyone inside TEST zone 1?')).toBeInTheDocument();
  expect(adminCommsApi.sendGeofenceAlert).not.toHaveBeenCalled();
  const dialogs = screen.getAllByRole('dialog');
  await userEvent.click(within(dialogs[dialogs.length - 1]).getByRole('button', { name: 'Send alert' }));

  await waitFor(() =>
    expect(adminCommsApi.sendGeofenceAlert).toHaveBeenCalledWith({
      geofence_id: 'zone-1',
      title: 'Water cut',
      body: 'No water after 6 pm.',
    }),
  );
});

it('shows the zone’s alert history and workers', async () => {
  jest.spyOn(adminCommsApi, 'listGeofences').mockResolvedValue({ items: [ZONE], total: 1, page: 1, size: 6 });
  jest.spyOn(adminCommsApi, 'listGeofenceAlerts').mockResolvedValue({
    items: [
      {
        id: 'alert-1',
        title: 'Road closed',
        body: 'Use the bypass.',
        recipients_notified: 3,
        recipients_failed: 0,
        sent_by_name: 'State Admin',
        created_at: '2026-12-10T10:00:00Z',
      },
    ],
    total: 1,
    page: 1,
    size: 10,
  });
  jest.spyOn(adminCommsApi, 'listGeofenceWorkers').mockResolvedValue({
    geofence: ZONE,
    total: 1,
    fresh: 1,
    stale_after_minutes: 30,
    workers: [{ id: 'worker-1', name: 'Ravi', is_online: true, distance_km: 0.12, is_stale: false }],
  });
  renderPage();

  await userEvent.click(await screen.findByRole('button', { name: 'Alerts and workers' }));
  expect(await screen.findByText('Road closed')).toBeInTheDocument();
  expect(adminCommsApi.listGeofenceAlerts).toHaveBeenCalledWith('zone-1', 1, 10, expect.anything());

  await userEvent.click(screen.getByRole('tab', { name: 'Workers inside' }));
  expect(await screen.findByText('Ravi')).toBeInTheDocument();
});
