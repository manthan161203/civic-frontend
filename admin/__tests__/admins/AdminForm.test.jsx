/**
 * Editing a sub-admin must open with their district, taluka and ward selected.
 *
 * The effects that clear the lower levels when a parent changes also ran on the
 * first render, so the edit form opened with an empty Taluka and Ward and could
 * not be saved without picking them again.
 *
 * @jest-environment jsdom
 */

import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import AdminForm from '../../app/dashboard/admins/AdminForm';
import { qk } from '@/api/queryKeys';
import { useAuthStore } from '@/store/authStore';

const TREE = [
  {
    id: 'district-1',
    name: 'Rajkot',
    talukas: [
      {
        id: 'taluka-1',
        name: 'Rajkot',
        wards: [{ id: 'ward-1', name: 'Raiya', ward_number: 1 }],
      },
    ],
  },
];

const WARD_ADMIN = {
  id: 'admin-7',
  name: 'Ward Admin',
  phone: '+919800000000',
  role: 'ward_admin',
  district_id: 'district-1',
  taluka_id: 'taluka-1',
  ward_id: 'ward-1',
};

function renderForm(props) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  // The tree is already cached, as it is whenever another screen loaded it.
  queryClient.setQueryData(qk.locations.all, TREE);
  return render(
    <QueryClientProvider client={queryClient}>
      <AdminForm onDone={() => {}} {...props} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  useAuthStore.setState({ user: { id: 'me', role: 'admin' }, isAuthenticated: true, isLoading: false });
});

it('keeps the taluka and ward of the admin being edited', () => {
  renderForm({ admin: WARD_ADMIN });

  // By id: the role choices are labelled "District Admin" and so on too.
  expect(document.getElementById('district_id')).toHaveValue('district-1');
  expect(document.getElementById('taluka_id')).toHaveValue('taluka-1');
  expect(document.getElementById('ward_id')).toHaveValue('ward-1');
});
