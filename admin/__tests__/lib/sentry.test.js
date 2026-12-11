/**
 * src/lib/sentry.ts: Sentry learns where an error happened, never what an admin or citizen typed.
 */

jest.mock('@sentry/nextjs', () => ({
  init: jest.fn(),
  captureException: jest.fn(),
  addBreadcrumb: jest.fn(),
}));

import { scrubBreadcrumb, scrubEvent, scrubSpan } from '@/lib/sentry';

describe('scrubEvent', () => {
  it('drops the request body, cookies, query string, user and all but plain headers', () => {
    const event = scrubEvent({
      request: {
        url: 'http://localhost:3000/dashboard/citizens?search=9876543210',
        query_string: 'search=9876543210',
        data: { phone: '+919876543210' },
        cookies: { session: 'abc' },
        headers: { Authorization: 'Bearer secret', 'User-Agent': 'Chrome' },
      },
      user: { id: 'u1', ip_address: '1.2.3.4' },
      sdk: { name: 'sentry.javascript.nextjs', version: '11.23.0' },
    });

    expect(event.request).toEqual({
      url: 'http://localhost:3000/dashboard/citizens',
      headers: { 'User-Agent': 'Chrome' },
    });
    expect(event.user).toBeUndefined();
    expect(event.sdk.settings).toEqual({ infer_ip: 'never' });
  });

  it('cuts query strings from breadcrumbs and spans', () => {
    const event = scrubEvent({
      breadcrumbs: [{ category: 'fetch', data: { url: '/api/v1/admin/users?phone=98765' } }],
      spans: [{ data: { url: 'http://api/x?otp=123456', 'http.query': 'otp=123456' } }],
    });

    expect(event.breadcrumbs[0].data.url).toBe('/api/v1/admin/users');
    expect(event.spans[0].data).toEqual({ url: 'http://api/x' });
  });
});

describe('scrubBreadcrumb', () => {
  it('drops console breadcrumbs, which can carry anything that was logged', () => {
    expect(scrubBreadcrumb({ category: 'console', message: 'phone +919876543210' })).toBeNull();
  });

  it('cuts the query from navigation breadcrumbs', () => {
    const crumb = scrubBreadcrumb({
      category: 'navigation',
      data: { from: '/dashboard?q=1', to: '/dashboard/citizens?search=98765' },
    });

    expect(crumb.data).toEqual({ from: '/dashboard', to: '/dashboard/citizens' });
  });
});

describe('scrubSpan', () => {
  it('cuts the query from a streamed span name and URL attributes and drops query attributes', () => {
    const span = scrubSpan({
      name: 'GET /api/v1/admin/citizens?search=9876543210',
      attributes: {
        'url.full': 'http://api/api/v1/admin/citizens?search=9876543210',
        'http.url': { value: 'http://api/x?otp=123456', type: 'string' },
        'url.query': 'search=9876543210',
        'http.request.method': 'GET',
      },
    });

    expect(span.name).toBe('GET /api/v1/admin/citizens');
    expect(span.attributes).toEqual({
      'url.full': 'http://api/api/v1/admin/citizens',
      'http.url': { value: 'http://api/x', type: 'string' },
      'http.request.method': 'GET',
    });
  });
});

describe('sendLogToSentry', () => {
  const Sentry = jest.requireMock('@sentry/nextjs');
  const { sendLogToSentry } = jest.requireActual('@/lib/sentry');

  function errorRecord(error) {
    return { level: 'error', ts: '2026-12-11T00:00:00Z', context: 'SOSBanner', message: 'Active SOS poll failed', error };
  }

  beforeEach(() => {
    Sentry.captureException.mockClear();
    Sentry.addBreadcrumb.mockClear();
  });

  it('reports an error as a Sentry issue', () => {
    sendLogToSentry(errorRecord({ name: 'ApiError', message: 'Server error', kind: 'server', status: 500 }));

    expect(Sentry.captureException).toHaveBeenCalledTimes(1);
    expect(Sentry.captureException.mock.calls[0][1]).toEqual({
      tags: { context: 'SOSBanner', request_id: undefined },
    });
  });

  it('keeps an ended session ("Your session has expired") out of Sentry issues', () => {
    sendLogToSentry(
      errorRecord({ name: 'ApiError', message: 'Your session has expired', kind: 'unauthenticated', status: 401 }),
    );

    expect(Sentry.captureException).not.toHaveBeenCalled();
    expect(Sentry.addBreadcrumb).toHaveBeenCalledWith({
      category: 'SOSBanner',
      message: 'Active SOS poll failed',
      level: 'warning',
    });
  });

  it('keeps info and warnings as breadcrumbs and drops debug', () => {
    sendLogToSentry({ level: 'info', ts: '', context: 'Auth', message: 'Signed in' });
    sendLogToSentry({ level: 'warn', ts: '', context: 'Auth', message: 'Slow' });
    sendLogToSentry({ level: 'debug', ts: '', context: 'Auth', message: 'Detail' });

    expect(Sentry.addBreadcrumb.mock.calls.map(([crumb]) => crumb.level)).toEqual(['info', 'warning']);
    expect(Sentry.captureException).not.toHaveBeenCalled();
  });
});
