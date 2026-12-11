/**
 * Flags and Complaints asked only for `{ status }`, so both stopped at the server's first page
 * (C23). They now send the page and size and show a pager over the server's total.
 *
 * @jest-environment jsdom
 */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import FlagsPage from '../../app/dashboard/flags/page';
import ComplaintsPage from '../../app/dashboard/complaints/page';
import { adminCommsApi } from '@/features/adminComms/adminComms.api';
import { adminWorkersApi } from '@/features/adminWorkers/adminWorkers.api';

function renderWithQueries(element) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={queryClient}>{element}</QueryClientProvider>);
}

const page = (items, total) => ({ items, total, page: 1, size: 20 });

afterEach(() => jest.restoreAllMocks());

it('pages the flag queue through the server', async () => {
  const flags = Array.from({ length: 20 }, (_, index) => ({
    id: `flag-${index}`,
    issue_id: `issue-${index}`,
    reason: 'spam',
    status: 'pending',
    source: 'citizen',
    created_at: '2026-12-10T10:00:00Z',
  }));
  jest.spyOn(adminCommsApi, 'listFlags').mockResolvedValue(page(flags, 45));

  renderWithQueries(<FlagsPage />);

  await waitFor(() =>
    expect(adminCommsApi.listFlags).toHaveBeenCalledWith({ status: 'pending', page: 1, size: 20 }, expect.anything()),
  );
  await userEvent.click(await screen.findByRole('button', { name: 'Next page' }));
  await waitFor(() =>
    expect(adminCommsApi.listFlags).toHaveBeenCalledWith({ status: 'pending', page: 2, size: 20 }, expect.anything()),
  );
});

it('pages worker complaints through the server', async () => {
  const complaints = Array.from({ length: 20 }, (_, index) => ({
    id: `complaint-${index}`,
    worker_name: 'Ravi',
    citizen_name: 'Asha',
    reason: 'rude',
    status: 'pending',
    created_at: '2026-12-10T10:00:00Z',
  }));
  jest.spyOn(adminWorkersApi, 'listComplaints').mockResolvedValue(page(complaints, 21));

  renderWithQueries(<ComplaintsPage />);

  await userEvent.click(await screen.findByRole('button', { name: 'Next page' }));
  await waitFor(() =>
    expect(adminWorkersApi.listComplaints).toHaveBeenCalledWith(
      { status: 'pending', page: 2, size: 20 },
      expect.anything(),
    ),
  );
});
