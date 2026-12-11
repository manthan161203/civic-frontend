/**
 * One error shape for both apps.
 *
 * Everything the client rejects with is an `ApiError`, whether the backend
 * answered with a bare FastAPI `{ detail }` body (outside `/api/v1`), an `/api/v1` envelope, or did not
 * answer at all. Screens read `message`, `kind` and `fieldErrors` and never
 * look at status codes or axios internals.
 */

import { isEnvelope } from './envelope';

/**
 * `client` is the odd one out: our own code threw, no request failed. It
 * exists so that a bug in a success path is never shown to the user as a
 * connection problem.
 */
export type ErrorKind =
  | 'network'
  | 'timeout'
  | 'canceled'
  | 'unauthenticated'
  | 'forbidden'
  | 'validation'
  | 'notFound'
  | 'conflict'
  | 'rateLimited'
  | 'server'
  | 'client'
  | 'unknown';

/** Per-field messages, keyed by a dotted path such as `email` or `shifts.0.start_time`. */
export type FieldErrors = Record<string, string>;

export interface ApiErrorInit {
  kind: ErrorKind;
  /** User-facing and safe to render. */
  message: string;
  status?: number | null;
  fieldErrors?: FieldErrors | null;
  retryable?: boolean;
  /** The X-Request-ID, so a support report can be matched to the backend log line. */
  requestId?: string | null;
  /**
   * The machine-readable reason from an `/api/v1` envelope (`errors[].code`, such as
   * `phone_change_unavailable`), so a screen can branch on it instead of on the wording.
   */
  code?: string | null;
  /** The device itself had no connection when the request failed (a `network` error only). */
  isDeviceOffline?: boolean;
  /** How long the server asked us to wait (`Retry-After`), when it said. */
  retryAfterMs?: number | null;
  cause?: unknown;
}

export class ApiError extends Error {
  readonly kind: ErrorKind;
  readonly status: number | null;
  readonly fieldErrors: FieldErrors | null;
  readonly retryable: boolean;
  readonly requestId: string | null;
  readonly code: string | null;
  readonly isDeviceOffline: boolean;
  readonly retryAfterMs: number | null;
  readonly cause: unknown;

  constructor({
    kind,
    message,
    status,
    fieldErrors,
    retryable,
    requestId,
    code,
    isDeviceOffline,
    retryAfterMs,
    cause,
  }: ApiErrorInit) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status ?? null;
    this.fieldErrors = fieldErrors ?? null;
    this.retryable = retryable ?? false;
    this.requestId = requestId ?? null;
    this.code = code ?? null;
    this.isDeviceOffline = isDeviceOffline ?? false;
    this.retryAfterMs = retryAfterMs ?? null;
    this.cause = cause;
  }

  /** Re-sending the identical request could plausibly succeed. */
  get isTransient(): boolean {
    return this.retryable;
  }

  /** The session is gone and the user has to sign in again. */
  get isSessionEnded(): boolean {
    return this.kind === 'unauthenticated';
  }

  /**
   * Signed in, but not allowed. Scoped admins get 403 routinely, so it must
   * never be treated like an ended session: the old clients logged them out.
   */
  get isForbidden(): boolean {
    return this.kind === 'forbidden';
  }

  /**
   * Worth an "offline" affordance rather than an error toast. Only when the device itself has
   * no connection: a server that cannot be reached is not the user's connection, and calling it
   * "offline" hid the Retry button while the phone was online.
   */
  get isOffline(): boolean {
    return this.kind === 'network' && this.isDeviceOffline;
  }
}

/** Copy for statuses that carry no useful message from the server. */
const GENERIC_MESSAGES: Record<number, string> = {
  400: 'That request was not valid. Please check the form and try again.',
  401: 'Your session has expired. Please sign in again.',
  403: 'You do not have permission to do this.',
  404: 'That is no longer available.',
  409: 'That conflicts with something that already exists.',
  413: 'That file is too large.',
  429: 'Too many requests. Please wait a moment and try again.',
  500: 'The server ran into a problem. Please try again.',
  501: 'That feature is not enabled on this server.',
  502: 'The server is unreachable right now. Please try again.',
  503: 'The service is temporarily unavailable. Please try again.',
  504: 'The server took too long to respond. Please try again.',
};

const KIND_BY_STATUS: Record<number, ErrorKind> = {
  401: 'unauthenticated',
  403: 'forbidden',
  404: 'notFound',
  409: 'conflict',
  422: 'validation',
  429: 'rateLimited',
};

const FALLBACK_MESSAGE = 'Something went wrong. Please try again.';
const VALIDATION_MESSAGE = 'Please correct the highlighted fields.';

type UnknownRecord = Record<string, unknown>;

const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === 'object' && value !== null;

const nonEmptyString = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() ? value.trim() : null;

/**
 * Field messages from a bare FastAPI 422 (outside `/api/v1`): `{ detail: [{ loc, msg }] }`, where
 * `loc` starts with the source ("body", "query") and continues with the path.
 */
function parseLegacyValidationDetail(detail: unknown): FieldErrors | null {
  if (!Array.isArray(detail)) return null;
  const fields: FieldErrors = {};
  for (const entry of detail) {
    const location = isRecord(entry) && Array.isArray(entry.loc) ? entry.loc : [];
    const path = location.slice(1).map(String).filter(Boolean);
    const key = path.length ? path.join('.') : 'general';
    // The first message per field is usually the most specific one.
    if (!fields[key]) fields[key] = nonEmptyString(isRecord(entry) ? entry.msg : null) ?? 'Invalid value';
  }
  return Object.keys(fields).length ? fields : null;
}

/**
 * Field messages from an `/api/v1` envelope: `errors: [{ field, message }]`.
 * Entries without a field repeat the top-level message, so they are skipped.
 */
function parseEnvelopeErrors(errors: unknown): FieldErrors | null {
  if (!Array.isArray(errors)) return null;
  const fields: FieldErrors = {};
  for (const entry of errors) {
    if (!isRecord(entry)) continue;
    const field = nonEmptyString(entry.field);
    if (field && !fields[field]) fields[field] = nonEmptyString(entry.message) ?? 'Invalid value';
  }
  return Object.keys(fields).length ? fields : null;
}

/**
 * The server's own message, when it sent one worth showing. The backend words
 * these for the user ("After-photo is required to resolve a high-priority
 * issue"), so they beat any generic copy.
 */
function findServerMessage(body: unknown): string | null {
  if (typeof body === 'string') return nonEmptyString(body);
  if (!isRecord(body)) return null;
  return nonEmptyString(body.detail) ?? nonEmptyString(body.message);
}

/**
 * The default connectivity check: the browser's `navigator.onLine`. React Native has no
 * `navigator.onLine` (it is undefined), so there this says "online" and the app passes its own
 * check (NetInfo) through `ToApiErrorOptions.isOnline`.
 */
export const isBrowserOnline = (): boolean =>
  typeof navigator === 'undefined' || navigator.onLine !== false;

export interface ToApiErrorOptions {
  /** Whether the device has a connection right now; defaults to `isBrowserOnline`. */
  isOnline?: () => boolean;
}

/** The first `errors[].code` of an envelope, if the server sent one. */
function findEnvelopeCode(errors: unknown): string | null {
  if (!Array.isArray(errors)) return null;
  for (const entry of errors) {
    const code = isRecord(entry) ? nonEmptyString(entry.code) : null;
    if (code) return code;
  }
  return null;
}

/** `Retry-After` in milliseconds: either delay-seconds or an HTTP date. */
function parseRetryAfterMs(headers: Record<string, unknown> | undefined): number | null {
  const entry = headers
    ? Object.entries(headers).find(([name]) => name.toLowerCase() === 'retry-after')
    : undefined;
  const raw = nonEmptyString(entry?.[1]);
  if (!raw) return null;
  if (/^\d+$/.test(raw)) return Number(raw) * 1000;
  const retryAt = Date.parse(raw);
  return Number.isNaN(retryAt) ? null : Math.max(0, retryAt - Date.now());
}

/**
 * Whether sending the same request again could succeed.
 *
 * - A response that names a reason (`errors[].code`) is a decision, not a hiccup: the
 *   backend's `phone_change_unavailable` 503 was retried three times under "Connection
 *   problem — retrying…" and then failed with no message.
 * - 503 means "unavailable": only worth repeating when the server says when (`Retry-After`).
 * - 429 and the other 5xx can pass on a second try; any other 4xx fails the same way.
 */
function isRetryableResponse(status: number, code: string | null, retryAfterMs: number | null): boolean {
  if (code) return false;
  if (status === 503) return retryAfterMs !== null;
  return status === 429 || (status >= 500 && status < 600);
}

interface AxiosLikeError {
  isAxiosError?: boolean;
  code?: string;
  name?: string;
  response?: { status: number; data?: unknown; headers?: Record<string, unknown> };
}

/** Normalise anything a request can throw into an `ApiError`. */
export function toApiError(error: unknown, options: ToApiErrorOptions = {}): ApiError {
  if (error instanceof ApiError) return error;
  const failure = (isRecord(error) ? error : {}) as AxiosLikeError;

  // Aborted on purpose (navigation, an AbortController). Callers swallow it.
  if (failure.code === 'ERR_CANCELED' || failure.name === 'CanceledError') {
    return new ApiError({ kind: 'canceled', message: 'Request canceled.', cause: error });
  }

  if (failure.code === 'ECONNABORTED' || failure.code === 'ETIMEDOUT') {
    return new ApiError({
      kind: 'timeout',
      message: 'The request timed out. Check your connection and try again.',
      retryable: true,
      cause: error,
    });
  }

  // DNS, connection refused, offline, CORS: axios failed with no response.
  if (failure.isAxiosError && !failure.response) {
    const isDeviceOffline = !(options.isOnline ?? isBrowserOnline)();
    return new ApiError({
      kind: 'network',
      message: isDeviceOffline
        ? 'You appear to be offline. Check your connection and try again.'
        : 'Could not reach the server. Please try again in a moment.',
      retryable: true,
      isDeviceOffline,
      cause: error,
    });
  }

  /*
   * Neither a response nor a transport failure, so our own code threw inside
   * a try block. Reporting it as "could not reach the server" once sent a
   * debugging session chasing CORS for a request that had returned 200, so it
   * gets honest copy and the real stack in the console.
   */
  if (!failure.response) {
    console.error('[api] A client-side error reached toApiError; this is a bug, not a connection problem:', error);
    return new ApiError({
      kind: 'client',
      message: 'Something went wrong in the app. Please reload and try again.',
      cause: error,
    });
  }

  const { status, data: body, headers } = failure.response;
  const envelope = isEnvelope(body) ? body : null;
  const requestId =
    nonEmptyString(headers?.['x-request-id']) ?? nonEmptyString(envelope?.request_id) ?? null;

  const fieldErrors = envelope
    ? parseEnvelopeErrors(envelope.errors)
    : status === 422 && isRecord(body)
      ? parseLegacyValidationDetail(body.detail)
      : null;

  const kind: ErrorKind = KIND_BY_STATUS[status] ?? (status >= 500 ? 'server' : 'unknown');
  const code = envelope ? findEnvelopeCode(envelope.errors) : null;
  const retryAfterMs = parseRetryAfterMs(headers);

  // A 422 with per-field messages points at the form; otherwise prefer the
  // server's words, then generic copy for the status.
  const message =
    (status === 422 && fieldErrors ? VALIDATION_MESSAGE : findServerMessage(body)) ??
    GENERIC_MESSAGES[status] ??
    FALLBACK_MESSAGE;

  return new ApiError({
    kind,
    message,
    status,
    fieldErrors,
    retryable: isRetryableResponse(status, code, retryAfterMs),
    requestId,
    code,
    retryAfterMs,
    cause: error,
  });
}

/**
 * A user-facing message for any thrown value. `fallback` replaces only the
 * catch-all copy, never a specific message from the server.
 */
export function getErrorMessage(error: unknown, fallback?: string): string {
  if (error instanceof ApiError) return error.message;
  const normalized = toApiError(error);
  if (fallback && normalized.kind === 'unknown' && !normalized.status) {
    return fallback;
  }
  return normalized.message || fallback || FALLBACK_MESSAGE;
}

/** Field-level messages for a form, or `null` when this was not a field problem. */
export function getFieldErrors(error: unknown): FieldErrors | null {
  return toApiError(error).fieldErrors;
}

/** The failure is about connectivity, so the write can wait in the offline queue. */
export function isQueueable(error: unknown): boolean {
  const { kind } = toApiError(error);
  return kind === 'network' || kind === 'timeout';
}
