/**
 * The admin sidebar's groups: every page is linked once, and each admin tier sees exactly the
 * pages `canVisit` lets it open, so no link leads to a redirect.
 */

import fs from 'node:fs';
import path from 'node:path';

import { canVisit } from '@/api/permissions';
import { NAV_DESCRIPTIONS, NAV_GROUPS } from '@/components/layout/navigation.constants';
import {
  buildVisibleNavGroups,
  findActiveHref,
  findGroup,
} from '@/components/layout/navigation.utils';

const DASHBOARD_DIRECTORY = path.join(__dirname, '../../app/dashboard');
const PAGE_FILES = ['page.js', 'page.jsx', 'page.tsx'];
// Reached from the account menu at the foot of the sidebar, not from a group.
const PAGES_OUTSIDE_GROUPS = ['/dashboard/profile'];
const ADMIN_ROLES = ['admin', 'district_admin', 'taluka_admin', 'ward_admin'];

const ALL_HREFS = NAV_GROUPS.flatMap((group) => group.items.map((item) => item.href));

function visibleHrefs(role) {
  return buildVisibleNavGroups({ role }).flatMap((group) => group.items.map((item) => item.href));
}

function dashboardPages() {
  return fs
    .readdirSync(DASHBOARD_DIRECTORY, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .filter((entry) =>
      PAGE_FILES.some((file) => fs.existsSync(path.join(DASHBOARD_DIRECTORY, entry.name, file))),
    )
    .map((entry) => `/dashboard/${entry.name}`);
}

describe('navigation groups', () => {
  it('link every dashboard page exactly once', () => {
    const grouped = dashboardPages().filter((href) => !PAGES_OUTSIDE_GROUPS.includes(href));

    expect([...ALL_HREFS].sort()).toEqual(['/dashboard', ...grouped].sort());
    expect(new Set(ALL_HREFS).size).toBe(ALL_HREFS.length);
  });

  it.each(ADMIN_ROLES)('show a %s only the pages they may open', (role) => {
    const shown = visibleHrefs(role);

    for (const href of ALL_HREFS) {
      expect([href, shown.includes(href)]).toEqual([href, canVisit({ role }, href)]);
    }
  });

  it('give each admin tier its own panel', () => {
    const wardPanel = visibleHrefs('ward_admin');
    expect(wardPanel).toEqual(
      expect.arrayContaining(['/dashboard/sla', '/dashboard/analytics', '/dashboard/blocked-tasks']),
    );
    expect(wardPanel).not.toContain('/dashboard/admins');
    expect(wardPanel).not.toContain('/dashboard/locations');
    expect(buildVisibleNavGroups({ role: 'ward_admin' }).map((group) => group.id)).not.toContain(
      'settings',
    );

    expect(visibleHrefs('taluka_admin')).toContain('/dashboard/admins');
    expect(visibleHrefs('district_admin')).toContain('/dashboard/locations');
    expect(visibleHrefs('district_admin')).not.toContain('/dashboard/admin-overrides');
    expect(visibleHrefs('admin')).toEqual(ALL_HREFS);
  });

  it('describe every page for the Help page, and nothing that is not a page', () => {
    for (const href of ALL_HREFS) {
      expect([href, typeof NAV_DESCRIPTIONS[href]]).toEqual([href, 'string']);
    }
    expect(Object.keys(NAV_DESCRIPTIONS).sort()).toEqual([...ALL_HREFS].sort());
  });

  it('show nothing to someone who is not an admin', () => {
    expect(buildVisibleNavGroups({ role: 'citizen' })).toEqual([]);
    expect(buildVisibleNavGroups(null)).toEqual([]);
  });
});

describe('the active link', () => {
  const groups = buildVisibleNavGroups({ role: 'admin' });

  it('is the longest link the path starts with', () => {
    expect(findActiveHref('/dashboard/issues', groups)).toBe('/dashboard/issues');
    expect(findActiveHref('/dashboard/issues/abc-123', groups)).toBe('/dashboard/issues');
    expect(findGroup('/dashboard/issues', groups)?.id).toBe('issues');
  });

  it('is the dashboard home only on the home page itself', () => {
    expect(findActiveHref('/dashboard', groups)).toBe('/dashboard');
    expect(findActiveHref('/dashboard/profile', groups)).toBeUndefined();
  });

  it('does not match a page whose name merely starts the same way', () => {
    expect(findActiveHref('/dashboard/admins-archive', groups)).toBeUndefined();
  });
});
