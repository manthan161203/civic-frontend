/**
 * Messages compose loaded `GET /admin/admins`, which refuses ward admins and lists nobody above
 * the sender (B77, B80). It now uses `GET /admin/messages/recipients`, keeps the person being
 * replied to, and shows the server's reason when a send is refused.
 *
 * @jest-environment jsdom
 */

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiError } from '@civic/api-client';

import AdminMessagesPage from '../../app/dashboard/admin-messages/page';
import { adminOversightApi } from '@/features/adminOversight/adminOversight.api';
import { adminPeopleApi } from '@/features/adminPeople/adminPeople.api';
import {
  buildRecipientOptions,
  filterRecipientOptions,
  formatRecipientLabel,
} from '@/features/adminOversight/messageRecipients.utils';
import { useAuthStore } from '@/store/authStore';

const RECIPIENTS = [
  { id: 'super-1', name: 'State Admin', role: 'admin', place_name: 'Gujarat' },
  { id: 'district-1', name: 'Asha Patel', role: 'district_admin', place_name: 'Rajkot' },
];

const INBOX_MESSAGE = {
  id: 'message-1',
  sender: { id: 'taluka-9', name: 'Old Taluka Admin', role: 'taluka_admin' },
  receiver: { id: 'me', name: 'Ward Admin', role: 'ward_admin' },
  subject: 'Drain at Raiya',
  body: 'Please check the drain.',
  preview: 'Please check the drain.',
  message_type: 'general',
  is_urgent: 'normal',
  is_read: false,
  created_at: '2026-12-10T10:00:00Z',
};

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <AdminMessagesPage />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  useAuthStore.setState({ user: { id: 'me', role: 'ward_admin' }, isAuthenticated: true, isLoading: false });
  jest.spyOn(adminOversightApi, 'listInbox').mockResolvedValue({ items: [INBOX_MESSAGE], total: 1, page: 1, size: 20 });
  jest.spyOn(adminOversightApi, 'listSent').mockResolvedValue({ items: [], total: 0, page: 1, size: 20 });
  jest.spyOn(adminOversightApi, 'getUnreadCount').mockResolvedValue({ unread_count: 1 });
  jest.spyOn(adminOversightApi, 'listMessageRecipients').mockResolvedValue(RECIPIENTS);
  jest.spyOn(adminOversightApi, 'getMessage').mockResolvedValue(INBOX_MESSAGE);
  jest.spyOn(adminPeopleApi, 'listAdmins');
});

afterEach(() => jest.restoreAllMocks());

it('offers a ward admin the admins above them, by name, role and place', async () => {
  renderPage();
  await userEvent.click(screen.getByRole('button', { name: /New message/ }));

  const recipient = await screen.findByRole('combobox', { name: /Recipient/ });
  expect(within(recipient).getByRole('option', { name: 'State Admin · Super Admin · Gujarat' })).toBeInTheDocument();
  expect(within(recipient).getByRole('option', { name: 'Asha Patel · District Admin · Rajkot' })).toBeInTheDocument();
  expect(adminPeopleApi.listAdmins).not.toHaveBeenCalled();
});

it('prefills a reply with the sender even when they are not in the list', async () => {
  renderPage();
  await userEvent.click(await screen.findByText('Drain at Raiya'));
  await userEvent.click(await screen.findByRole('button', { name: 'Reply' }));

  const recipient = await screen.findByRole('combobox', { name: /Recipient/ });
  await waitFor(() => expect(recipient).toHaveValue('taluka-9'));
  expect(within(recipient).getByRole('option', { name: 'Old Taluka Admin · Taluka Admin' })).toBeInTheDocument();
});

it('shows the server’s reason when a send is refused', async () => {
  jest.spyOn(adminOversightApi, 'sendMessage').mockRejectedValue(
    new ApiError({ kind: 'forbidden', status: 403, message: 'You can only write to admins above you or in your area.' }),
  );
  renderPage();
  await userEvent.click(screen.getByRole('button', { name: /New message/ }));

  await userEvent.selectOptions(await screen.findByRole('combobox', { name: /Recipient/ }), 'district-1');
  await userEvent.type(screen.getByLabelText(/^Subject/), 'Help');
  await userEvent.type(screen.getByLabelText(/^Message/), 'Need a worker');
  await userEvent.click(screen.getByRole('button', { name: 'Send' }));

  expect(await screen.findByText('You can only write to admins above you or in your area.')).toBeInTheDocument();
});

describe('messageRecipients.utils', () => {
  it('labels a recipient without empty parts', () => {
    expect(formatRecipientLabel({ name: 'Ravi', role: 'taluka_admin', place_name: null })).toBe('Ravi · Taluka Admin');
  });

  it('does not repeat a reply-to person already in the list', () => {
    expect(buildRecipientOptions(RECIPIENTS, { id: 'super-1', name: 'State Admin', role: 'admin' })).toHaveLength(2);
    expect(buildRecipientOptions(RECIPIENTS, null)).toHaveLength(2);
  });

  it('filters by any part of the label and keeps the chosen one', () => {
    const options = buildRecipientOptions(RECIPIENTS);
    expect(filterRecipientOptions(options, 'rajkot').map((option) => option.value)).toEqual(['district-1']);
    expect(filterRecipientOptions(options, 'rajkot', 'super-1')).toHaveLength(2);
  });
});
