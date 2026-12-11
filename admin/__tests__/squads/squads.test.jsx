/**
 * Squads needed raw issue and worker ids that no screen shows (B57). The issue and the workers
 * are now picked by searching, and the squad is shown by its members' names.
 *
 * @jest-environment jsdom
 */

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import SquadsPage from '../../app/dashboard/squads/page';
import { adminIssuesApi } from '@/features/adminIssues/adminIssues.api';
import { adminWorkersApi } from '@/features/adminWorkers/adminWorkers.api';
import { formatIssueOption, formatWorkerOption } from '@/features/adminIssues/squadPickers.utils';

const ISSUE = {
  id: 'fa600bbb-1111-2222-3333-444444444444',
  issue_type: 'garbage',
  description: 'Overflowing bin near the bus stand',
  address: 'Raiya Road',
};
const WORKERS = [
  { id: 'worker-1', name: 'Ravi Patel', department: 'sanitation', is_online: true },
  { id: 'worker-2', name: 'Asha Shah', department: null, is_online: false },
];
const SQUAD = {
  id: 'squad-1',
  issue_id: ISSUE.id,
  lead_worker: { id: 'worker-1', name: 'Ravi Patel' },
  assistants: [{ id: 'worker-2', name: 'Asha Shah' }],
  status: 'active',
  created_at: '2026-12-11T09:00:00Z',
};

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <SquadsPage />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  jest.spyOn(adminIssuesApi, 'list').mockResolvedValue({ items: [ISSUE], total: 1, page: 1, size: 20 });
  jest.spyOn(adminWorkersApi, 'list').mockResolvedValue({ items: WORKERS, total: 2, page: 1, size: 20 });
});

afterEach(() => jest.restoreAllMocks());

it('creates a squad from picked issue and workers and shows it by name', async () => {
  jest.spyOn(adminIssuesApi, 'createSquad').mockResolvedValue(SQUAD);
  renderPage();
  const createCard = screen.getByText('Create a squad').closest('section') ?? document.body;

  const [issueSelect] = within(createCard).getAllByRole('combobox', { name: /^Issue/ });
  await waitFor(() => expect(within(issueSelect).getAllByRole('option')).toHaveLength(2));
  await userEvent.selectOptions(issueSelect, ISSUE.id);

  const leadSelect = screen.getByRole('combobox', { name: /^Lead worker/ });
  await waitFor(() => expect(within(leadSelect).getAllByRole('option')).toHaveLength(3));
  await userEvent.selectOptions(leadSelect, 'worker-1');
  await userEvent.selectOptions(screen.getByRole('combobox', { name: /^Add an assistant/ }), 'worker-2');
  expect(within(screen.getByRole('list', { name: 'Assistants' })).getByText('Asha Shah')).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: 'Create squad' }));

  await waitFor(() =>
    expect(adminIssuesApi.createSquad).toHaveBeenCalledWith(ISSUE.id, {
      lead_worker_id: 'worker-1',
      assistant_ids: ['worker-2'],
    }),
  );
  expect(await screen.findByText('Squad created.')).toBeInTheDocument();
  expect(screen.getAllByText('Ravi Patel').length).toBeGreaterThan(0);
  expect(screen.queryByText('squad-1')).not.toBeInTheDocument();
});

it('searches issues through the issue list search', async () => {
  renderPage();
  const [search] = screen.getAllByRole('searchbox', { name: 'Search issue' });
  await userEvent.type(search, 'bin');
  await waitFor(() =>
    expect(adminIssuesApi.list).toHaveBeenCalledWith({ search: 'bin', page: 1, size: 20 }, expect.anything()),
  );
});

it('labels issues and workers by what they are', () => {
  expect(formatIssueOption(ISSUE)).toBe('#fa600bbb · Garbage · Overflowing bin near the bus stand · Raiya Road');
  expect(formatWorkerOption(WORKERS[0])).toBe('Ravi Patel · Sanitation · online');
  expect(formatWorkerOption({ id: 'x' })).toBe('Unnamed worker');
});
