/**
 * The admin console's navigation: seven groups, each with its pages.
 *
 * Which links a person sees comes from `canVisit` in `src/api/permissions.js`, the same check
 * that redirects a URL typed by hand, so a link is never shown for a page that would bounce.
 * A group with no visible page is left out, so each admin tier gets its own panel.
 *
 * The Help page (`app/dashboard/info`) builds its page cards from NAV_GROUPS, so a page added
 * here needs a line in NAV_DESCRIPTIONS too; a test fails until it has one.
 */

import type { IconName } from '../ui/Icon';

/** Sidebar icons are names from the shared Icon registry (lucide-react). */
export type NavIconName = IconName;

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
      { href: '/dashboard/info', label: 'Help', icon: 'help' },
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
      { href: '/dashboard/notifications', label: 'Notifications', icon: 'bell' },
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

/** What each page is for, in one plain sentence, for the Help page's cards. */
export const NAV_DESCRIPTIONS: Readonly<Record<string, string>> = {
  [DASHBOARD_HOME]: 'Today at a glance: open and resolved issues, deadlines at risk and the latest activity.',
  '/dashboard/map': 'Every issue and worker on the map, with the heatmap, the time machine and active SOS alerts.',
  '/dashboard/info': 'This page: who does what, how an issue moves, and where to find each tool.',
  '/dashboard/issues': 'Search, filter and act on every issue in your area: assign, change status, export.',
  '/dashboard/sla': 'Issues close to or past their deadline, so you can step in before they slip.',
  '/dashboard/blocked-tasks': 'Work a field worker has stopped on, with the reason, so you can unblock it.',
  '/dashboard/squads': 'Send several workers to one large issue and track the squad together.',
  '/dashboard/flags': 'Reports and comments people have flagged for review.',
  '/dashboard/disputes': 'Citizens who say an issue marked resolved is not fixed.',
  '/dashboard/complaints': 'Complaints about how a worker handled an issue.',
  '/dashboard/custom-types': 'Custom issue categories waiting for approval before people can use them.',
  '/dashboard/workers': 'Field worker accounts: invite, edit, see performance and where they are.',
  '/dashboard/citizens': 'People who report issues in your area, and their accounts.',
  '/dashboard/admins': 'Admins below you in the hierarchy: create them and set their area.',
  '/dashboard/notifications': 'Your alerts: issues that need a worker, SOS calls, escalations, blocked work, disputes and complaints.',
  '/dashboard/announcements': 'Post a notice to everyone in a ward, taluka or district.',
  '/dashboard/bulk-notifications': 'Send one push notification to everyone within a distance of a point on the map.',
  '/dashboard/admin-messages': 'Messages between admins, for handing over and coordinating work.',
  '/dashboard/analytics': 'Trends and breakdowns: what is reported, where, and how fast it is fixed.',
  '/dashboard/ai-insights': 'A written summary of trends, hotspots and anomalies in your area.',
  '/dashboard/surveys': 'What citizens said about the speed and quality of a fix.',
  '/dashboard/leaderboard': 'How workers rank against each other.',
  '/dashboard/locations': 'The district, taluka and ward list that every other page uses.',
  '/dashboard/geofence': 'Draw zones on the map and send alerts to the people inside them.',
  '/dashboard/admin-overrides': 'Give an admin temporary access to places outside their own area.',
};

/** Remembers which groups the person collapsed, per browser. */
export const COLLAPSED_GROUPS_STORAGE_KEY = 'civic.sidebar.collapsedGroups';

/** Remembers whether the whole sidebar is folded to icons, per browser. */
export const SIDEBAR_FOLDED_STORAGE_KEY = 'civic.sidebar.isFolded';

/** The product name shown in the sidebar and on the sign-in page. */
export const BRAND_NAME = 'Civic Seva';
