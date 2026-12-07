'use client';
import { create } from 'zustand';
import { authApi } from '../features/auth/auth.api';
import { profileApi } from '../features/profile/profile.api';
import { hasStoredSession, tokens } from '../api/http';
import { toApiError } from '@civic/api-client';
import { isAdminUser } from '../api/permissions';

/**
 * @typedef {import('@civic/api-types').UserResponse} UserResponse
 */

export const useAuthStore = create((set, get) => ({
  /** @type {UserResponse | null} */
  user: null,
  isAuthenticated: false,
  isLoading: true,
  /** Set when a signed-in non-admin is turned away, so login can explain why. */
  deniedReason: /** @type {string | null} */ (null),

  /** Restore a session from storage on first mount. */
  init: async () => {
    if (!hasStoredSession()) {
      set({ isLoading: false });
      return;
    }
    try {
      const data = await profileApi.getMyProfile();

      // Allowlist, not a substring test. The previous check was
      // `role?.includes('admin') && role !== 'admin'`, which passed every
      // `*_admin` by luck of naming — a role called `admin_assistant` would
      // have been let straight in.
      if (!isAdminUser(data)) {
        // Ends the session on the server too, which clears the sign-in cookies.
        await authApi.signOut(tokens.getRefresh() ?? undefined).catch(() => {});
        tokens.clear();
        set({
          isLoading: false,
          isAuthenticated: false,
          user: null,
          deniedReason: 'This account is not an administrator.',
        });
        return;
      }

      set({ user: data, isAuthenticated: true, isLoading: false, deniedReason: null });
    } catch (error) {
      // Only an ended session (a refresh that failed with 401) clears the
      // tokens. A network blip or a backend restart used to sign the admin out
      // too; now the tokens survive and the next load restores the session.
      if (toApiError(error).isSessionEnded) tokens.clear();
      set({ isLoading: false, isAuthenticated: false, user: null });
    }
  },

  /**
   * @param {string} access_token
   * @param {string} refresh_token
   * @param {UserResponse} user
   */
  setSession: (access_token, refresh_token, user) => {
    tokens.set(access_token, refresh_token);
    set({ user, isAuthenticated: true, isLoading: false, deniedReason: null });
  },

  /** @param {Partial<UserResponse>} data */
  updateUser: (data) => set((state) => ({ user: { ...state.user, ...data } })),

  /**
   * Drop local state without calling the server.
   *
   * The transport calls this (via `onSessionEnded`) when a refresh fails, at
   * which point there is no valid token left to authenticate a logout with.
   */
  clearSession: () => {
    tokens.clear();
    set({ user: null, isAuthenticated: false, isLoading: false });
  },

  logout: async () => {
    // Bearer mode sends the stored refresh token; cookie mode sends none and the backend
    // reads its refresh cookie, then clears the cookies.
    const refresh = tokens.getRefresh();
    if (refresh || hasStoredSession()) await authApi.signOut(refresh ?? undefined).catch(() => {});
    get().clearSession();
  },
}));
