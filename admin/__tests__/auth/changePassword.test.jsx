/**
 * The change-password page.
 *
 * It called `adminApi.changePassword`, which never existed, so every password
 * change failed. It also asked every admin for a current password, which an
 * admin who signs in with a code never had (B72), and it signed the admin out
 * afterwards although the server now returns new tokens for this session (C24).
 *
 * @jest-environment jsdom
 */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import ChangePasswordPage from '../../app/change-password/page';
import { authApi } from '@/features/auth/auth.api';
import { useAuthStore } from '@/store/authStore';

const mockReplace = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: mockReplace, refresh: jest.fn(), back: jest.fn() }),
  usePathname: () => '/change-password',
  useSearchParams: () => new URLSearchParams(),
}));

const NEW_PASSWORD = 'N3w-Passw0rd!'; // pragma: allowlist secret
const CURRENT_PASSWORD = 'Old-Passw0rd!'; // pragma: allowlist secret

function signedInAs(user) {
  useAuthStore.setState({ user: { id: 'me', role: 'ward_admin', ...user }, isAuthenticated: true, isLoading: false });
}

/** Cookie mode: the tokens arrive as cookies and the body fields are blank. */
function tokensFor(user) {
  return { access_token: '', refresh_token: '', token_type: 'bearer', must_change_password: false, user };
}

afterEach(() => {
  jest.restoreAllMocks();
  mockReplace.mockReset();
});

it('sends the change to the auth API and keeps the admin signed in', async () => {
  signedInAs({ must_change_password: false, has_password: true });
  const savedUser = { id: 'me', role: 'ward_admin', must_change_password: false, has_password: true };
  const changePassword = jest.spyOn(authApi, 'changePassword').mockResolvedValue(tokensFor(savedUser));

  render(<ChangePasswordPage />);
  await userEvent.type(screen.getByLabelText(/Current password/), CURRENT_PASSWORD);
  await userEvent.type(screen.getByLabelText(/^New password/), NEW_PASSWORD);
  await userEvent.type(screen.getByLabelText(/Confirm new password/), NEW_PASSWORD);
  await userEvent.click(screen.getByRole('button', { name: 'Change password' }));

  await waitFor(() =>
    expect(changePassword).toHaveBeenCalledWith(CURRENT_PASSWORD, NEW_PASSWORD, NEW_PASSWORD),
  );
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/dashboard'));
  expect(mockReplace).not.toHaveBeenCalledWith('/login');
  expect(useAuthStore.getState().isAuthenticated).toBe(true);
});

it('sets a first password without asking for a current one', async () => {
  signedInAs({ must_change_password: false, has_password: false });
  const savedUser = { id: 'me', role: 'ward_admin', must_change_password: false, has_password: true };
  const changePassword = jest.spyOn(authApi, 'changePassword').mockResolvedValue(tokensFor(savedUser));

  render(<ChangePasswordPage />);
  expect(screen.getByRole('heading', { name: 'Set a password' })).toBeInTheDocument();
  expect(screen.queryByLabelText(/Current password/)).not.toBeInTheDocument();

  await userEvent.type(screen.getByLabelText(/^New password/), NEW_PASSWORD);
  await userEvent.type(screen.getByLabelText(/Confirm new password/), NEW_PASSWORD);
  await userEvent.click(screen.getByRole('button', { name: 'Set password' }));

  await waitFor(() => expect(changePassword).toHaveBeenCalledWith(undefined, NEW_PASSWORD, NEW_PASSWORD));
  await waitFor(() => expect(useAuthStore.getState().user.has_password).toBe(true));
  expect(useAuthStore.getState().isAuthenticated).toBe(true);
  expect(mockReplace).toHaveBeenCalledWith('/dashboard');
});
