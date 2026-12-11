import { create } from 'zustand';
import * as SecureStore from '../api/secureStorage';
import { authApi } from '../features/auth/auth.api';
import { profileApi } from '../features/profile/profile.api';
import { toApiError } from '@civic/api-client';
import { logger } from '../utils/logger';
import { getPushToken, onPushTokenRefresh } from '@/features/notifications/pushToken';
import { stopSharingWorkerLocation } from '@/features/workers/workerLocation';
import { clearQueue } from '../api/offlineQueue';
import { queryClient } from '../lib/queryClient';
import { useNotificationStore } from './notificationStore';
import { useUiStore } from './uiStore';

// The last profile the server returned, so a restart without a connection can
// still route the user to their own screens instead of signing them out.
const CACHED_USER_KEY = 'cached_user';

async function cacheUser(user) {
  try {
    await SecureStore.setItemAsync(CACHED_USER_KEY, JSON.stringify(user));
  } catch (cacheError) {
    logger.warn('AuthStore', 'Could not cache the profile for offline start', cacheError);
  }
}

async function readCachedUser() {
  try {
    const cached = await SecureStore.getItemAsync(CACHED_USER_KEY);
    return cached ? JSON.parse(cached) : null;
  } catch {
    // A corrupt or unreadable cache is the same as no cache.
    return null;
  }
}

// Re-entrancy guard — sign-in and every return to the foreground call registerPushToken, and
// two overlapping calls would ask for permission twice.
let _registeringPushToken = false;
// FCM rotates tokens; the backend must hear about every new one. Subscribed once per app run.
let _unsubscribeTokenRefresh = null;

async function saveFcmToken(fcmToken) {
  try {
    // Signed out since the subscription began: the next sign-in registers the token afresh.
    if (!(await SecureStore.getItemAsync('access_token'))) return;
    await profileApi.updateMyProfile({ fcm_token: fcmToken });
  } catch (saveError) {
    logger.warn('AuthStore', 'Could not save the refreshed push token', saveError);
  }
}

// Attempt to register the device's FCM token and save it to the backend (best-effort).
// Safe to call repeatedly — FCM returns the same token until it rotates it.
export async function registerPushToken() {
  if (_registeringPushToken) return;
  _registeringPushToken = true; // set synchronously before any await to prevent race conditions

  try {
    // Never attempt token registration without an active session
    const accessToken = await SecureStore.getItemAsync('access_token');
    if (!accessToken) return;
    const Notifications = await import('expo-notifications');
    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;
    if (existing !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') return;

    // A real FCM registration token on iOS and Android (null in Expo Go and on web).
    const fcmToken = await getPushToken();
    if (fcmToken) {
      await profileApi.updateMyProfile({ fcm_token: fcmToken });
    }
    if (!_unsubscribeTokenRefresh) {
      _unsubscribeTokenRefresh = onPushTokenRefresh((refreshedToken) => {
        saveFcmToken(refreshedToken);
      });
    }
  } catch {
    // Push notifications are best-effort — never block login
  } finally {
    _registeringPushToken = false;
  }
}

/*
 * Everything the last account left on the device besides its tokens. Sign-out used to clear
 * only the tokens and the cached profile, so the next person to sign in on the phone inherited
 * the queued offline actions (replayed under their account), the cached server data (places
 * included, so new ones never appeared), the inbox and the home search (C2, B22, B86).
 */
async function clearAccountData() {
  queryClient.clear();
  useNotificationStore.setState({ notifications: [], unreadCount: 0, announcementBadge: 0 });
  useUiStore.getState().setSearch('');
  stopSharingWorkerLocation();
  try {
    await clearQueue();
  } catch (queueError) {
    logger.warn('AuthStore', 'Could not clear the offline queue', queueError);
  }
}

export const useAuthStore = create((set, get) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,
  mustChangePassword: false,

  // Called on app start — restore session from secure storage
  initSession: async () => {
    try {
      const token = await SecureStore.getItemAsync('access_token');
      if (!token) {
        set({ isLoading: false });
        return;
      }
      const data = await profileApi.getMyProfile();
      set({
        user: data,
        isAuthenticated: true,
        mustChangePassword: data.must_change_password || false,
        isLoading: false,
      });
      cacheUser(data);
      // Re-register push token on every app start — handles token rotation after reinstall
      registerPushToken();
    } catch (error) {
      // Only an ended session signs the user out. Starting the app with no
      // signal, or while the server is down, used to delete the tokens too.
      if (!toApiError(error).isSessionEnded) {
        const cachedUser = await readCachedUser();
        if (cachedUser) {
          set({
            user: cachedUser,
            isAuthenticated: true,
            mustChangePassword: cachedUser.must_change_password || false,
            isLoading: false,
          });
          return;
        }
        // No cached profile to route with: show sign-in, but keep the tokens so
        // the next start with a connection restores the session.
        set({ isLoading: false, isAuthenticated: false, user: null });
        return;
      }
      await get().clearSession();
      set({ isLoading: false });
    }
  },

  // Save tokens and fetch profile after login
  setSession: async (access_token, refresh_token) => {
    await SecureStore.setItemAsync('access_token', access_token);
    await SecureStore.setItemAsync('refresh_token', refresh_token);
    try {
      const data = await profileApi.getMyProfile();
      set({
        user: data,
        isAuthenticated: true,
        mustChangePassword: data.must_change_password || false,
      });
      cacheUser(data);
      // Register push token after successful login (best-effort)
      registerPushToken();
    } catch (error) {
      // Signed in with no profile is not a usable state: every screen routes on
      // the user's role. Undo the sign-in and let the screen show the error.
      await get().clearSession();
      throw error;
    }
  },

  updateUser: (updates) => {
    set((state) => ({ user: { ...state.user, ...updates } }));
    cacheUser(get().user);
  },

  setMustChangePassword: (val) => set({ mustChangePassword: val }),

  clearSession: async () => {
    await SecureStore.deleteItemAsync('access_token');
    await SecureStore.deleteItemAsync('refresh_token');
    await SecureStore.deleteItemAsync(CACHED_USER_KEY);
    set({ user: null, isAuthenticated: false, mustChangePassword: false });
    await clearAccountData();
  },

  logout: async () => {
    try {
      const refresh_token = await SecureStore.getItemAsync('refresh_token');
      if (refresh_token) await authApi.signOut(refresh_token);
    } catch {}
    await get().clearSession();
  },
}));
