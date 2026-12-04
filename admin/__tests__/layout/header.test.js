/**
 * The header's page title: the longest path prefix wins. The first-match lookup put
 * "Dashboard" on every page, because "/dashboard" is a prefix of them all.
 */

import { findPageTitle } from '@/components/layout/Header';

describe('findPageTitle', () => {
  it('names the page, not the dashboard home it sits under', () => {
    expect(findPageTitle('/dashboard/sla').title).toBe('SLA Monitor');
    expect(findPageTitle('/dashboard/issues/abc-123').title).toBe('Issues');
  });

  it('names the dashboard home only on the home page', () => {
    expect(findPageTitle('/dashboard').title).toBe('Dashboard');
  });

  it('falls back to a generic title for an unknown page', () => {
    expect(findPageTitle('/dashboard/unknown-page').title).toBe('Admin');
  });
});
