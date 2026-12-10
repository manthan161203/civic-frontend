/**
 * Opening the console while the backend is unreachable must not sign the admin out.
 *
 * `init` cleared the stored tokens on any failure of `GET /auth/me`, so a network
 * blip or a backend restart during page load ended the session. Only a session
 * that has really ended (401 after a failed refresh) clears them now.
 *
 * The console signs in with cookies by default (`NEXT_PUBLIC_AUTH_MODE` unset): it keeps no
 * token itself, and the readable CSRF cookie is what says a session may exist.
 *
 * @jest-environment jsdom
 */

import { authApi } from '@/features/auth/auth.api';
import { profileApi } from '@/features/profile/profile.api';
import { AUTH_MODE, hasStoredSession, tokens } from '@/api/http';
import { useAuthStore } from '@/store/authStore';

const ADMIN = { id: 'u1', role: 'ward_admin', name: 'Ward Admin' };

const networkFailure = () => Object.assign(new Error('Network Error'), { isAxiosError: true, config: {} });
const sessionEnded = () =>
  Object.assign(new Error('Unauthorized'), {
    isAxiosError: true,
    config: {},
    response: { status: 401, data: {}, headers: {} },
  });

const setCsrfCookie = () => {
  document.cookie = 'civic_csrf=csrf-token; path=/';
};
const clearCsrfCookie = () => {
  document.cookie = 'civic_csrf=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
};

beforeEach(() => {
  setCsrfCookie();
  useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: true });
});

afterEach(() => {
  jest.restoreAllMocks();
  clearCsrfCookie();
  localStorage.clear();
});

it('signs in with cookies unless bearer mode is configured', () => {
  expect(AUTH_MODE).toBe('cookie');
});

it('stores no token in the page in cookie mode', () => {
  tokens.set('access-token', 'refresh-token');

  expect(tokens.getAccess()).toBeNull();
  expect(localStorage.getItem('access_token')).toBeNull();
});

it('does not ask the server when there is no session cookie', async () => {
  clearCsrfCookie();
  const getProfile = jest.spyOn(profileApi, 'getMyProfile');

  await useAuthStore.getState().init();

  expect(getProfile).not.toHaveBeenCalled();
  expect(useAuthStore.getState().isLoading).toBe(false);
});

it('restores the session from the cookies at startup', async () => {
  jest.spyOn(profileApi, 'getMyProfile').mockResolvedValue(ADMIN);

  await useAuthStore.getState().init();

  expect(useAuthStore.getState()).toMatchObject({ isAuthenticated: true, user: ADMIN });
});

it('keeps the session cookie when the backend cannot be reached at startup', async () => {
  jest.spyOn(profileApi, 'getMyProfile').mockRejectedValue(networkFailure());

  await useAuthStore.getState().init();

  expect(hasStoredSession()).toBe(true);
  expect(useAuthStore.getState()).toMatchObject({ isLoading: false, isAuthenticated: false });
});

it('removes tokens an older console left in localStorage when the session has ended', async () => {
  localStorage.setItem('access_token', 'old-access');
  jest.spyOn(profileApi, 'getMyProfile').mockRejectedValue(sessionEnded());

  await useAuthStore.getState().init();

  expect(localStorage.getItem('access_token')).toBeNull();
});

it('ends the server session of a signed-in account that is not an admin', async () => {
  jest.spyOn(profileApi, 'getMyProfile').mockResolvedValue({ ...ADMIN, role: 'citizen' });
  const signOut = jest.spyOn(authApi, 'signOut').mockResolvedValue(null);

  await useAuthStore.getState().init();

  expect(signOut).toHaveBeenCalledWith(undefined);
  expect(useAuthStore.getState().deniedReason).toBe('This account is not an administrator.');
});

it('signs out through the refresh cookie, without a token in the body', async () => {
  const signOut = jest.spyOn(authApi, 'signOut').mockResolvedValue(null);

  await useAuthStore.getState().logout();

  expect(signOut).toHaveBeenCalledWith(undefined);
  expect(useAuthStore.getState().isAuthenticated).toBe(false);
});
