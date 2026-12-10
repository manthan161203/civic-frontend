/**
 * The change-password page called `adminApi.changePassword`, which never
 * existed, so every password change (an invited worker's forced first change
 * included) failed with "Something went wrong in the app".
 *
 * @jest-environment jsdom
 */

import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import ChangePasswordPage from '../../app/change-password/page';
import { authApi } from '@/features/auth/auth.api';
import { useAuthStore } from '@/store/authStore';

const NEW_PASSWORD = 'N3w-Passw0rd!'; // pragma: allowlist secret
const CURRENT_PASSWORD = 'Old-Passw0rd!'; // pragma: allowlist secret

afterEach(() => jest.restoreAllMocks());

it('sends the change to the auth API', async () => {
  useAuthStore.setState({
    user: { id: 'me', role: 'ward_admin', must_change_password: false },
    isAuthenticated: true,
    isLoading: false,
  });
  const changePassword = jest.spyOn(authApi, 'changePassword').mockResolvedValue(null);

  render(<ChangePasswordPage />);
  await userEvent.type(screen.getByLabelText(/Current password/), CURRENT_PASSWORD);
  await userEvent.type(screen.getByLabelText(/^New password/), NEW_PASSWORD);
  await userEvent.type(screen.getByLabelText(/Confirm new password/), NEW_PASSWORD);
  await userEvent.click(screen.getByRole('button', { name: /change password|update password|save/i }));

  await waitFor(() =>
    expect(changePassword).toHaveBeenCalledWith(CURRENT_PASSWORD, NEW_PASSWORD, NEW_PASSWORD),
  );
});
