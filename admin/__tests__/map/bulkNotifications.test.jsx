/**
 * Bulk notifications: the map follows the typed point and draws the radius (B55), and Clear
 * puts the point back on Gujarat's centre, which the map then follows.
 *
 * @jest-environment jsdom
 */

import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import BulkNotificationsPage from '../../app/dashboard/bulk-notifications/page';

const mockCircles = [];
const mockPans = [];
jest.mock('@/components/map/CivicMap', () => ({
  CivicMap: ({ children }) => <div>{children}</div>,
  MapMarker: () => null,
  MapCircle: (props) => {
    mockCircles.push(props);
    return null;
  },
}));
jest.mock('@/components/map/PanToPosition', () => (props) => {
  mockPans.push(props);
  return null;
});

beforeEach(() => {
  mockCircles.length = 0;
  mockPans.length = 0;
});

it('pans to typed coordinates, draws the radius and clears back to the centre', async () => {
  render(<BulkNotificationsPage />);

  fireEvent.change(screen.getByLabelText('Latitude'), { target: { value: '21.1702' } });
  fireEvent.change(screen.getByLabelText('Longitude'), { target: { value: '72.8311' } });
  fireEvent.change(screen.getByLabelText('Exact radius (km)'), { target: { value: '3' } });

  expect(mockPans.at(-1)).toEqual({ lat: 21.1702, lng: 72.8311 });
  expect(mockCircles.at(-1)).toEqual({ center: { lat: 21.1702, lng: 72.8311 }, radiusKm: 3 });

  await userEvent.click(screen.getByRole('button', { name: 'Clear' }));
  expect(mockPans.at(-1)).toEqual({ lat: 22.2587, lng: 71.1924 });
});
