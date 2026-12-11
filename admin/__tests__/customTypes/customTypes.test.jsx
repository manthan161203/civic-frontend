/**
 * An approved issue type could never be removed or renamed (B58). The state admin can now
 * unapprove (with a confirm), rename (showing the server's 409 or 422) and delete (with a
 * confirm); other admins keep the read-only list.
 *
 * @jest-environment jsdom
 */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiError } from '@civic/api-client';

import CustomIssueTypesPage from '../../app/dashboard/custom-types/page';
import { ConfirmProvider } from '@/components/ui/ConfirmDialog';
import { customIssueTypesApi } from '@/features/customIssueTypes/customIssueTypes.api';
import { useAuthStore } from '@/store/authStore';

const BENCH = {
  id: 'type-1',
  label: 'TEST broken bench',
  slug: 'test-broken-bench',
  usage_count: 1,
  is_approved: true,
  created_at: '2026-12-10T10:00:00Z',
};
const PENDING = { ...BENCH, id: 'type-2', label: 'Stray cattle', slug: 'stray-cattle', is_approved: false };

function renderPage(role = 'admin') {
  useAuthStore.setState({ user: { id: 'me', role }, isAuthenticated: true, isLoading: false });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <ConfirmProvider>
        <CustomIssueTypesPage />
      </ConfirmProvider>
    </QueryClientProvider>,
  );
}

const waitForDialogFocus = () =>
  waitFor(() => expect(screen.getAllByRole('dialog').at(-1)).toContainElement(document.activeElement));

beforeEach(() => {
  jest.spyOn(customIssueTypesApi, 'list').mockImplementation((isApproved) =>
    Promise.resolve(isApproved ? [BENCH] : [PENDING]),
  );
});

afterEach(() => jest.restoreAllMocks());

async function openApprovedTab() {
  await userEvent.click(await screen.findByRole('tab', { name: 'Approved' }));
  await screen.findByText('TEST broken bench');
}

it('unapproves an approved type after a confirm', async () => {
  jest.spyOn(customIssueTypesApi, 'unapprove').mockResolvedValue({ ...BENCH, is_approved: false });
  renderPage();
  await openApprovedTab();

  await userEvent.click(screen.getByRole('button', { name: 'Unapprove TEST broken bench' }));
  expect(await screen.findByText('Stop offering "TEST broken bench"?')).toBeInTheDocument();
  expect(customIssueTypesApi.unapprove).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Unapprove' }));

  await waitFor(() => expect(customIssueTypesApi.unapprove).toHaveBeenCalledWith('type-1'));
});

it('deletes a type after a confirm', async () => {
  jest.spyOn(customIssueTypesApi, 'delete').mockResolvedValue(null);
  renderPage();
  await openApprovedTab();

  await userEvent.click(screen.getByRole('button', { name: 'Delete TEST broken bench' }));
  await userEvent.click(await screen.findByRole('button', { name: 'Delete' }));

  await waitFor(() => expect(customIssueTypesApi.delete).toHaveBeenCalledWith('type-1'));
});

it('shows the server’s reason when a rename clashes', async () => {
  jest.spyOn(customIssueTypesApi, 'rename').mockRejectedValue(
    new ApiError({ kind: 'conflict', status: 409, message: "Another issue type is already called 'Broken bench'" }),
  );
  renderPage();
  await openApprovedTab();

  await userEvent.click(screen.getByRole('button', { name: 'Rename TEST broken bench' }));
  await waitForDialogFocus();
  const name = screen.getByLabelText(/^Name/);
  await userEvent.clear(name);
  await userEvent.type(name, 'Broken bench');
  await userEvent.click(screen.getByRole('button', { name: 'Rename' }));

  await waitFor(() => expect(customIssueTypesApi.rename).toHaveBeenCalledWith('type-1', 'Broken bench'));
  expect(await screen.findByText("Another issue type is already called 'Broken bench'")).toBeInTheDocument();
});

it('says what a 422 on the name means', async () => {
  jest.spyOn(customIssueTypesApi, 'rename').mockRejectedValue(
    new ApiError({
      kind: 'validation',
      status: 422,
      message: 'Check the highlighted fields.',
      fieldErrors: { label: 'must contain at least one letter or digit' },
    }),
  );
  renderPage();
  await openApprovedTab();

  await userEvent.click(screen.getByRole('button', { name: 'Rename TEST broken bench' }));
  await waitForDialogFocus();
  const name = screen.getByLabelText(/^Name/);
  await userEvent.clear(name);
  await userEvent.type(name, '!!!');
  await userEvent.click(screen.getByRole('button', { name: 'Rename' }));

  expect(await screen.findByText('The name must contain at least one letter or digit.')).toBeInTheDocument();
});

it('keeps the list read-only for other admins', async () => {
  renderPage('district_admin');
  await openApprovedTab();
  expect(screen.queryByRole('button', { name: /Unapprove|Rename|Delete/ })).not.toBeInTheDocument();
});
