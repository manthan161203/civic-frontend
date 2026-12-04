/**
 * Opening the console while the backend is unreachable must not sign the admin out.
 *
 * `init` cleared the stored tokens on any failure of `GET /auth/me`, so a network
 * blip or a backend restart during page load ended the session. Only a session
 * that has really ended (401 after a failed refresh) clears them now.
 *
 * @jest-environment jsdom
 */

import { profileApi } from '@/features/profile/profile.api';
import { tokens } from '@/api/http';
import { useAuthStore } from '@/store/authStore';

const networkFailure = () => Object.assign(new Error('Network Error'), { isAxiosError: true, config: {} });
const sessionEnded = () =>
  Object.assign(new Error('Unauthorized'), {
    isAxiosError: true,
    config: {},
    response: { status: 401, data: {}, headers: {} },
  });

beforeEach(() => {
  tokens.set('access-token', 'refresh-token');
  useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: true });
});

afterEach(() => {
  jest.restoreAllMocks();
  tokens.clear();
});

it('keeps the tokens when the backend cannot be reached at startup', async () => {
  jest.spyOn(profileApi, 'getMyProfile').mockRejectedValue(networkFailure());

  await useAuthStore.getState().init();

  expect(tokens.getAccess()).toBe('access-token');
  expect(useAuthStore.getState().isLoading).toBe(false);
});

it('clears the tokens when the session has ended', async () => {
  jest.spyOn(profileApi, 'getMyProfile').mockRejectedValue(sessionEnded());

  await useAuthStore.getState().init();

  expect(tokens.getAccess()).toBeNull();
});
