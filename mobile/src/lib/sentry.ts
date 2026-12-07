/**
 * Error reporting to Sentry for the mobile app.
 *
 * Civic handles phone numbers, one-time codes, Aadhaar numbers and tokens, so Sentry is told where
 * an error happened and nothing more (the user's decision, 2026-12-07): no user, cookies, headers,
 * bodies or query strings, no screenshots or view hierarchy, no failed-request capture (it sends
 * request bodies), no console output as breadcrumbs, and URL queries cut from every breadcrumb.
 *
 * Off without EXPO_PUBLIC_SENTRY_DSN. Errors reach Sentry through the logger (src/utils/logger.js),
 * so every `logger.error` call site reports without changing.
 */

import type { ComponentType } from 'react';
import * as Sentry from '@sentry/react-native';

import { APP_ENV } from '../config/env';
import { addLogSink } from '../utils/logger';

const SENTRY_DSN = process.env.EXPO_PUBLIC_SENTRY_DSN ?? '';
const TRACES_SAMPLE_RATE = 0.1;
const URL_KEYS = ['url', 'from', 'to'] as const;

type LooseRecord = Record<string, unknown>;
type LogEntry = {
  level: string;
  component: string;
  message: string;
  data: { error?: { name?: string; message?: string; stack?: string; requestId?: string } } | null;
};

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

export function scrubEvent<T extends Sentry.Event>(event: T): T {
  const request = event.request;
  if (request) {
    delete request.data;
    delete request.cookies;
    delete request.query_string;
    delete request.headers;
    if (request.url) request.url = withoutQuery(request.url);
  }
  delete event.user;
  // Without this, Sentry works out the sender's city from their IP address before discarding it.
  if (event.sdk) event.sdk.settings = { ...event.sdk.settings, infer_ip: 'never' };
  for (const crumb of event.breadcrumbs ?? []) stripUrls(crumb.data as LooseRecord | undefined);
  for (const span of event.spans ?? []) stripUrls(span.data as LooseRecord | undefined);
  return event;
}

function forwardLogsToSentry(): void {
  addLogSink((entry: object) => {
    const record = entry as LogEntry;
    if (record.level === 'ERROR') {
      const logged = record.data?.error;
      const error = new Error(logged?.message ?? record.message);
      if (logged?.name) error.name = logged.name;
      if (logged?.stack) error.stack = logged.stack;
      // Only the component and request id: the rest of `data` can hold people's details.
      Sentry.captureException(error, {
        tags: { component: record.component, request_id: logged?.requestId },
      });
    } else if (record.level === 'WARN' || record.level === 'INFO') {
      Sentry.addBreadcrumb({
        category: record.component,
        message: record.message,
        level: record.level === 'WARN' ? 'warning' : 'info',
      });
    }
  });
}

/** Start Sentry once, at app start. Does nothing without a DSN. */
export function initSentry(): void {
  if (!SENTRY_DSN) return;
  Sentry.init({
    dsn: SENTRY_DSN,
    environment: APP_ENV,
    tracesSampleRate: TRACES_SAMPLE_RATE,
    sendDefaultPii: false,
    enableCaptureFailedRequests: false,
    attachScreenshot: false,
    attachViewHierarchy: false,
    beforeBreadcrumb: scrubBreadcrumb,
    beforeSend: scrubEvent,
    beforeSendTransaction: scrubEvent,
  });
  forwardLogsToSentry();
}

/** The root component, wrapped by Sentry when it is on (touch breadcrumbs, crash boundary). */
export function wrapRootComponent<C extends ComponentType<Record<string, unknown>>>(component: C): C {
  return SENTRY_DSN ? (Sentry.wrap(component) as unknown as C) : component;
}
