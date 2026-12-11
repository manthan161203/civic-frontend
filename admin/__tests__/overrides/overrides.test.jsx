/**
 * Overrides needed a pasted UUID for the place, showed ids instead of names, and printed the
 * server's validator wording ("Input should be a valid UUID, invalid character…") (B57).
 *
 * @jest-environment jsdom
 */

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiError } from '@civic/api-client';

import AdminOverridesPage from '../../app/dashboard/admin-overrides/page';
import { ConfirmProvider } from '@/components/ui/ConfirmDialog';
import { qk } from '@/api/queryKeys';
import { adminOversightApi } from '@/features/adminOversight/adminOversight.api';
import { adminPeopleApi } from '@/features/adminPeople/adminPeople.api';
import {
  buildPlainFieldMessage,
  parseScopeLevel,
  toPlainOverrideError,
} from '@/features/adminOversight/overrides.utils';
import { useAuthStore } from '@/store/authStore';

const TREE = [
  {
    id: 'district-1',
    name: 'ZZ Test District',
    talukas: [
      {
        id: 'taluka-1',
        name: 'ZZ Test Taluka',
        wards: [
          { id: 'ward-1', name: 'ZZ Test Ward 1', ward_number: 1 },
          { id: 'ward-2', name: 'ZZ Test Ward 2', ward_number: 2 },
        ],
      },
    ],
  },
  { id: 'district-2', name: 'Surat', talukas: [] },
];

const GRANT = {
  id: 'grant-1',
  granted_to_admin_id: 'admin-7',
  admin_name: 'ZZ Test Ward Admin',
  scope_level: 'ward',
  target_scope_id: '8bfcf7e8-0000-0000-0000-000000000000',
  target_scope_name: 'ZZ Test Ward 2',
  reason: 'Cover for leave',
  override_until: null,
  created_at: '2026-12-10T10:00:00Z',
};

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  queryClient.setQueryData(qk.locations.all, TREE);
  return render(
    <QueryClientProvider client={queryClient}>
      <ConfirmProvider>
        <AdminOverridesPage />
      </ConfirmProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  useAuthStore.setState({ user: { id: 'me', role: 'admin' }, isAuthenticated: true, isLoading: false });
  jest.spyOn(adminOversightApi, 'listOverrides').mockResolvedValue({ items: [GRANT], total: 1, page: 1, size: 20 });
  jest.spyOn(adminOversightApi, 'listOverrideAudit').mockResolvedValue({
    items: [
      {
        id: 'log-1',
        admin_id: '571489e8-0000-0000-0000-000000000000',
        admin_name: 'ZZ Test Ward Admin',
        admin_role: 'ward_admin',
        target_scope: 'ward:8bfcf7e8-0000-0000-0000-000000000000',
        target_scope_name: 'ZZ Test Ward 2',
        accessed_resource_type: 'issue',
        reason: 'Cover for leave',
        created_at: '2026-12-10T11:00:00Z',
        is_active: true,
      },
    ],
    total: 1,
    page: 1,
    size: 50,
  });
  jest.spyOn(adminPeopleApi, 'listAdmins').mockResolvedValue({
    items: [
      { id: 'admin-7', name: 'ZZ Test Ward Admin', role: 'ward_admin' },
      { id: 'admin-8', name: 'Rajkot Taluka Admin', role: 'taluka_admin' },
    ],
    total: 2,
    page: 1,
    size: 100,
  });
});

afterEach(() => jest.restoreAllMocks());

it('names the admin and the place in the grant list and the audit log', async () => {
  renderPage();
  expect(await screen.findByText('ZZ Test Ward 2')).toBeInTheDocument();
  expect(screen.queryByText(/8bfcf7e8/)).not.toBeInTheDocument();

  await userEvent.click(screen.getByRole('tab', { name: 'Audit log' }));
  expect(await screen.findAllByText('ZZ Test Ward Admin')).not.toHaveLength(0);
  expect(screen.queryByText(/571489e8/)).not.toBeInTheDocument();
});

it('grants an override picked by name and place, not by id', async () => {
  jest.spyOn(adminOversightApi, 'grantOverride').mockResolvedValue(GRANT);
  renderPage();
  await userEvent.click(await screen.findByRole('button', { name: /Grant override/ }));
  // The dialog moves focus into itself a frame after opening; typing before that goes elsewhere.
  await waitFor(() => expect(screen.getByRole('dialog')).toContainElement(document.activeElement));

  await userEvent.type(await screen.findByRole('searchbox', { name: 'Search admin' }), 'ward');
  const adminSelect = screen.getByRole('combobox', { name: /^Admin/ });
  await waitFor(() => expect(within(adminSelect).getAllByRole('option')).toHaveLength(2));
  await userEvent.selectOptions(adminSelect, 'admin-7');

  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'District' }), 'district-1');
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Ward' }), 'ward-2');
  await userEvent.type(screen.getByLabelText(/^Reason/), 'Cover for leave');
  await userEvent.click(screen.getByRole('button', { name: 'Grant access' }));

  await waitFor(() =>
    expect(adminOversightApi.grantOverride).toHaveBeenCalledWith({
      target_admin_id: 'admin-7',
      scope_level: 'ward',
      target_scope_id: 'ward-2',
      reason: 'Cover for leave',
      duration_minutes: null,
    }),
  );
});

describe('overrides.utils', () => {
  it('replaces validator wording with plain words and keeps a plain server message', () => {
    expect(
      buildPlainFieldMessage('body.target_scope_id', 'Input should be a valid UUID, invalid character: found `n` at 0'),
    ).toBe('Pick the place to open up from the lists.');
    expect(buildPlainFieldMessage('reason', 'Explain why')).toBe('Explain why');
  });

  it('rewrites every field of a 422', () => {
    const plain = toPlainOverrideError(
      new ApiError({
        kind: 'validation',
        status: 422,
        message: 'Check the highlighted fields.',
        fieldErrors: { 'body.target_admin_id': 'Input should be a valid UUID' },
      }),
    );
    expect(plain.fieldErrors).toEqual({ target_admin_id: 'Pick the admin from the list.' });
    expect(plain.status).toBe(422);
  });

  it('reads the level of an audit entry', () => {
    expect(parseScopeLevel('taluka:abc')).toBe('taluka');
    expect(parseScopeLevel('')).toBeNull();
  });
});
