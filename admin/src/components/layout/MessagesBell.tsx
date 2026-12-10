'use client';

import { useQuery } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import Link from 'next/link';

import { adminOversightApi } from '@/features/adminOversight/adminOversight.api';
import { qk } from '../../api/queryKeys';
import Tooltip from '../ui/Tooltip';

export const MESSAGES_HREF = '/dashboard/admin-messages';
const UNREAD_REFRESH_MS = 60_000;

/** The bell in the top bar: unread admin messages, from the server; it opens the inbox. */
export default function MessagesBell() {
  const { data } = useQuery({
    queryKey: qk.messages.unreadCount(),
    queryFn: () => adminOversightApi.getUnreadCount(),
    refetchInterval: UNREAD_REFRESH_MS,
  });
  const unreadCount = data?.unread_count ?? 0;
  const label = unreadCount > 0 ? `Messages, ${unreadCount} unread` : 'Messages';

  return (
    <Tooltip label={label} side="bottom">
      <Link
        href={MESSAGES_HREF}
        aria-label={label}
        className="relative flex size-10 shrink-0 items-center justify-center rounded-control border border-border bg-surface text-ink transition-colors hover:border-border-strong/60 hover:bg-surface-alt"
      >
        <Bell size={18} strokeWidth={1.75} aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="tabular absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-on-solid ring-2 ring-surface"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </Link>
    </Tooltip>
  );
}
