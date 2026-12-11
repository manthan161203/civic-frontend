/**
 * The HTTP core both apps build their client from.
 *
 * Each app supplies what differs (where tokens live, the base URL, how to wait
 * out an offline spell) and gets back the same behaviour:
 *
 * - a bearer token on every request, or in cookie mode (the admin console) the
 *   backend's httpOnly cookies plus the CSRF token on writes, and an
 *   `X-Request-ID` the backend logs;
 * - on 401, one refresh shared by every request that is waiting, then a replay;
 *   only a refresh that fails ends the session, and 403 never does;
 * - retries with backoff for transient failures, and only for requests that are
 *   safe to repeat (GET, HEAD, OPTIONS, PUT, or a write with an Idempotency-Key); never
 *   for an answer that names a reason (`errors[].code`), and a 503 only with `Retry-After`;
 * - the `/api/v1` envelope unwrapped (the health probes' bare bodies returned as they are);
 * - every rejection an `ApiError`.
 */

import axios from 'axios';
import type { AxiosInstance, AxiosRequestConfig, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

import { isVersionedUrl, unwrapBody } from './envelope';
import { ApiError, isBrowserOnline, toApiError } from './errors';

type MaybePromise<T> = T | Promise<T>;

/** Where the app keeps its tokens: localStorage on the web, SecureStore on a phone. */
export interface TokenStorage {
  getAccess(): MaybePromise<string | null>;
  getRefresh(): MaybePromise<string | null>;
  set(accessToken: string, refreshToken: string): MaybePromise<void>;
  clear(): MaybePromise<void>;
}

/** Callbacks for the app's network-status UI and debug logging. All optional. */
export interface ApiClientHooks {
  onRequestStart?(config: InternalAxiosRequestConfig): void;
  onRequestFinish?(outcome: { isOk: boolean; isNetworkFailure: boolean; status: number | null; url: string }): void;
  /** Called once per request that starts retrying, and once when it stops. */
  onRetryStart?(): void;
  onRetryFinish?(): void;
  /**
   * Wait before the next attempt. The default sleeps `delayMs`; the mobile app
   * waits for the radio to come back instead. Resolve `false` to give up.
   */
  waitBeforeRetry?(delayMs: number): Promise<boolean>;
}

/**
 * `bearer`: tokens from `tokenStorage` in the Authorization header (mobile).
 * `cookie`: the backend keeps the tokens in httpOnly cookies the page cannot read; every
 * request is sent with credentials and `X-Auth-Mode: cookie`, and every write echoes the
 * readable `civic_csrf` cookie in `X-CSRF-Token` (the admin console).
 */
export type AuthMode = 'bearer' | 'cookie';

export interface ApiClientOptions {
  baseUrl: string;
  timeoutMs: number;
  tokenStorage: TokenStorage;
  authMode?: AuthMode;
  /** Prefixes the generated X-Request-ID, so logs show which app sent a request. */
  requestIdPrefix: string;
  /** Total attempts for a retryable request, the first one included. */
  maxAttempts?: number;
  baseDelayMs?: number;
  /** Auth paths where a 401 means "wrong credentials", never "refresh and replay". */
  noRefreshPaths?: readonly string[];
  refreshPath?: string;
  hooks?: ApiClientHooks;
  /**
   * Makes the Idempotency-Key for an /api/v1 write; defaults to `crypto.randomUUID`. React
   * Native has no Web Crypto, so the mobile app passes expo-crypto's `randomUUID`.
   */
  createIdempotencyKey?: () => string;
  /** Makes the unique part of each X-Request-ID; defaults to `crypto.randomUUID`, like the key. */
  createRequestId?: () => string;
  /**
   * Whether the device has a connection right now, so a failed request can say "offline"
   * only when it is. Defaults to `navigator.onLine`, which React Native does not have.
   */
  isOnline?: () => boolean;
}

export interface RequestOptions extends Omit<AxiosRequestConfig, 'url' | 'method' | 'data'> {
  /** Overrides the client's attempt count for this request. */
  maxAttempts?: number;
}

export const AUTH_MODE_HEADER = 'X-Auth-Mode';
export const CSRF_COOKIE = 'civic_csrf';
export const CSRF_HEADER = 'X-CSRF-Token';
const SAFE_METHODS = new Set(['get', 'head', 'options']);

/** The CSRF cookie's value, readable by the page because the backend sets it without httpOnly. */
export function readCsrfToken(): string | null {
  const cookieJar = (globalThis as { document?: { cookie?: string } }).document?.cookie ?? '';
  for (const part of cookieJar.split(';')) {
    const [name, ...value] = part.trim().split('=');
    if (name === CSRF_COOKIE) return decodeURIComponent(value.join('='));
  }
  return null;
}

const DEFAULT_MAX_ATTEMPTS = 3;
const DEFAULT_BASE_DELAY_MS = 500;
const RETRY_JITTER_MS = 250;
/** A `Retry-After` longer than this is not waited out: the caller hears about it instead. */
const MAX_RETRY_AFTER_MS = 10_000;

const DEFAULT_NO_REFRESH_PATHS = [
  '/auth/refresh',
  '/auth/login',
  '/auth/register',
  '/auth/send-otp',
  '/auth/verify-otp',
  '/auth/google',
  '/auth/forgot-password',
  '/auth/reset-password',
] as const;

/** Methods that do the same thing however many times they are sent. */
const REPEATABLE_METHODS = new Set(['get', 'head', 'options', 'put']);
const IDEMPOTENCY_HEADER = 'idempotency-key';

/*
 * POST, PATCH and DELETE are sent once. A timeout usually means the server did
 * the work and only the response was slow, so a retry repeats the action: a
 * geofence broadcast once went out three times.
 */
function isRepeatable(method: string, headers: AxiosRequestConfig['headers']): boolean {
  if (REPEATABLE_METHODS.has(method.toLowerCase())) return true;
  if (!headers) return false;
  return Object.keys(headers).some((name) => name.toLowerCase() === IDEMPOTENCY_HEADER);
}

/*
 * An /api/v1 write gets an Idempotency-Key, so the server answers a retry with the first
 * response instead of doing the write again; that makes it safe to retry after a timeout.
 * Paths outside `/api/v1` (the health probes) get none; they take no writes.
 */
function needsIdempotencyKey(method: string, url: string, headers: AxiosRequestConfig['headers']): boolean {
  if (REPEATABLE_METHODS.has(method.toLowerCase()) || !isVersionedUrl(url)) return false;
  return !headers || !Object.keys(headers).some((name) => name.toLowerCase() === IDEMPOTENCY_HEADER);
}

/**
 * A random UUID v4 from the platform's Web Crypto: `crypto.randomUUID`, or `getRandomValues`
 * where only that exists (a page served over plain http on a LAN address). There is no
 * `Math.random` fallback: a guessable key could replay someone else's response, so a platform
 * without Web Crypto (React Native) must pass its own generator.
 */
export function createRandomIdempotencyKey(): string {
  const cryptoApi = (globalThis as { crypto?: Crypto }).crypto;
  if (cryptoApi?.randomUUID) return cryptoApi.randomUUID();
  if (!cryptoApi?.getRandomValues) {
    throw new Error('No Web Crypto here: pass createIdempotencyKey and createRequestId to createApiClient.');
  }
  const bytes = new Uint8Array(16);
  cryptoApi.getRandomValues(bytes);
  // Version 4 and the RFC 4122 variant, so servers that validate UUIDs accept it.
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const sleep = (delayMs: number) => new Promise<boolean>((resolve) => setTimeout(() => resolve(true), delayMs));

interface RetryableConfig extends InternalAxiosRequestConfig {
  _hasRetriedAfterRefresh?: boolean;
}

export function createApiClient(options: ApiClientOptions) {
  const {
    baseUrl,
    timeoutMs,
    tokenStorage,
    authMode = 'bearer',
    requestIdPrefix,
    maxAttempts: defaultMaxAttempts = DEFAULT_MAX_ATTEMPTS,
    baseDelayMs = DEFAULT_BASE_DELAY_MS,
    noRefreshPaths = DEFAULT_NO_REFRESH_PATHS,
    createIdempotencyKey = createRandomIdempotencyKey,
    createRequestId = createRandomIdempotencyKey,
    isOnline = isBrowserOnline,
    refreshPath = '/api/v1/auth/refresh',
    hooks = {},
  } = options;

  const usesCookies = authMode === 'cookie';
  const authHeaders: Record<string, string> = usesCookies ? { [AUTH_MODE_HEADER]: 'cookie' } : {};

  const http: AxiosInstance = axios.create({
    baseURL: baseUrl,
    timeout: timeoutMs,
    headers: { 'Content-Type': 'application/json', ...authHeaders },
    // Cookies go to the API's origin only with credentials, and only then are the ones it sets kept.
    withCredentials: usesCookies,
  });

  /** The CSRF header a cookie-authenticated write needs; none for reads or bearer clients. */
  function csrfHeaders(method: string | undefined): Record<string, string> {
    if (!usesCookies || SAFE_METHODS.has((method ?? 'get').toLowerCase())) return {};
    const csrfToken = readCsrfToken();
    return csrfToken ? { [CSRF_HEADER]: csrfToken } : {};
  }

  /* Session-ended notification. The client never navigates; the auth store listens. */

  const sessionEndedHandlers = new Set<() => void>();

  function onSessionEnded(handler: () => void): () => void {
    sessionEndedHandlers.add(handler);
    return () => {
      sessionEndedHandlers.delete(handler);
    };
  }

  async function endSession(): Promise<void> {
    // A storage failure must not keep a dead session alive.
    try {
      await tokenStorage.clear();
    } catch (error) {
      console.error('[api] could not clear the stored tokens', error);
    }
    for (const handler of sessionEndedHandlers) {
      try {
        handler();
      } catch (error) {
        console.error('[api] a session-ended handler threw', error);
      }
    }
  }

  /* Request decoration */

  http.interceptors.request.use(async (config) => {
    const accessToken = usesCookies ? null : await tokenStorage.getAccess();
    if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
    for (const [name, value] of Object.entries(csrfHeaders(config.method))) config.headers[name] = value;
    if (!config.headers['X-Request-ID']) {
      config.headers['X-Request-ID'] = `${requestIdPrefix}-${createRequestId()}`;
    }
    hooks.onRequestStart?.(config);
    return config;
  });

  /* Single-flight refresh: N concurrent 401s produce one refresh call. */

  let refreshInFlight: Promise<string> | null = null;

  function refreshAccessToken(): Promise<string> {
    if (refreshInFlight) return refreshInFlight;
    refreshInFlight = (async () => {
      if (usesCookies) {
        // The refresh cookie is sent by the browser; the new tokens come back as cookies.
        await axios.post(
          `${baseUrl}${refreshPath}`,
          {},
          {
            timeout: timeoutMs,
            withCredentials: true,
            headers: { 'Content-Type': 'application/json', ...authHeaders, ...csrfHeaders('post') },
          },
        );
        return '';
      }
      const refreshToken = await tokenStorage.getRefresh();
      if (!refreshToken) throw new Error('no refresh token');
      // A bare axios call: going through `http` would re-enter the interceptors
      // with the expired access token.
      const response = await axios.post(
        `${baseUrl}${refreshPath}`,
        { refresh_token: refreshToken },
        { timeout: timeoutMs, headers: { 'Content-Type': 'application/json' } },
      );
      const tokenPair = unwrapBody<{ access_token?: string; refresh_token?: string } | null>(
        refreshPath,
        response.data,
      );
      if (!tokenPair?.access_token || !tokenPair.refresh_token) {
        throw new Error('the refresh response has no tokens');
      }
      await tokenStorage.set(tokenPair.access_token, tokenPair.refresh_token);
      return tokenPair.access_token;
    })().finally(() => {
      refreshInFlight = null;
    });
    return refreshInFlight;
  }

  const isNoRefreshPath = (url: string | undefined) =>
    noRefreshPaths.some((path) => (url ?? '').includes(path));

  http.interceptors.response.use(
    (response) => {
      hooks.onRequestFinish?.({ isOk: true, isNetworkFailure: false, status: response.status, url: response.config.url ?? '' });
      return response;
    },
    async (error) => {
      const original = error?.config as RetryableConfig | undefined;
      const status: number | null = error?.response?.status ?? null;
      hooks.onRequestFinish?.({
        isOk: false,
        isNetworkFailure: Boolean(error?.isAxiosError && !error.response),
        status,
        url: original?.url ?? '',
      });

      /*
       * 401 tries a refresh first and ends the session only if that fails.
       * The old clients checked "401 or 403" first and logged out, so the
       * refresh code never ran and every token expiry was a hard logout.
       */
      if (status === 401 && original && !original._hasRetriedAfterRefresh && !isNoRefreshPath(original.url)) {
        original._hasRetriedAfterRefresh = true;
        let accessToken: string;
        try {
          accessToken = await refreshAccessToken();
        } catch {
          await endSession();
          throw new ApiError({
            kind: 'unauthenticated',
            message: 'Your session has expired. Please sign in again.',
            status: 401,
            cause: error,
          });
        }
        if (accessToken) original.headers.Authorization = `Bearer ${accessToken}`;
        // The refresh set a new CSRF cookie; the replayed write must carry it.
        for (const [name, value] of Object.entries(csrfHeaders(original.method))) original.headers[name] = value;
        return http(original);
      }

      // A 401 that a refresh cannot fix (the replay failed too) ends the session.
      if (status === 401 && !isNoRefreshPath(original?.url)) await endSession();

      throw toApiError(error, { isOnline });
    },
  );

  /* Retry */

  async function withRetry<T>(attempt: () => Promise<T>, maxAttempts = defaultMaxAttempts): Promise<T> {
    let hasAnnouncedRetry = false;
    try {
      for (let attemptNumber = 1; ; attemptNumber += 1) {
        try {
          return await attempt();
        } catch (error) {
          const failure = toApiError(error, { isOnline });
          if (!failure.retryable || attemptNumber >= maxAttempts) throw failure;
          // The server asked for a longer pause than anyone will wait on a spinner.
          if ((failure.retryAfterMs ?? 0) > MAX_RETRY_AFTER_MS) throw failure;
          if (!hasAnnouncedRetry) {
            hasAnnouncedRetry = true;
            hooks.onRetryStart?.();
          }
          // Exponential backoff with jitter, so every open tab does not hit a
          // recovering server at the same instant.
          const backoffMs = baseDelayMs * 2 ** (attemptNumber - 1) + Math.random() * RETRY_JITTER_MS;
          const delayMs = Math.max(backoffMs, failure.retryAfterMs ?? 0);
          const shouldContinue = await (hooks.waitBeforeRetry ?? sleep)(delayMs);
          if (!shouldContinue) throw failure;
        }
      }
    } finally {
      if (hasAnnouncedRetry) hooks.onRetryFinish?.();
    }
  }

  /* Verb helpers: they resolve to the payload, not the axios response. */

  function send<T>(
    method: 'get' | 'delete' | 'post' | 'put' | 'patch',
    url: string,
    body: unknown,
    requestOptions: RequestOptions = {},
  ): Promise<T> {
    const { maxAttempts, ...config } = requestOptions;
    if (needsIdempotencyKey(method, url, config.headers)) {
      // One key for the whole call: every retry below sends the same headers object.
      config.headers = { ...config.headers, 'Idempotency-Key': createIdempotencyKey() };
    }
    const attempts = isRepeatable(method, config.headers) ? (maxAttempts ?? defaultMaxAttempts) : 1;
    const attempt = (): Promise<AxiosResponse> =>
      method === 'get' || method === 'delete' ? http[method](url, config) : http[method](url, body, config);
    return withRetry(attempt, attempts).then((response) => unwrapBody<T>(url, response.data));
  }

  return {
    http,
    tokens: tokenStorage,
    onSessionEnded,
    withRetry,
    get: <T = unknown>(url: string, config?: RequestOptions) => send<T>('get', url, undefined, config),
    post: <T = unknown>(url: string, body?: unknown, config?: RequestOptions) => send<T>('post', url, body, config),
    put: <T = unknown>(url: string, body?: unknown, config?: RequestOptions) => send<T>('put', url, body, config),
    patch: <T = unknown>(url: string, body?: unknown, config?: RequestOptions) => send<T>('patch', url, body, config),
    del: <T = unknown>(url: string, config?: RequestOptions) => send<T>('delete', url, undefined, config),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
