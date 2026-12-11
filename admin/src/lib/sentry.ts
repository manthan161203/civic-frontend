/**
 * Error reporting to Sentry for the admin console, in the browser and in Next's server.
 *
 * Civic handles phone numbers, one-time codes, Aadhaar numbers and tokens, and the console shows
 * citizens' details, so Sentry is told where an error happened and nothing more (the user's
 * decision, 2026-12-07): no request bodies, cookies, query strings or user, only plain headers,
 * no console output as breadcrumbs, and URL queries cut from every breadcrumb and span. No session
 * replay. Reports go through the console's own /monitoring route (next.config.mjs), because
 * content blockers drop requests to sentry.io.
 *
 * Off without NEXT_PUBLIC_SENTRY_DSN. Errors reach Sentry through the logger (src/lib/logger.js),
 * so every `logger.error` call site reports without changing.
 */

import * as Sentry from '@sentry/nextjs';

import { consoleSink, setSink } from './logger';

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN || '';
const TRACES_SAMPLE_RATE = 0.1;
const KEPT_REQUEST_HEADERS = new Set(['user-agent', 'content-type', 'x-request-id']);
const URL_KEYS = ['url', 'from', 'to'] as const;

type LooseRecord = Record<string, unknown>;
type SentryOptions = NonNullable<Parameters<typeof Sentry.init>[0]>;
type StreamedSpan = Parameters<NonNullable<SentryOptions['beforeSendSpan']>>[0];

function withoutQuery(url: string): string {
  return url.replace(/[?#].*$/, '');
}

function stripUrls(data: LooseRecord | undefined): void {
  if (!data) return;
  for (const key of URL_KEYS) {
    if (typeof data[key] === 'string') data[key] = withoutQuery(data[key] as string);
  }
  delete data['http.query'];
  delete data['http.fragment'];
}

export function scrubBreadcrumb(crumb: Sentry.Breadcrumb): Sentry.Breadcrumb | null {
  // Console output can carry whatever was logged, including people's details.
  if (crumb.category === 'console') return null;
  stripUrls(crumb.data as LooseRecord | undefined);
  return crumb;
}

function withoutQueryValue(value: unknown): unknown {
  if (typeof value === 'string') return withoutQuery(value);
  const wrapped = value as { value?: unknown } | null;
  if (wrapped && typeof wrapped === 'object' && typeof wrapped.value === 'string') {
    return { ...wrapped, value: withoutQuery(wrapped.value) };
  }
  return value;
}

/**
 * Sentry 11 streams spans and skips `beforeSendTransaction` for them, so a span is cleaned here:
 * its name and any URL attribute lose the query string, and query attributes are dropped.
 */
export function scrubSpan(span: StreamedSpan): StreamedSpan {
  span.name = withoutQuery(span.name);
  const attributes = (span.attributes ?? {}) as LooseRecord;
  for (const key of Object.keys(attributes)) {
    if (/(^|\.)(query|fragment)$/.test(key)) delete attributes[key];
    else if (/url|target/i.test(key)) attributes[key] = withoutQueryValue(attributes[key]);
  }
  return span;
}

export function scrubEvent<T extends Sentry.Event>(event: T): T {
  const request = event.request;
  if (request) {
    delete request.data;
    delete request.cookies;
    delete request.query_string;
    if (request.url) request.url = withoutQuery(request.url);
    request.headers = Object.fromEntries(
      Object.entries(request.headers ?? {}).filter(([name]) => KEPT_REQUEST_HEADERS.has(name.toLowerCase())),
    );
  }
  delete event.user;
  // Without this, Sentry works out the sender's city from their IP address before discarding it.
  if (event.sdk) event.sdk.settings = { ...event.sdk.settings, infer_ip: 'never' };
  for (const crumb of event.breadcrumbs ?? []) stripUrls(crumb.data as LooseRecord | undefined);
  for (const span of event.spans ?? []) stripUrls(span.data as LooseRecord | undefined);
  return event;
}

/** Start Sentry in whichever runtime calls it (browser, Node or edge). */
export function initSentry(): void {
  if (!SENTRY_DSN) return;
  Sentry.init({
    dsn: SENTRY_DSN,
    environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT || process.env.NODE_ENV,
    tracesSampleRate: TRACES_SAMPLE_RATE,
    // Sentry 11 collects all of these by default; every category is switched off.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: { allow: [...KEPT_REQUEST_HEADERS] },
      httpBodies: [],
      urlQueryParams: false,
      graphQL: { document: false, variables: false },
      genAI: { inputs: false, outputs: false },
    },
    beforeBreadcrumb: scrubBreadcrumb,
    beforeSend: scrubEvent,
    beforeSendTransaction: scrubEvent,
    beforeSendSpan: scrubSpan,
  });
}

/** The logger's record, as the sink receives it. */
type LogRecord = Parameters<Parameters<typeof setSink>[0]>[0];

/**
 * Errors that are a normal part of using the console, not faults: an ended session ("Your
 * session has expired", from the SOS poll or any request after the refresh token lapsed). The
 * console already handles it by going to the sign-in page, so it becomes a breadcrumb instead
 * of a Sentry issue.
 */
const EXPECTED_ERROR_KINDS = new Set(['unauthenticated']);

export function isExpectedError(record: LogRecord): boolean {
  const kind = record.error?.kind;
  return kind !== undefined && EXPECTED_ERROR_KINDS.has(kind);
}

/** One log record to Sentry: errors as issues, the rest (and expected errors) as breadcrumbs. */
export function sendLogToSentry(record: LogRecord): void {
  if (record.level === 'error' && !isExpectedError(record)) {
    const error = new Error(record.error?.message ?? record.message);
    if (record.error) {
      error.name = record.error.name;
      if (record.error.stack) error.stack = record.error.stack;
    }
    // Only the context and request id: `meta` can hold the details of whoever was on screen.
    Sentry.captureException(error, {
      tags: { context: record.context, request_id: record.requestId },
    });
  } else if (record.level !== 'debug') {
    Sentry.addBreadcrumb({
      category: record.context,
      message: record.message,
      level: record.level === 'info' ? 'info' : 'warning',
    });
  }
}

/** Send `logger.error` records to Sentry and keep the rest as breadcrumbs; console as before. */
export function forwardLogsToSentry(): void {
  if (!SENTRY_DSN) return;
  setSink((record) => {
    consoleSink(record);
    sendLogToSentry(record);
  });
}
