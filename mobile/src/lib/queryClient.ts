/**
 * TanStack Query for the mobile app: one client, told when the device is online (NetInfo) and
 * when the app is in the foreground (AppState), so queries pause offline and refetch on return.
 *
 * Retries are off here because the transport already retries: `withRetry` in @civic/api-client
 * makes up to 3 attempts with backoff on retryable errors. Retrying in both layers multiplied
 * one failure into nine requests in the admin app before it was turned off there too.
 */

import NetInfo from '@react-native-community/netinfo';
import { QueryClient, focusManager, onlineManager } from '@tanstack/react-query';
import { AppState, Platform, type AppStateStatus } from 'react-native';

const STALE_TIME_MS = 30_000;

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: STALE_TIME_MS,
      retry: false,
      // AppState drives focus on native; the browser's own focus events do on web.
      refetchOnWindowFocus: true,
    },
    mutations: { retry: false },
  },
});

let isWired = false;

/** Connects online and focus state to TanStack Query; safe to call more than once. */
export function wireQueryLifecycle(): () => void {
  if (isWired) return () => {};
  isWired = true;

  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => {
      setOnline(state.isConnected !== false && state.isInternetReachable !== false);
    }),
  );

  if (Platform.OS === 'web') {
    return () => {
      isWired = false;
    };
  }
  const subscription = AppState.addEventListener('change', (status: AppStateStatus) => {
    focusManager.setFocused(status === 'active');
  });
  return () => {
    subscription.remove();
    isWired = false;
  };
}
