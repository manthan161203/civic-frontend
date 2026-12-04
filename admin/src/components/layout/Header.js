'use client';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '../../store/authStore';
import { formatDate } from '../../lib/dateUtils';
import { NAV_GROUPS } from './navigation.constants';
import { findActiveHref, findGroup } from './navigation.utils';
import { OPEN_COMMAND_PALETTE_EVENT } from './CommandPalette';

const TITLES = {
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
  '/dashboard/admin-overrides': { title: 'Override Management', sub: 'Manage cross-scope emergency access' },
  '/dashboard/info': { title: 'Admin Guide', sub: 'Roles, workflows and every section of the panel' },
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
  '/dashboard/leaderboard': { title: 'Leaderboard', sub: 'Citizen and worker standings' },
  '/dashboard/custom-types': { title: 'Issue Types', sub: 'Custom categories awaiting approval' },
  '/dashboard/squads': { title: 'Squads', sub: 'Multi-worker assignments' },
  '/dashboard/bulk-notifications': { title: 'Bulk Notifications', sub: 'Broadcast to a ward or radius' },
  '/dashboard/geofence': { title: 'Geofences', sub: 'Zones for targeted alerts' },
  '/dashboard/ai-insights': { title: 'AI Insights', sub: 'Trends, movement and anomalies' },
};

const FALLBACK_TITLE = { title: 'Admin', sub: '' };

/** The title for ``pathname``: the longest path it starts with, so a page beats its parent. */
export function findPageTitle(pathname) {
  const key = Object.keys(TITLES)
    .filter((path) =>
      path === '/dashboard' ? pathname === path : pathname === path || pathname.startsWith(`${path}/`),
    )
    .sort((first, second) => second.length - first.length)[0];
  return key ? TITLES[key] : FALLBACK_TITLE;
}

export default function Header() {
  const pathname = usePathname();
  const { user } = useAuthStore();

  const page = findPageTitle(pathname);
  // The sidebar group this page sits in, shown before its title, so the category is visible
  // here as well as in the sidebar.
  const foundGroupLabel = findGroup(findActiveHref(pathname, NAV_GROUPS), NAV_GROUPS)?.label;
  // "Issues / Issues" says nothing twice; the group is shown only when it adds something.
  const groupLabel = foundGroupLabel === page.title ? undefined : foundGroupLabel;

  return (
    <header className="h-14 bg-surface border-b border-divider flex items-center px-6 gap-4 flex-shrink-0 shadow-sm">
      <div className="flex-1 min-w-0">
        <h1 className="text-sm font-bold text-ink leading-tight">
          {groupLabel && (
            <span className="font-medium text-ink-subtle">
              {groupLabel}
              <span aria-hidden="true" className="px-1.5">/</span>
            </span>
          )}
          {page.title}
        </h1>
        {page.sub && <p className="text-xs text-ink-subtle leading-tight hidden sm:block">{page.sub}</p>}
      </div>

      <div className="flex items-center gap-3 flex-shrink-0">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event(OPEN_COMMAND_PALETTE_EVENT))}
          className="hidden sm:flex items-center gap-2 rounded-control border border-border px-3 py-1.5 text-xs text-ink-muted hover:border-border-strong hover:text-ink transition-colors"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true" className="size-3.5">
            <circle cx="11" cy="11" r="7" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          Search
          <kbd className="rounded-tag border border-border px-1 font-sans text-[11px] text-ink-subtle">Ctrl K</kbd>
        </button>
        <span className="text-xs text-ink-subtle hidden md:block">
          {formatDate(new Date().toISOString(), 'en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}
        </span>
        {user && (
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center flex-shrink-0">
              <span className="text-on-primary text-xs font-bold">{user.name?.charAt(0)?.toUpperCase() || 'A'}</span>
            </div>
            <span className="text-xs font-medium text-ink-muted hidden lg:block truncate max-w-28">{user.name}</span>
          </div>
        )}
      </div>
    </header>
  );
}
