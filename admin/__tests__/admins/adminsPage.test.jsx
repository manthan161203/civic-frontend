/**
 * The Admins list.
 *
 * Jurisdiction showed only the level ("Ward"), Status showed presence ("Online")
 * for accounts that had never signed in (B18), and "Remove admin" promised it
 * could not be undone while it only deactivated, with no way back (B71).
 *
 * @jest-environment jsdom
 */

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import AdminsPage from '../../app/dashboard/admins/page';
import { ConfirmProvider } from '@/components/ui/ConfirmDialog';
import { qk } from '@/api/queryKeys';
import { adminPeopleApi } from '@/features/adminPeople/adminPeople.api';
import { useAuthStore } from '@/store/authStore';

const TREE = [
  {
    id: 'district-1',
    name: 'Rajkot',
    talukas: [{ id: 'taluka-1', name: 'Gondal', wards: [{ id: 'ward-1', name: 'Raiya', ward_number: 2 }] }],
  },
];

const ACTIVE_ADMIN = {
  id: 'admin-1',
  name: 'Asha Patel',
  phone: '+919800000001',
  role: 'taluka_admin',
  district_id: 'district-1',
  taluka_id: 'taluka-1',
  is_active: true,
  is_online: false,
  created_at: '2026-12-01T00:00:00Z',
};

const DEACTIVATED_ADMIN = {
  id: 'admin-2',
  name: 'Ravi Shah',
  phone: '+919800000002',
  role: 'ward_admin',
  district_id: 'district-1',
  taluka_id: 'taluka-1',
  ward_id: 'ward-1',
  is_active: false,
  is_online: false,
  created_at: '2026-12-01T00:00:00Z',
};

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  queryClient.setQueryData(qk.locations.all, TREE);
  return render(
    <QueryClientProvider client={queryClient}>
      <ConfirmProvider>
        <AdminsPage />
      </ConfirmProvider>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  useAuthStore.setState({ user: { id: 'me', role: 'district_admin', district_id: 'district-1' }, isAuthenticated: true, isLoading: false });
  jest
    .spyOn(adminPeopleApi, 'listAdmins')
    .mockResolvedValue({ items: [ACTIVE_ADMIN, DEACTIVATED_ADMIN], total: 2, page: 1, size: 20 });
});

afterEach(() => jest.restoreAllMocks());

it('names the place each admin runs and whether the account is active', async () => {
  renderPage();

  const activeRow = (await screen.findByText('Asha Patel')).closest('tr');
  expect(within(activeRow).getByText('Gondal')).toBeInTheDocument();
  expect(within(activeRow).getByText('Active')).toBeInTheDocument();
  expect(within(activeRow).queryByText('Online')).not.toBeInTheDocument();

  const deactivatedRow = screen.getByText('Ravi Shah').closest('tr');
  expect(within(deactivatedRow).getByText('Raiya')).toBeInTheDocument();
  expect(within(deactivatedRow).getByText('Deactivated')).toBeInTheDocument();
});

it('reactivates a deactivated admin after confirming', async () => {
  const user = userEvent.setup();
  const reactivateAdmin = jest
    .spyOn(adminPeopleApi, 'reactivateAdmin')
    .mockResolvedValue({ ...DEACTIVATED_ADMIN, is_active: true });
  renderPage();

  const row = (await screen.findByText('Ravi Shah')).closest('tr');
  expect(within(row).queryByRole('button', { name: 'Deactivate' })).not.toBeInTheDocument();
  await user.click(within(row).getByRole('button', { name: 'Reactivate' }));

  const dialog = await screen.findByRole('dialog');
  expect(reactivateAdmin).not.toHaveBeenCalled();
  await user.click(within(dialog).getByRole('button', { name: 'Reactivate' }));

  await waitFor(() => expect(reactivateAdmin).toHaveBeenCalledWith('admin-2'));
});

it('says honestly that deactivating can be undone', async () => {
  const user = userEvent.setup();
  const deleteUser = jest.spyOn(adminPeopleApi, 'deleteUser').mockResolvedValue(null);
  renderPage();

  const row = (await screen.findByText('Asha Patel')).closest('tr');
  await user.click(within(row).getByRole('button', { name: 'Deactivate' }));

  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText("Deactivate this admin? They can't sign in until reactivated.")).toBeInTheDocument();
  expect(within(dialog).queryByText(/cannot be undone/)).not.toBeInTheDocument();

  // The dialog moves focus to Cancel when it opens; type only after that, or the move can
  // land in the middle of the typing.
  await waitFor(() => expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus());
  await user.type(screen.getByLabelText(/to confirm/i), 'Asha Patel');
  expect(screen.getByLabelText(/to confirm/i)).toHaveValue('Asha Patel');
  await user.click(within(dialog).getByRole('button', { name: 'Deactivate admin' }));
  await waitFor(() => expect(deleteUser).toHaveBeenCalledWith('admin-1'));
});

it('offers no Reactivate to a role the endpoint refuses', async () => {
  useAuthStore.setState({ user: { id: 'me', role: 'citizen' }, isAuthenticated: true, isLoading: false });
  renderPage();

  const row = (await screen.findByText('Ravi Shah')).closest('tr');
  expect(within(row).getByRole('button', { name: 'Reactivate' })).toBeDisabled();
});
