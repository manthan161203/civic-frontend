'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { BellOff, CheckCheck } from 'lucide-react';
import { getErrorMessage } from '@civic/api-client';
import { formatDateTime } from '@civic/domain';

import {
  useNotificationActions,
  useNotificationCount,
  useNotificationList,
} from '@/features/notifications/notifications.queries';
import {
  NOTIFICATION_FILTERS,
  buildNotificationHref,
  buildNotificationListParams,
  getNotificationTypeLabel,
} from '@/features/notifications/notifications.utils';
import { usePagedList } from '@/hooks/usePagedList';
import { elapsed } from '@/lib/relativeTime';
import { useUiStore } from '@/store/uiStore';

import AsyncBoundary from '@/components/ui/AsyncBoundary';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import EmptyState from '@/components/ui/EmptyState';
import IconButton from '@/components/ui/IconButton';
import PageHeader from '@/components/ui/PageHeader';
import Pagination from '@/components/ui/Pagination';
import SegmentedControl from '@/components/ui/SegmentedControl';
import { SkeletonText } from '@/components/ui/Skeleton';

/**
 * The admin's own alerts: an issue that needs a worker, an SOS, a reopened, escalated or blocked
 * issue, a dispute, a complaint, an AI quality failure. The server has always written them for
 * admins, but the console never read them and admins cannot use the mobile app, so every one
 * went unseen (B26). An alert about an issue opens that issue.
 */
export default function NotificationsPage() {
  const addToast = useUiStore((state) => state.addToast);
  const [filter, setFilter] = useState('unread');
  const paged = usePagedList({ resetOn: [filter] });
  const listParams = useMemo(() => buildNotificationListParams(filter, paged.params), [filter, paged.params]);

  const listQuery = useNotificationList(listParams);
  const countQuery = useNotificationCount();
  const { markRead, markAllRead, remove } = useNotificationActions();

  const notifications = listQuery.data?.items ?? [];
  const total = listQuery.data?.total ?? 0;
  const unreadCount = countQuery.data?.unread ?? 0;

  const reportError = (fallback) => (error) => addToast(getErrorMessage(error, fallback), 'error');

  const markOneRead = (notification) => {
    if (notification.is_read) return;
    markRead.mutate(notification.id, { onError: reportError('Could not mark this alert read') });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications"
        count={countQuery.isPending ? undefined : unreadCount}
        subtitle="Alerts about issues and people in your area"
        actions={
          <Button
            variant="secondary"
            onClick={() =>
              markAllRead.mutate(undefined, {
                onSuccess: (changed) =>
                  addToast(changed?.count ? `${changed.count} marked read` : 'Nothing unread', 'success'),
                onError: reportError('Could not mark your alerts read'),
              })
            }
            isLoading={markAllRead.isPending}
            loadingText="Marking…"
            disabled={unreadCount === 0}
            leadingIcon={<CheckCheck size={16} strokeWidth={2} aria-hidden="true" />}
          >
            Mark all read
          </Button>
        }
      />

      <SegmentedControl label="Show" options={NOTIFICATION_FILTERS} value={filter} onChange={setFilter} />

      <Card flush>
        <AsyncBoundary
          loading={listQuery.isPending}
          error={listQuery.error}
          onRetry={listQuery.refetch}
          isEmpty={notifications.length === 0}
          skeleton={
            <div className="p-5" role="status" aria-label="Loading notifications">
              <SkeletonText lines={6} />
            </div>
          }
          empty={
            <EmptyState
              size="sm"
              icon={BellOff}
              title={filter === 'unread' ? 'Nothing unread' : 'No notifications'}
              description={
                filter === 'unread'
                  ? 'New alerts about issues in your area appear here.'
                  : 'Alerts about issues in your area appear here as they happen.'
              }
            />
          }
        >
          <ul className="divide-y divide-divider" aria-label="Notifications">
            {notifications.map((notification) => (
              <NotificationRow
                key={notification.id}
                notification={notification}
                onOpen={() => markOneRead(notification)}
                onMarkRead={() => markOneRead(notification)}
                onDelete={() =>
                  remove.mutate(notification.id, { onError: reportError('Could not delete this alert') })
                }
                isBusy={
                  (markRead.isPending && markRead.variables === notification.id) ||
                  (remove.isPending && remove.variables === notification.id)
                }
              />
            ))}
          </ul>
        </AsyncBoundary>
        {!listQuery.isPending && total > 0 && <Pagination {...paged.paginationProps(total)} />}
      </Card>
    </div>
  );
}

function NotificationRow({ notification, onOpen, onMarkRead, onDelete, isBusy }) {
  const href = buildNotificationHref(notification);
  const isUnread = !notification.is_read;

  return (
    <li className={`flex items-start gap-3 px-5 py-4 ${isUnread ? 'bg-primary-soft/50' : ''}`}>
      <span
        aria-hidden="true"
        className={`mt-1.5 size-2 shrink-0 rounded-full ${isUnread ? 'bg-primary' : 'bg-transparent'}`}
      />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2">
          <span className={`text-sm text-ink ${isUnread ? 'font-bold' : 'font-medium'}`}>{notification.title}</span>
          <Badge tone="neutral">{getNotificationTypeLabel(notification.type)}</Badge>
          {isUnread && <span className="sr-only">Unread</span>}
        </p>
        <p className="mt-0.5 whitespace-pre-line text-sm text-ink-muted">{notification.body}</p>
        <p className="tabular mt-1 text-caption text-ink-subtle" title={formatDateTime(notification.created_at)}>
          {elapsed(notification.created_at)} ago
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        {href && (
          <Link
            href={href}
            onClick={onOpen}
            className="rounded-control px-2.5 py-1.5 text-sm font-semibold text-primary hover:bg-primary-soft hover:underline"
          >
            Open issue
          </Link>
        )}
        {isUnread && (
          <Button size="sm" variant="ghost" onClick={onMarkRead} disabled={isBusy}>
            Mark read
          </Button>
        )}
        <IconButton icon="trash" label="Delete this notification" size="sm" tone="danger" onClick={onDelete} disabled={isBusy} />
      </div>
    </li>
  );
}
