/**
 * src/lib/sentry.ts: Sentry learns where an error happened, never what an admin or citizen typed.
 */

jest.mock('@sentry/nextjs', () => ({
  init: jest.fn(),
  captureException: jest.fn(),
  addBreadcrumb: jest.fn(),
}));

import { scrubBreadcrumb, scrubEvent } from '@/lib/sentry';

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
    });

    expect(event.request).toEqual({
      url: 'http://localhost:3000/dashboard/citizens',
      headers: { 'User-Agent': 'Chrome' },
    });
    expect(event.user).toBeUndefined();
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
