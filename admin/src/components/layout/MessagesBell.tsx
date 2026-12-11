'use client';

import { useQuery } from '@tanstack/react-query';
import { MessagesSquare } from 'lucide-react';

import { adminOversightApi } from '@/features/adminOversight/adminOversight.api';
import { qk } from '../../api/queryKeys';
import HeaderCountLink from './HeaderCountLink';

export const MESSAGES_HREF = '/dashboard/admin-messages';
const UNREAD_REFRESH_MS = 60_000;

/**
 * Unread messages from other admins, from the server; it opens the Messages inbox. The bell
 * beside it is for alerts (`NotificationsBell`), so this one shows a speech bubble.
 */
export default function MessagesBell() {
  const { data } = useQuery({
    queryKey: qk.messages.unreadCount(),
    queryFn: () => adminOversightApi.getUnreadCount(),
    refetchInterval: UNREAD_REFRESH_MS,
  });
  const unreadCount = data?.unread_count ?? 0;
  const label = unreadCount > 0 ? `Messages, ${unreadCount} unread` : 'Messages';

  return <HeaderCountLink href={MESSAGES_HREF} label={label} icon={MessagesSquare} count={unreadCount} />;
}
