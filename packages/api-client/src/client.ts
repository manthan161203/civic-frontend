/**
 * The HTTP core both apps build their client from.
 *
 * Each app supplies what differs (where tokens live, the base URL, how to wait
 * out an offline spell) and gets back the same behaviour:
 *
 * - a bearer token on every request and an `X-Request-ID` the backend logs;
 * - on 401, one refresh shared by every request that is waiting, then a replay;
 *   only a refresh that fails ends the session, and 403 never does;
 * - retries with backoff for transient failures, and only for requests that are
 *   safe to repeat (GET, HEAD, OPTIONS, PUT, or a write with an Idempotency-Key);
 * - the `/api/v1` envelope unwrapped, legacy bodies returned as they are;
 * - every rejection an `ApiError`.
 */

import axios from 'axios';
import type { AxiosInstance, AxiosRequestConfig, AxiosResponse, InternalAxiosRequestConfig } from 'axios';

import { isVersionedUrl, unwrapBody } from './envelope';
import { ApiError, toApiError } from './errors';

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

export interface ApiClientOptions {
  baseUrl: string;
  timeoutMs: number;
  tokenStorage: TokenStorage;
  /** Prefixes the generated X-Request-ID, so logs show which app sent a request. */
  requestIdPrefix: string;
  /** Total attempts for a retryable request, the first one included. */
  maxAttempts?: number;
  baseDelayMs?: number;
  /** Auth paths where a 401 means "wrong credentials", never "refresh and replay". */
  noRefreshPaths?: readonly string[];
  refreshPath?: string;
  hooks?: ApiClientHooks;
  /** Makes the Idempotency-Key for an /api/v1 write; defaults to a random UUID. */
  createIdempotencyKey?: () => string;
}

export interface RequestOptions extends Omit<AxiosRequestConfig, 'url' | 'method' | 'data'> {
  /** Overrides the client's attempt count for this request. */
  maxAttempts?: number;
}

const DEFAULT_MAX_ATTEMPTS = 3;
const DEFAULT_BASE_DELAY_MS = 500;
const RETRY_JITTER_MS = 250;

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
 * Legacy paths get none: their server code ignores the header, and a retry would repeat
 * the write.
 */
function needsIdempotencyKey(method: string, url: string, headers: AxiosRequestConfig['headers']): boolean {
  if (REPEATABLE_METHODS.has(method.toLowerCase()) || !isVersionedUrl(url)) return false;
  return !headers || !Object.keys(headers).some((name) => name.toLowerCase() === IDEMPOTENCY_HEADER);
}

/** A random UUID v4, from `crypto.randomUUID` where the platform has it. */
export function createRandomIdempotencyKey(): string {
  const cryptoApi = (globalThis as { crypto?: Crypto }).crypto;
  if (cryptoApi?.randomUUID) return cryptoApi.randomUUID();
  const bytes = new Uint8Array(16);
  if (cryptoApi?.getRandomValues) {
    cryptoApi.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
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
    requestIdPrefix,
    maxAttempts: defaultMaxAttempts = DEFAULT_MAX_ATTEMPTS,
    baseDelayMs = DEFAULT_BASE_DELAY_MS,
    noRefreshPaths = DEFAULT_NO_REFRESH_PATHS,
    createIdempotencyKey = createRandomIdempotencyKey,
    refreshPath = '/api/v1/auth/refresh',
    hooks = {},
  } = options;

  const http: AxiosInstance = axios.create({
    baseURL: baseUrl,
    timeout: timeoutMs,
    headers: { 'Content-Type': 'application/json' },
  });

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

  let requestCounter = 0;

  http.interceptors.request.use(async (config) => {
    const accessToken = await tokenStorage.getAccess();
    if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
    if (!config.headers['X-Request-ID']) {
      requestCounter += 1;
      config.headers['X-Request-ID'] = `${requestIdPrefix}-${Date.now().toString(36)}-${requestCounter.toString(36)}`;
    }
    hooks.onRequestStart?.(config);
    return config;
  });

  /* Single-flight refresh: N concurrent 401s produce one refresh call. */

  let refreshInFlight: Promise<string> | null = null;

  function refreshAccessToken(): Promise<string> {
    if (refreshInFlight) return refreshInFlight;
    refreshInFlight = (async () => {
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
        original.headers.Authorization = `Bearer ${accessToken}`;
        return http(original);
      }

      // A 401 that a refresh cannot fix (the replay failed too) ends the session.
      if (status === 401 && !isNoRefreshPath(original?.url)) await endSession();

      throw toApiError(error);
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
          const failure = toApiError(error);
          if (!failure.retryable || attemptNumber >= maxAttempts) throw failure;
          if (!hasAnnouncedRetry) {
            hasAnnouncedRetry = true;
            hooks.onRetryStart?.();
          }
          // Exponential backoff with jitter, so every open tab does not hit a
          // recovering server at the same instant.
          const delayMs = baseDelayMs * 2 ** (attemptNumber - 1) + Math.random() * RETRY_JITTER_MS;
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
