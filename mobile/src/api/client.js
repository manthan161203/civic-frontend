/**
 * The mobile app's HTTP client: `@civic/api-client` with the app's settings.
 *
 * Refresh, retries, the `/api/v1` envelope and `ApiError` all live in the
 * shared package. This file says where the API is, keeps the tokens in
 * SecureStore, and feeds the offline banner. Nothing above it should import
 * axios or read SecureStore for credentials.
 */

import { createApiClient } from '@civic/api-client';
import * as SecureStore from './secureStorage';
import { createUuid } from '../utils/uuid';
import { API_URL, API_TIMEOUT_MS, API_MAX_RETRIES, DEBUG_NETWORK } from '../config/env';
import {
  noteRequestStarted,
  noteRequestFinished,
  noteRetryStarted,
  noteRetryFinished,
  getNetworkState,
  waitForConnection,
} from './networkStatus';

/** Resolved and validated per environment in `@/config/env`. */
export const BASE_URL = API_URL;

const ACCESS_TOKEN_KEY = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';

/** How long a retry waits for the radio to come back before giving up. */
const RECONNECT_WAIT_MS = 15_000;
const RETRY_BASE_DELAY_MS = 700;

export const tokens = {
  /** @returns {Promise<string | null>} */
  getAccess: () => SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
  /** @returns {Promise<string | null>} */
  getRefresh: () => SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
  /**
   * @param {string} accessToken
   * @param {string} refreshToken
   */
  async set(accessToken, refreshToken) {
    await SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken);
    await SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
  },
  async clear() {
    // A failed delete must not stop the other one: a stale token left behind
    // is worse than a redundant delete.
    await SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY).catch(() => {});
    await SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY).catch(() => {});
  },
};

const client = createApiClient({
  baseUrl: BASE_URL,
  timeoutMs: API_TIMEOUT_MS,
  tokenStorage: tokens,
  requestIdPrefix: 'mobile',
  maxAttempts: API_MAX_RETRIES,
  baseDelayMs: RETRY_BASE_DELAY_MS,
  createIdempotencyKey: createUuid,
  createRequestId: createUuid,
  // React Native has no navigator.onLine; NetInfo (merged with what requests saw) knows.
  isOnline: () => !getNetworkState().isOffline,
  hooks: {
    onRequestStart(config) {
      // The banner needs to know a request is in flight before it calls the
      // network "slow".
      noteRequestStarted();
      if (DEBUG_NETWORK) console.log(`[api] → ${config.method?.toUpperCase()} ${config.url}`);
    },
    onRequestFinish({ isOk, isNetworkFailure, status, url }) {
      noteRequestFinished({ ok: isOk, isNetworkFailure });
      if (DEBUG_NETWORK) console.log(`[api] ${isOk ? '←' : '✗'} ${status ?? 'network'} ${url}`);
    },
    onRetryStart: noteRetryStarted,
    onRetryFinish: noteRetryFinished,
    /*
     * Backing off and retrying while the phone is in a tunnel only spends the
     * retry budget before the connection returns, so an offline device waits
     * for the radio instead of the timer.
     */
    async waitBeforeRetry(delayMs) {
      if (getNetworkState().isOffline) return waitForConnection(RECONNECT_WAIT_MS);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      return true;
    },
  },
});

/*
 * The verb helpers resolve to the response body (unwrapped from the envelope
 * on /api/v1). The domain modules in this folder still resolve to `{ data }`,
 * because every screen destructures that; new code uses these.
 */
export const { http: api, onSessionEnded, withRetry, get, post, put, patch, del } = client;

export { getErrorMessage, getFieldErrors, ApiError, toApiError, isQueueable } from '@civic/api-client';
export default api;
