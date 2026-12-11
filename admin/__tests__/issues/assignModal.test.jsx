/**
 * The Assign dialog fetched the first 50 workers and searched them on the
 * client, so a worker beyond them could not be found (C25). The search now runs
 * on the server, debounced.
 *
 * @jest-environment jsdom
 */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import AssignModal from '../../app/dashboard/issues/AssignModal';
import { qk } from '@/api/queryKeys';
import { adminWorkersApi } from '@/features/adminWorkers/adminWorkers.api';

const ISSUE = { id: 'issue-1', description: 'Pothole on Station Road', assigned_worker_id: null };

function worker(id, name) {
  return { id, name, ward_id: null, is_online: true, is_active: true };
}

afterEach(() => jest.restoreAllMocks());

it('searches workers on the server, once the typing pauses', async () => {
  const user = userEvent.setup();
  const list = jest.spyOn(adminWorkersApi, 'list').mockImplementation(async (params) =>
    params.search
      ? { items: [worker('w-150', 'Meera Joshi')], total: 1, page: 1, size: 100 }
      : { items: [worker('w-1', 'Asha Patel')], total: 150, page: 1, size: 100 },
  );
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  queryClient.setQueryData(qk.locations.all, []);

  render(
    <QueryClientProvider client={queryClient}>
      <AssignModal open issue={ISSUE} onClose={() => {}} />
    </QueryClientProvider>,
  );

  expect(await screen.findByText('Asha Patel')).toBeInTheDocument();
  expect(list).toHaveBeenCalledWith({ size: 100, is_active: true }, expect.anything());
  expect(screen.getByText(/Showing 1 of 150 workers/)).toBeInTheDocument();

  await user.type(screen.getByLabelText('Search workers'), 'Meera');

  expect(await screen.findByText('Meera Joshi')).toBeInTheDocument();
  await waitFor(() =>
    expect(list).toHaveBeenLastCalledWith({ size: 100, is_active: true, search: 'Meera' }, expect.anything()),
  );
  // Debounced: one request for the whole word, not one per letter.
  expect(list.mock.calls.filter(([params]) => params.search)).toHaveLength(1);
});
