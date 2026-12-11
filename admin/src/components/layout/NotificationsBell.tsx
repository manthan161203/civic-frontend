'use client';

import { Bell } from 'lucide-react';

import { useNotificationCount } from '@/features/notifications/notifications.queries';
import HeaderCountLink from './HeaderCountLink';

export const NOTIFICATIONS_HREF = '/dashboard/notifications';

/**
 * The bell: unread alerts for this admin (an issue needs a worker, SOS, escalation, a blocked
 * task, a dispute, a complaint). The count is polled once a minute; it opens the inbox.
 */
export default function NotificationsBell() {
  const { data } = useNotificationCount();
  const unreadCount = data?.unread ?? 0;
  const label = unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications';

  return <HeaderCountLink href={NOTIFICATIONS_HREF} label={label} icon={Bell} count={unreadCount} />;
}
