/**
 * The Issues page.
 *
 * - Bulk Close and Escalate, and the row Escalate, acted at once (B51).
 * - Export CSV sent no filters, so it exported everything (C22).
 * - `?issue_id=` opened only an issue on the current page (C19).
 * - `?search=` was read only when the page mounted (C20).
 * - Duplicates were not marked (B44).
 *
 * @jest-environment jsdom
 */

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiError } from '@civic/api-client';

import IssuesPage from '../../app/dashboard/issues/page';
import { ConfirmProvider } from '@/components/ui/ConfirmDialog';
import { qk } from '@/api/queryKeys';
import { adminIssuesApi } from '@/features/adminIssues/adminIssues.api';
import { useAuthStore } from '@/store/authStore';

let mockSearchParams = new URLSearchParams();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: jest.fn(), refresh: jest.fn(), back: jest.fn() }),
  usePathname: () => '/dashboard/issues',
  useSearchParams: () => mockSearchParams,
}));

// The sheet's map and timeline are not under test; it shows which issue it was given.
jest.mock('../../app/dashboard/issues/IssueDetailSheet', () => ({
  __esModule: true,
  default: ({ open, issue }) => (open ? <aside aria-label="Issue detail">{issue?.description}</aside> : null),
}));

function issue(overrides) {
  return {
    id: 'issue-1',
    description: 'Pothole on Station Road',
    address: 'Station Road',
    issue_type: 'pothole',
    status: 'open',
    priority: 'medium',
    is_sos: false,
    is_escalated: false,
    is_blocked: false,
    is_duplicate: false,
    parent_issue_id: null,
    created_at: '2026-12-10T00:00:00Z',
    before_photos: [],
    ...overrides,
  };
}

const ROWS = [
  issue({ id: 'issue-1' }),
  issue({ id: 'issue-2', description: 'Broken streetlight' }),
  issue({ id: 'issue-3', description: 'Same pothole again', is_duplicate: true, parent_issue_id: 'issue-1' }),
];

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  queryClient.setQueryData(qk.locations.all, []);
  const ui = (
    <QueryClientProvider client={queryClient}>
      <ConfirmProvider>
        <IssuesPage />
      </ConfirmProvider>
    </QueryClientProvider>
  );
  const view = render(ui);
  return { ...view, rerenderPage: () => view.rerender(ui) };
}

/** Wait until the confirm dialog has moved focus to Cancel, then return it. */
async function openedDialog() {
  const dialog = await screen.findByRole('dialog');
  await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus());
  return dialog;
}

beforeEach(() => {
  mockSearchParams = new URLSearchParams();
  useAuthStore.setState({ user: { id: 'me', role: 'admin' }, isAuthenticated: true, isLoading: false });
  jest.spyOn(adminIssuesApi, 'list').mockResolvedValue({ items: ROWS, total: 3, page: 1, size: 20 });
});

afterEach(() => jest.restoreAllMocks());

describe('confirmations', () => {
  it('asks before closing the selected issues, naming the count', async () => {
    const user = userEvent.setup();
    const actOnMany = jest.spyOn(adminIssuesApi, 'actOnMany').mockResolvedValue({});
    renderPage();

    await screen.findByText('Broken streetlight');
    await user.click(screen.getByRole('checkbox', { name: 'Select row 1' }));
    await user.click(screen.getByRole('checkbox', { name: 'Select row 2' }));
    await user.click(within(screen.getByRole('region', { name: 'Selected rows' })).getByRole('button', { name: 'Close' }));

    const dialog = await openedDialog();
    expect(within(dialog).getByText('Close 2 issues?')).toBeInTheDocument();
    expect(actOnMany).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('button', { name: 'Close 2 issues' }));
    await waitFor(() =>
      expect(actOnMany).toHaveBeenCalledWith({ issue_ids: ['issue-1', 'issue-2'], action: 'close' }),
    );
  });

  it('does nothing when a bulk escalate is cancelled', async () => {
    const user = userEvent.setup();
    const actOnMany = jest.spyOn(adminIssuesApi, 'actOnMany').mockResolvedValue({});
    renderPage();

    await screen.findByText('Broken streetlight');
    await user.click(screen.getByRole('checkbox', { name: 'Select row 1' }));
    await user.click(within(screen.getByRole('region', { name: 'Selected rows' })).getByRole('button', { name: 'Escalate' }));

    const dialog = await openedDialog();
    expect(within(dialog).getByText('Escalate 1 issue?')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(actOnMany).not.toHaveBeenCalled();
  });

  it('asks before escalating one row', async () => {
    const user = userEvent.setup();
    const escalate = jest.spyOn(adminIssuesApi, 'escalate').mockResolvedValue({});
    renderPage();

    const row = (await screen.findByText('Broken streetlight')).closest('tr');
    await user.click(within(row).getByRole('button', { name: 'Escalate issue' }));

    const dialog = await openedDialog();
    expect(within(dialog).getByText('Escalate this issue?')).toBeInTheDocument();
    expect(escalate).not.toHaveBeenCalled();

    await user.click(within(dialog).getByRole('button', { name: 'Escalate' }));
    await waitFor(() => expect(escalate).toHaveBeenCalledWith('issue-2'));
  });
});

describe('export', () => {
  beforeEach(() => {
    global.URL.createObjectURL = jest.fn(() => 'blob:issues');
    global.URL.revokeObjectURL = jest.fn();
    jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  });

  it('exports with the filters on screen', async () => {
    const user = userEvent.setup();
    const exportCsv = jest.spyOn(adminIssuesApi, 'exportCsv').mockResolvedValue(new Blob(['id']));
    mockSearchParams = new URLSearchParams('search=pothole');
    renderPage();

    await screen.findByText('Broken streetlight');
    await user.click(screen.getByRole('tab', { name: /In progress/ }));
    await user.selectOptions(screen.getByLabelText('Filter by priority'), 'high');
    await user.selectOptions(screen.getByLabelText('Filter by flag'), 'blocked');
    await user.click(screen.getByRole('button', { name: 'Export CSV' }));

    await waitFor(() =>
      expect(exportCsv).toHaveBeenCalledWith({
        status: 'in_progress',
        priority: 'high',
        is_blocked: true,
        search: 'pothole',
      }),
    );
  });

  it('exports everything when no filter is set', async () => {
    const user = userEvent.setup();
    const exportCsv = jest.spyOn(adminIssuesApi, 'exportCsv').mockResolvedValue(new Blob(['id']));
    renderPage();

    await screen.findByText('Broken streetlight');
    await user.click(screen.getByRole('button', { name: 'Export CSV' }));

    await waitFor(() => expect(exportCsv).toHaveBeenCalledWith({}));
  });
});

describe('links into the page', () => {
  it('opens an ?issue_id= that is not on the current page', async () => {
    const get = jest
      .spyOn(adminIssuesApi, 'get')
      .mockResolvedValue(issue({ id: 'issue-99', description: 'Flooded underpass' }));
    mockSearchParams = new URLSearchParams('issue_id=issue-99');
    renderPage();

    const sheet = await screen.findByRole('complementary', { name: 'Issue detail' });
    expect(sheet).toHaveTextContent('Flooded underpass');
    expect(get).toHaveBeenCalledWith('issue-99', expect.anything());
  });

  it('opens an ?issue_id= on the current page without fetching it', async () => {
    const get = jest.spyOn(adminIssuesApi, 'get');
    mockSearchParams = new URLSearchParams('issue_id=issue-2');
    renderPage();

    expect(await screen.findByRole('complementary', { name: 'Issue detail' })).toHaveTextContent('Broken streetlight');
    expect(get).not.toHaveBeenCalled();
  });

  it('says when an ?issue_id= is not found or outside the area', async () => {
    jest
      .spyOn(adminIssuesApi, 'get')
      .mockRejectedValue(new ApiError({ kind: 'not_found', status: 404, message: 'Issue not found' }));
    mockSearchParams = new URLSearchParams('issue_id=issue-404');
    renderPage();

    expect(await screen.findByText('That issue was not found, or it is outside your area.')).toBeInTheDocument();
  });

  it('applies a new ?search= while the page is open', async () => {
    const list = adminIssuesApi.list;
    mockSearchParams = new URLSearchParams('search=first');
    const { rerenderPage } = renderPage();
    await waitFor(() => expect(list).toHaveBeenCalledWith(expect.objectContaining({ search: 'first' }), expect.anything()));

    mockSearchParams = new URLSearchParams('search=A1B2');
    rerenderPage();

    expect(await screen.findByDisplayValue('A1B2')).toBeInTheDocument();
    await waitFor(() => expect(list).toHaveBeenCalledWith(expect.objectContaining({ search: 'A1B2' }), expect.anything()));
  });
});

it('marks a duplicate and links it to the original report', async () => {
  renderPage();

  const row = (await screen.findByText('Same pothole again')).closest('tr');
  const link = within(row).getByRole('link', { name: 'Duplicate: open the original report' });
  expect(link).toHaveAttribute('href', '/dashboard/issues?issue_id=issue-1');
  expect(within(screen.getByText('Broken streetlight').closest('tr')).queryByText('Duplicate')).not.toBeInTheDocument();
});
