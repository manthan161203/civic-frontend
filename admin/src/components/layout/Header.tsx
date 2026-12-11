'use client';

import { Search } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useSyncExternalStore } from 'react';

import { canVisit } from '../../api/permissions';
import { useAuthStore } from '../../store/authStore';
import { OPEN_COMMAND_PALETTE_EVENT } from './CommandPalette';
import MessagesBell, { MESSAGES_HREF } from './MessagesBell';
import NotificationsBell, { NOTIFICATIONS_HREF } from './NotificationsBell';
import ProfileMenu from './ProfileMenu';
import ThemeSwitch from './ThemeSwitch';
import { NAV_GROUPS } from './navigation.constants';
import { findActiveHref, findGroup } from './navigation.utils';

interface PageTitle {
  title: string;
  sub: string;
}

const TITLES: Record<string, PageTitle> = {
  '/dashboard': { title: 'Dashboard', sub: 'Overview and live statistics' },
  '/dashboard/issues': { title: 'Issues', sub: 'Manage and track all reported issues' },
  '/dashboard/workers': { title: 'Workers', sub: 'Field worker accounts and performance' },
  '/dashboard/citizens': { title: 'Citizens', sub: 'Registered citizen accounts' },
  '/dashboard/admins': { title: 'Admin Management', sub: 'Admin hierarchy and role assignment' },
  '/dashboard/analytics': { title: 'Analytics', sub: 'Trends, breakdowns, and insights' },
  '/dashboard/flags': { title: 'Flags & Moderation', sub: 'Reported content review queue' },
  '/dashboard/announcements': { title: 'Announcements', sub: 'Broadcast messages to citizens' },
  '/dashboard/locations': { title: 'Locations', sub: 'District → Taluka → Ward hierarchy' },
  '/dashboard/admin-messages': { title: 'Messages', sub: 'Inter-admin communication and coordination' },
  '/dashboard/notifications': { title: 'Notifications', sub: 'Alerts about issues and people in your area' },
  '/dashboard/admin-overrides': { title: 'Override Management', sub: 'Manage cross-scope emergency access' },
  '/dashboard/info': { title: 'Help', sub: 'Roles, the issue lifecycle and every page of the console' },
  '/dashboard/map': { title: 'Live Map', sub: 'Issue heatmap and worker locations' },
  '/dashboard/profile': { title: 'My Profile', sub: 'Update your name and phone number' },

  /*
   * The eleven that used to fall through to a bare "Admin".
   *
   * Every screen names itself in-body via PageHeader, so this is not the only
   * label — but the top bar is the one that stays put while you scroll, and a
   * console where half the pages are called "Admin" in the chrome is a console
   * you cannot orient yourself in from a screenshot.
   */
  '/dashboard/blocked-tasks': { title: 'Blocked Tasks', sub: 'Work a field worker has stopped on' },
  '/dashboard/surveys': { title: 'Surveys', sub: 'Satisfaction responses from citizens' },
  '/dashboard/disputes': { title: 'Disputes', sub: 'Citizens contesting a resolution' },
  '/dashboard/complaints': { title: 'Complaints', sub: 'Reports about worker conduct' },
  '/dashboard/sla': { title: 'SLA Monitor', sub: 'Issues approaching or past their deadline' },
  '/dashboard/leaderboard': { title: 'Leaderboard', sub: 'Worker standings' },
  '/dashboard/custom-types': { title: 'Issue Types', sub: 'Custom categories awaiting approval' },
  '/dashboard/squads': { title: 'Squads', sub: 'Multi-worker assignments' },
  '/dashboard/bulk-notifications': { title: 'Bulk Notifications', sub: 'Push a message to everyone around a point' },
  '/dashboard/geofence': { title: 'Geofences', sub: 'Zones for targeted alerts' },
  '/dashboard/ai-insights': { title: 'AI Insights', sub: 'Trends, movement and anomalies' },
};

const FALLBACK_TITLE: PageTitle = { title: 'Admin', sub: '' };

/** The title for ``pathname``: the longest path it starts with, so a page beats its parent. */
export function findPageTitle(pathname: string): PageTitle {
  const key = Object.keys(TITLES)
    .filter((path) =>
      path === '/dashboard' ? pathname === path : pathname === path || pathname.startsWith(`${path}/`),
    )
    .sort((first, second) => second.length - first.length)[0];
  return (key && TITLES[key]) || FALLBACK_TITLE;
}

function subscribeToNothing(): () => void {
  return () => {};
}

function readIsApplePlatform(): boolean {
  return /Mac|iPhone|iPad/.test(window.navigator.platform || window.navigator.userAgent);
}

interface HeaderUser {
  name?: string | null;
  role?: string | null;
}

/**
 * The glass top bar: where you are, search (the command palette), the theme, unread alerts,
 * unread messages and the account menu. It sticks to the top of the scrolling page, which shows through it.
 */
export default function Header() {
  const pathname = usePathname();
  const { user } = useAuthStore() as { user: HeaderUser | null };
  // "Ctrl K" on the server and in hydration; a Mac shows its own key right after.
  const isApple = useSyncExternalStore(subscribeToNothing, readIsApplePlatform, () => false);

  const page = findPageTitle(pathname);
  // The sidebar group this page sits in, shown before its title, so the category is visible
  // here as well as in the sidebar.
  const foundGroupLabel = findGroup(findActiveHref(pathname, NAV_GROUPS), NAV_GROUPS)?.label;
  // "Issues / Issues" says nothing twice; the group is shown only when it adds something.
  const groupLabel = foundGroupLabel === page.title ? undefined : foundGroupLabel;

  return (
    <header className="sticky top-0 z-30 flex h-[68px] shrink-0 items-center gap-3 border-b border-border bg-surface/80 px-4 backdrop-blur-md md:px-7">
      <div className="min-w-0 shrink">
        <h1 className="truncate text-sm font-bold leading-tight text-ink">
          {groupLabel && (
            <span className="font-medium text-ink-subtle">
              {groupLabel}
              <span aria-hidden="true" className="px-1.5">/</span>
            </span>
          )}
          {page.title}
        </h1>
        {page.sub && <p className="hidden truncate text-caption text-ink-subtle sm:block">{page.sub}</p>}
      </div>

      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event(OPEN_COMMAND_PALETTE_EVENT))}
        className="ml-auto hidden h-10 w-full max-w-sm items-center gap-2.5 rounded-control border border-border bg-surface-alt px-3 text-sm text-ink-subtle transition-colors hover:border-border-strong/60 hover:text-ink md:flex"
      >
        <Search size={16} strokeWidth={1.75} aria-hidden="true" />
        <span className="truncate">Search pages and issues…</span>
        <kbd className="ml-auto rounded-tag border border-border bg-surface px-1.5 py-0.5 font-sans text-[11px] font-semibold text-ink-subtle">
          {isApple ? '⌘K' : 'Ctrl K'}
        </kbd>
      </button>

      <div className="ml-auto flex shrink-0 items-center gap-2 md:ml-0">
        <button
          type="button"
          aria-label="Search pages and issues"
          onClick={() => window.dispatchEvent(new Event(OPEN_COMMAND_PALETTE_EVENT))}
          className="flex size-10 items-center justify-center rounded-control border border-border bg-surface text-ink md:hidden"
        >
          <Search size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
        <div className="hidden sm:block">
          <ThemeSwitch />
        </div>
        {user && canVisit({ role: user.role ?? undefined }, NOTIFICATIONS_HREF) && <NotificationsBell />}
        {user && canVisit({ role: user.role ?? undefined }, MESSAGES_HREF) && <MessagesBell />}
        {user && <ProfileMenu name={user.name} role={user.role} />}
      </div>
    </header>
  );
}
