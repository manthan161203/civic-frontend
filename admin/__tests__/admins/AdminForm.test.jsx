/**
 * The sub-admin form.
 *
 * Editing a sub-admin must open with their district, taluka and ward selected:
 * the effects that clear the lower levels when a parent changes also ran on the
 * first render, so the edit form opened with an empty Taluka and Ward.
 *
 * The Phone box must show what is typed (B17): it rendered `getValues()` with no
 * subscription, so after a reset the typed digits never appeared. And the form
 * must carry an email (B79), where sign-in codes go.
 *
 * @jest-environment jsdom
 */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiError } from '@civic/api-client';

import AdminForm from '../../app/dashboard/admins/AdminForm';
import { qk } from '@/api/queryKeys';
import { adminPeopleApi } from '@/features/adminPeople/adminPeople.api';
import { locationsApi } from '@/features/locations/locations.api';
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

function renderForm(props, { isTreeCached = true } = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  if (isTreeCached) queryClient.setQueryData(qk.locations.all, TREE);
  return render(
    <QueryClientProvider client={queryClient}>
      <AdminForm onDone={() => {}} {...props} />
    </QueryClientProvider>,
  );
}

afterEach(() => jest.restoreAllMocks());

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

it('shows the saved taluka and ward once the tree arrives after the form opened', async () => {
  // A select whose options are not there yet cannot show its value; when they
  // arrive the form has to put the value back, or the fields look empty.
  jest.spyOn(locationsApi, 'listTree').mockResolvedValue(TREE);

  renderForm({ admin: WARD_ADMIN }, { isTreeCached: false });

  await waitFor(() => expect(document.getElementById('ward_id')).toHaveValue('ward-1'));
  expect(document.getElementById('district_id')).toHaveValue('district-1');
  expect(document.getElementById('taluka_id')).toHaveValue('taluka-1');
});

/** Fill the create form for a ward admin in the cached tree. */
async function fillCreateForm(user, { phone = '9876543210', email = 'asha@example.com' } = {}) {
  await user.type(document.getElementById('name'), 'Asha Patel');
  await user.type(document.getElementById('phone'), phone);
  await user.type(document.getElementById('email'), email);
  await user.click(document.getElementById('role-ward_admin'));
  await user.selectOptions(document.getElementById('district_id'), 'district-1');
  await user.selectOptions(document.getElementById('taluka_id'), 'taluka-1');
  await user.selectOptions(document.getElementById('ward_id'), 'ward-1');
}

it('shows each digit typed into Phone, also after the form was reset', async () => {
  const user = userEvent.setup();
  jest
    .spyOn(adminPeopleApi, 'createAdmin')
    .mockResolvedValue({ id: 'admin-8', name: 'Asha Patel', role: 'ward_admin' });

  renderForm();
  const phone = document.getElementById('phone');
  for (const digit of '98a7') await user.type(phone, digit);
  // The mask drops the letter, and every digit shows as it is typed.
  expect(phone).toHaveValue('987');

  await user.clear(phone);
  await fillCreateForm(user);
  await user.click(screen.getByRole('button', { name: 'Create sub-admin' }));
  await waitFor(() => expect(document.getElementById('name')).toHaveValue(''));

  // After the reset that follows a create, the box used to stay empty.
  expect(phone).toHaveValue('');
  for (const digit of '91234') await user.type(phone, digit);
  expect(phone).toHaveValue('91234');
});

it('sends the email with a new admin', async () => {
  const user = userEvent.setup();
  const createAdmin = jest
    .spyOn(adminPeopleApi, 'createAdmin')
    .mockResolvedValue({ id: 'admin-8', name: 'Asha Patel', role: 'ward_admin' });

  renderForm();
  await fillCreateForm(user, { email: ' asha@example.com ' });
  await user.click(screen.getByRole('button', { name: 'Create sub-admin' }));

  await waitFor(() => expect(createAdmin).toHaveBeenCalledTimes(1));
  expect(createAdmin.mock.calls[0][0]).toMatchObject({
    name: 'Asha Patel',
    phone: '+919876543210',
    email: 'asha@example.com',
    role: 'ward_admin',
    ward_id: 'ward-1',
  });
});

it('requires an email before creating', async () => {
  const user = userEvent.setup();
  const createAdmin = jest.spyOn(adminPeopleApi, 'createAdmin');

  renderForm();
  await fillCreateForm(user);
  await user.clear(document.getElementById('email'));
  await user.click(screen.getByRole('button', { name: 'Create sub-admin' }));

  expect(await screen.findByText(/An email is required/)).toBeInTheDocument();
  expect(createAdmin).not.toHaveBeenCalled();
});

it('puts a taken email (409) on the Email field', async () => {
  const user = userEvent.setup();
  jest.spyOn(adminPeopleApi, 'createAdmin').mockRejectedValue(
    new ApiError({ kind: 'conflict', status: 409, message: 'Email address already in use by another account' }),
  );

  renderForm();
  await fillCreateForm(user);
  await user.click(screen.getByRole('button', { name: 'Create sub-admin' }));

  expect(await screen.findByText('Email address already in use by another account')).toBeInTheDocument();
  expect(document.getElementById('email')).toHaveAttribute('aria-invalid', 'true');
});

it('sends the email when an admin is edited', async () => {
  const user = userEvent.setup();
  const updateAdmin = jest
    .spyOn(adminPeopleApi, 'updateAdmin')
    .mockResolvedValue({ ...WARD_ADMIN, email: 'ward@example.com' });

  renderForm({ admin: WARD_ADMIN });
  await user.type(document.getElementById('email'), 'ward@example.com');
  await user.click(screen.getByRole('button', { name: 'Save changes' }));

  await waitFor(() => expect(updateAdmin).toHaveBeenCalledTimes(1));
  expect(updateAdmin.mock.calls[0]).toEqual(['admin-7', expect.objectContaining({ email: 'ward@example.com' })]);
});
