/**
 * The admin's alerts through TanStack Query: the unread count the header polls, the inbox
 * list, and the read and delete actions, which refresh both.
 */

'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { qk } from '@/api/queryKeys';
import { notificationsApi, type NotificationListParams } from './notifications.api';

/**
 * Once a minute, and only while the tab is visible (TanStack's default), so the badge costs
 * one request a minute out of the console's 60-a-minute budget.
 */
export const NOTIFICATION_COUNT_REFRESH_MS = 60_000;

export function useNotificationCount({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: qk.notifications.count(),
    queryFn: ({ signal }) => notificationsApi.getCount({ signal }),
    refetchInterval: NOTIFICATION_COUNT_REFRESH_MS,
    enabled,
  });
}

export function useNotificationList(params: NotificationListParams) {
  return useQuery({
    queryKey: qk.notifications.list(params),
    queryFn: ({ signal }) => notificationsApi.list(params, { signal }),
  });
}

/** Mark one read, mark all read, delete one; each refreshes the list and the count. */
export function useNotificationActions() {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: qk.notifications.all });

  const markRead = useMutation({
    mutationFn: (notificationId: string) => notificationsApi.markRead(notificationId),
    onSettled: refresh,
  });
  const markAllRead = useMutation({
    mutationFn: () => notificationsApi.markAllRead(),
    onSettled: refresh,
  });
  const remove = useMutation({
    mutationFn: (notificationId: string) => notificationsApi.delete(notificationId),
    onSettled: refresh,
  });

  return { markRead, markAllRead, remove };
}
