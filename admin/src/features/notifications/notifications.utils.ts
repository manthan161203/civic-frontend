/**
 * How an alert reads and where it leads in the console.
 */

import type { NotificationResponse } from '@civic/api-types';

export type NotificationFilter = 'unread' | 'all';

export const NOTIFICATION_FILTERS: readonly { value: NotificationFilter; label: string }[] = [
  { value: 'unread', label: 'Unread' },
  { value: 'all', label: 'All' },
];

const TYPE_LABELS: Readonly<Record<string, string>> = {
  assignment: 'Assignment',
  resolution: 'Resolved',
  status_update: 'Status',
  system: 'Alert',
};

/** The short label for an alert's type; an unknown type reads as a plain alert. */
export function getNotificationTypeLabel(type: string | null | undefined): string {
  return TYPE_LABELS[type ?? ''] ?? 'Alert';
}

/** The issue an alert is about, opened in the issues list; null when it names no issue. */
export function buildNotificationHref(notification: Pick<NotificationResponse, 'issue_id'>): string | null {
  return notification.issue_id ? `/dashboard/issues?issue_id=${encodeURIComponent(notification.issue_id)}` : null;
}

/** The list request for a filter and page: only unread ones unless "All" is chosen. */
export function buildNotificationListParams(filter: NotificationFilter, paging: { page: number; size: number }) {
  return filter === 'unread' ? { ...paging, unread_only: true } : { ...paging };
}

/** A header badge never grows past three characters. */
export function formatBadgeCount(count: number): string {
  return count > 99 ? '99+' : String(count);
}
