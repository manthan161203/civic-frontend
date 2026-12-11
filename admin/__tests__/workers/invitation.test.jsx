/**
 * A worker whose invitation email failed must not be stranded.
 *
 * The API answers `invitation_email_sent: false` with the temporary password, and only its
 * hash is stored. The console read `email_sent`, a field the API never sends, so it said the
 * invitation went out and the password was lost.
 *
 * @jest-environment jsdom
 */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import WorkerFormModal from '../../app/dashboard/workers/WorkerFormModal';
import TemporaryPasswordNotice from '../../app/dashboard/workers/TemporaryPasswordNotice';
import { qk } from '@/api/queryKeys';
import { adminWorkersApi } from '@/features/adminWorkers/adminWorkers.api';
import { useAuthStore } from '@/store/authStore';

const TEMP_PASSWORD = 'Tmp-Pass-42'; // pragma: allowlist secret
const UNSENT = {
  user: { id: 'worker-1', name: 'Ravi' },
  invitation_email_sent: false,
  temp_password: TEMP_PASSWORD,
  message: 'Worker created; the email was not delivered',
};

function renderModal(props) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  queryClient.setQueryData(qk.locations.all, []);
  return render(
    <QueryClientProvider client={queryClient}>
      <WorkerFormModal open worker={null} onClose={() => {}} {...props} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  useAuthStore.setState({ user: { id: 'me', role: 'admin' }, isAuthenticated: true, isLoading: false });
});

afterEach(() => jest.restoreAllMocks());

it('hands the temporary password to the page when the invitation email failed', async () => {
  jest.spyOn(adminWorkersApi, 'create').mockResolvedValue(UNSENT);
  const onInvitationNotSent = jest.fn();
  renderModal({ onInvitationNotSent });

  await userEvent.type(screen.getByLabelText(/^Full name/), 'Ravi');
  await userEvent.type(screen.getByLabelText(/^Phone/), '9876543210');
  await userEvent.type(screen.getByLabelText(/^Email/), 'ravi@example.com');
  await userEvent.click(screen.getByRole('button', { name: /add worker|create|save|invite/i }));

  await waitFor(() => expect(onInvitationNotSent).toHaveBeenCalledWith(UNSENT));
  expect(adminWorkersApi.create).toHaveBeenCalledWith(
    expect.objectContaining({ name: 'Ravi', phone: '+919876543210', email: 'ravi@example.com' }),
  );
});

it('shows the temporary password until the admin closes it', () => {
  render(<TemporaryPasswordNotice invitation={UNSENT} onClose={() => {}} />);

  expect(screen.getByText(TEMP_PASSWORD)).toBeInTheDocument();
  expect(screen.getByText(/Give Ravi this temporary password/)).toBeInTheDocument();
});

it('picks the ward through district and taluka, not one list of every ward (B15)', async () => {
  const tree = [
    {
      id: 'district-1',
      name: 'Rajkot',
      talukas: [
        { id: 'taluka-1', name: 'Rajkot City', wards: [{ id: 'ward-1', name: 'Raiya', ward_number: 1 }] },
        { id: 'taluka-2', name: 'Gondal', wards: [{ id: 'ward-2', name: 'Gondal East', ward_number: 1 }] },
      ],
    },
    { id: 'district-2', name: 'Surat', talukas: [] },
  ];
  jest.spyOn(adminWorkersApi, 'create').mockResolvedValue({ user: { id: 'worker-2' }, invitation_email_sent: true });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  queryClient.setQueryData(qk.locations.all, tree);
  render(
    <QueryClientProvider client={queryClient}>
      <WorkerFormModal open worker={null} onClose={() => {}} />
    </QueryClientProvider>,
  );

  const ward = screen.getByRole('combobox', { name: 'Ward' });
  expect(ward).toBeDisabled();
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'District' }), 'district-1');
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Taluka' }), 'taluka-2');
  expect([...ward.querySelectorAll('option')].map((option) => option.value)).toEqual(['', 'ward-2']);
  await userEvent.selectOptions(ward, 'ward-2');

  await userEvent.type(screen.getByLabelText(/^Full name/), 'Asha');
  await userEvent.type(screen.getByLabelText(/^Phone/), '9876543211');
  await userEvent.type(screen.getByLabelText(/^Email/), 'asha@example.com');
  await userEvent.click(screen.getByRole('button', { name: /invite/i }));

  await waitFor(() => expect(adminWorkersApi.create).toHaveBeenCalled());
  expect(adminWorkersApi.create.mock.calls[0][0]).toEqual(
    expect.objectContaining({ ward_id: 'ward-2' }),
  );
  expect(adminWorkersApi.create.mock.calls[0][0]).not.toHaveProperty('district_id');
});
