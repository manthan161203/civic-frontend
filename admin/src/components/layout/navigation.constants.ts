/**
 * The admin console's navigation: seven groups, each with its pages.
 *
 * Which links a person sees comes from `canVisit` in `src/api/permissions.js`, the same check
 * that redirects a URL typed by hand, so a link is never shown for a page that would bounce.
 * A group with no visible page is left out, so each admin tier gets its own panel.
 */

export type NavIconName =
  | 'dashboard'
  | 'map'
  | 'issues'
  | 'sla'
  | 'blocked'
  | 'squads'
  | 'flags'
  | 'disputes'
  | 'complaints'
  | 'types'
  | 'workers'
  | 'citizens'
  | 'admins'
  | 'announcements'
  | 'broadcast'
  | 'messages'
  | 'analytics'
  | 'insights'
  | 'surveys'
  | 'leaderboard'
  | 'locations'
  | 'geofences'
  | 'overrides'
  | 'info';

export interface NavItem {
  readonly href: string;
  readonly label: string;
  readonly icon: NavIconName;
}

export interface NavGroup {
  readonly id: string;
  readonly label: string;
  readonly items: readonly NavItem[];
}

export const DASHBOARD_HOME = '/dashboard';

export const NAV_GROUPS: readonly NavGroup[] = [
  {
    id: 'overview',
    label: 'Overview',
    items: [
      { href: DASHBOARD_HOME, label: 'Dashboard', icon: 'dashboard' },
      { href: '/dashboard/map', label: 'Live map', icon: 'map' },
      { href: '/dashboard/info', label: 'Admin guide', icon: 'info' },
    ],
  },
  {
    id: 'issues',
    label: 'Issues',
    items: [
      { href: '/dashboard/issues', label: 'All issues', icon: 'issues' },
      { href: '/dashboard/sla', label: 'SLA monitor', icon: 'sla' },
      { href: '/dashboard/blocked-tasks', label: 'Blocked tasks', icon: 'blocked' },
      { href: '/dashboard/squads', label: 'Squads', icon: 'squads' },
    ],
  },
  {
    id: 'moderation',
    label: 'Moderation',
    items: [
      { href: '/dashboard/flags', label: 'Flags', icon: 'flags' },
      { href: '/dashboard/disputes', label: 'Disputes', icon: 'disputes' },
      { href: '/dashboard/complaints', label: 'Worker complaints', icon: 'complaints' },
      { href: '/dashboard/custom-types', label: 'Issue types', icon: 'types' },
    ],
  },
  {
    id: 'people',
    label: 'People',
    items: [
      { href: '/dashboard/workers', label: 'Workers', icon: 'workers' },
      { href: '/dashboard/citizens', label: 'Citizens', icon: 'citizens' },
      { href: '/dashboard/admins', label: 'Admins', icon: 'admins' },
    ],
  },
  {
    id: 'communication',
    label: 'Communication',
    items: [
      { href: '/dashboard/announcements', label: 'Announcements', icon: 'announcements' },
      { href: '/dashboard/bulk-notifications', label: 'Bulk notifications', icon: 'broadcast' },
      { href: '/dashboard/admin-messages', label: 'Messages', icon: 'messages' },
    ],
  },
  {
    id: 'insights',
    label: 'Insights',
    items: [
      { href: '/dashboard/analytics', label: 'Analytics', icon: 'analytics' },
      { href: '/dashboard/ai-insights', label: 'AI insights', icon: 'insights' },
      { href: '/dashboard/surveys', label: 'Surveys', icon: 'surveys' },
      { href: '/dashboard/leaderboard', label: 'Leaderboard', icon: 'leaderboard' },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    items: [
      { href: '/dashboard/locations', label: 'Locations', icon: 'locations' },
      { href: '/dashboard/geofence', label: 'Geofences', icon: 'geofences' },
      { href: '/dashboard/admin-overrides', label: 'Overrides', icon: 'overrides' },
    ],
  },
];

/** Remembers which groups the person collapsed, per browser. */
export const COLLAPSED_GROUPS_STORAGE_KEY = 'civic.sidebar.collapsedGroups';
