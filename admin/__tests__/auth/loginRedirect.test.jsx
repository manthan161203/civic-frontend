/**
 * A signed-in admin who opens /login is sent to the console instead of seeing
 * the sign-in form again (B72).
 *
 * @jest-environment jsdom
 */

import { render, screen, waitFor } from '@testing-library/react';

import Providers from '@/lib/providers';
import { useAuthStore } from '@/store/authStore';

const mockReplace = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), replace: mockReplace, refresh: jest.fn(), back: jest.fn() }),
  usePathname: () => '/login',
  useSearchParams: () => new URLSearchParams(),
}));

afterEach(() => mockReplace.mockReset());

function renderLogin() {
  return render(
    <Providers>
      <p>Sign-in form</p>
    </Providers>,
  );
}

it('sends a signed-in admin from /login to the dashboard', async () => {
  useAuthStore.setState({
    user: { id: 'me', role: 'ward_admin', must_change_password: false },
    isAuthenticated: true,
    isLoading: false,
    init: async () => {},
  });

  renderLogin();

  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/dashboard'));
  expect(screen.queryByText('Sign-in form')).not.toBeInTheDocument();
});

it('sends a signed-in admin who must change their password to that page', async () => {
  useAuthStore.setState({
    user: { id: 'me', role: 'ward_admin', must_change_password: true },
    isAuthenticated: true,
    isLoading: false,
    init: async () => {},
  });

  renderLogin();

  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/change-password'));
});

it('shows the sign-in form to someone who is not signed in', async () => {
  useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false, init: async () => {} });

  renderLogin();

  expect(screen.getByText('Sign-in form')).toBeInTheDocument();
  expect(mockReplace).not.toHaveBeenCalled();
});
