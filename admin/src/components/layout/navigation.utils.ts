import { canVisit } from '../../api/permissions';
import { DASHBOARD_HOME, NAV_GROUPS, type NavGroup } from './navigation.constants';

interface NavUser {
  role?: string;
}

/** The groups and pages ``user`` may open, in order; groups with no such page are left out. */
export function buildVisibleNavGroups(user: NavUser | null | undefined): NavGroup[] {
  return NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => canVisit(user, item.href)),
  })).filter((group) => group.items.length > 0);
}

/**
 * The link that owns ``pathname``: the longest href it starts with. The dashboard home matches
 * only itself, or every page would light it up.
 */
export function findActiveHref(pathname: string, groups: readonly NavGroup[]): string | undefined {
  const hrefs = groups.flatMap((group) => group.items.map((item) => item.href));
  return hrefs
    .filter((href) =>
      href === DASHBOARD_HOME
        ? pathname === href
        : pathname === href || pathname.startsWith(`${href}/`),
    )
    .sort((first, second) => second.length - first.length)[0];
}

/** The group holding ``href``, if any. */
export function findGroup(href: string | undefined, groups: readonly NavGroup[]): NavGroup | undefined {
  return groups.find((group) => group.items.some((item) => item.href === href));
}
