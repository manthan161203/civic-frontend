/**
 * The admin app's HTTP client: `@civic/api-client` with the console's settings.
 *
 * Refresh, retries, the `/api/v1` envelope and `ApiError` all live in the
 * shared package. This file only says where the API is and where the tokens
 * are kept. Nothing above it should import axios or read tokens itself.
 */

import { createApiClient } from '@civic/api-client';

/**
 * `NEXT_PUBLIC_` is required for this to reach the browser bundle. The
 * localhost fallback lets `npm run dev` work with no `.env.local`; in a
 * production build a missing value is a deployment mistake, so it is logged.
 */
export const BASE_URL = (() => {
  const configured = process.env.NEXT_PUBLIC_API_URL;
  if (configured) return configured.replace(/\/+$/, '');
  if (process.env.NODE_ENV === 'production' && typeof window !== 'undefined') {
    console.error(
      '[api] NEXT_PUBLIC_API_URL is not set. The admin app will try localhost:8000 ' +
        'and every request will fail. Set it at build time.',
    );
  }
  return 'http://localhost:8000';
})();

/** Long enough for the slower admin reports; short enough to surface a hang. */
const TIMEOUT_MS = 20_000;

const ACCESS_TOKEN_KEY = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';

const isBrowser = () => typeof window !== 'undefined';

/** Synchronous, because the auth store reads it during render. */
export const tokens = {
  /** @returns {string | null} */
  getAccess: () => (isBrowser() ? localStorage.getItem(ACCESS_TOKEN_KEY) : null),
  /** @returns {string | null} */
  getRefresh: () => (isBrowser() ? localStorage.getItem(REFRESH_TOKEN_KEY) : null),
  /**
   * @param {string} accessToken
   * @param {string} refreshToken
   */
  set(accessToken, refreshToken) {
    if (!isBrowser()) return;
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  },
  clear() {
    if (!isBrowser()) return;
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
  },
};

const client = createApiClient({
  baseUrl: BASE_URL,
  timeoutMs: TIMEOUT_MS,
  tokenStorage: tokens,
  requestIdPrefix: 'admin',
});

/*
 * The verb helpers resolve to the response body (unwrapped from the envelope
 * on /api/v1). `index.js` still resolves to `{ data }` for the pages written
 * against axios; new code uses these.
 */
export const { http, onSessionEnded, withRetry, get, post, put, patch, del } = client;
export default http;
