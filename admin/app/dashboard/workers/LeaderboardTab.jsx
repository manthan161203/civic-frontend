'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';

import { adminWorkersApi } from '@/features/adminWorkers/adminWorkers.api';
import { qk } from '@/api/queryKeys';

import Card from '@/components/ui/Card';
import DataTable from '@/components/ui/DataTable';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import EmptyState from '@/components/ui/EmptyState';
import Avatar from '@/components/ui/Avatar';

/**
 * Worker leaderboard.
 *
 * Eleven columns of numbers with no way to reorder them — the score column
 * decided the ranking and every other figure was there to be squinted at. The
 * whole list arrives in one response (the endpoint caps at 50 and takes no page
 * parameter), so every column here sorts client-side, which is honest: the table
 * really does hold everything there is.
 *
 * The medal glyphs are gone. Rank is a number, and three coloured circles that
 * only appear in the first three rows were doing less work than `#1` does.
 */

/** Resolution rate as a bar plus its number, so the row scans at a glance. */
function RateBar({ value }) {
  const rate = value ?? 0;
  const tone = rate >= 80 ? 'bg-success' : rate >= 50 ? 'bg-warning' : 'bg-danger';

  return (
    <span className="flex items-center gap-2">
      <span className="h-2 w-16 overflow-hidden rounded-full bg-surface-alt">
        <span className={`block h-full rounded-full ${tone}`} style={{ width: `${rate}%` }} />
      </span>
      <span className="tabular text-xs text-ink-muted">{rate}%</span>
    </span>
  );
}

export default function LeaderboardTab() {
  const leaderboardQuery = useQuery({
    queryKey: qk.workers.leaderboard({ limit: 50 }),
    queryFn: ({ signal }) => adminWorkersApi.getLeaderboard(50, { signal }),
    staleTime: 60_000,
  });

  const rows = useMemo(() => leaderboardQuery.data?.items ?? [], [leaderboardQuery.data]);

  const columns = useMemo(
    () => [
      {
        key: '_rank',
        header: '#',
        width: '3rem',
        align: 'right',
        render: (w) => (
          <span
            className={`tabular inline-flex size-7 items-center justify-center rounded-[9px] text-caption font-extrabold ${
              w.rank <= 3 ? 'bg-saffron-soft text-saffron-strong' : 'text-ink-subtle'
            }`}
          >
            {w.rank}
          </span>
        ),
      },
      {
        key: 'name',
        header: 'Worker',
        sortable: true,
        render: (w) => (
          <span className="flex items-center gap-3">
            <Avatar name={w.name} size="sm" status={w.is_online ? 'online' : 'offline'} />
            <span className="min-w-0">
              <span className="block truncate font-semibold text-ink">{w.name}</span>
              <span className="block truncate text-caption capitalize text-ink-subtle">
                {[w.department, w.ward].filter(Boolean).join(' · ') || '—'}
              </span>
            </span>
          </span>
        ),
      },
      {
        key: 'is_online',
        header: 'Status',
        sortable: true,
        width: '8rem',
        render: (w) => (
          <span className="flex flex-wrap gap-1">
            <StatusBadge kind="presence" value={w.is_online ? 'online' : 'offline'} />
            {/* Availability is only meaningful while they are online — an
                offline worker is not "available", they are just away. */}
            {w.is_online && !w.is_available && <StatusBadge kind="presence" value="busy" />}
          </span>
        ),
      },
      {
        key: 'tasks_completed',
        header: 'Resolved',
        sortable: true,
        align: 'right',
        width: '6rem',
        render: (w) => (
          <span className="tabular font-medium text-success">{w.tasks_completed ?? 0}</span>
        ),
      },
      {
        key: 'tasks_in_progress',
        header: 'Open',
        sortable: true,
        align: 'right',
        hideBelow: 'md',
        width: '5rem',
        render: (w) => <span className="tabular text-ink-muted">{w.tasks_in_progress ?? 0}</span>,
      },
      {
        key: 'tasks_total',
        header: 'Total',
        sortable: true,
        align: 'right',
        hideBelow: 'md',
        width: '5rem',
        render: (w) => <span className="tabular text-ink-muted">{w.tasks_total ?? 0}</span>,
      },
      {
        key: 'resolution_rate',
        header: 'Rate',
        sortable: true,
        hideBelow: 'lg',
        width: '8rem',
        render: (w) => <RateBar value={w.resolution_rate} />,
      },
      {
        key: 'avg_rating',
        header: 'Rating',
        sortable: true,
        align: 'right',
        hideBelow: 'md',
        width: '6rem',
        render: (w) =>
          w.avg_rating != null ? (
            <span className="tabular text-ink">{w.avg_rating.toFixed(1)}</span>
          ) : (
            <span className="text-ink-subtle">—</span>
          ),
      },
      {
        key: 'total_points',
        header: 'Points',
        sortable: true,
        align: 'right',
        width: '5.5rem',
        render: (w) => (
          <Badge tone="primary">
            <span className="tabular">{w.total_points ?? 0}</span>
          </Badge>
        ),
      },
    ],
    [],
  );

  return (
    <Card
      flush
      title="Worker leaderboard"
      subtitle="Ranked by points earned for resolved work. Top 50."
    >
      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(w) => w.user_id}
        caption="Worker performance leaderboard"
        density="sm"
        loading={leaderboardQuery.isPending}
        error={leaderboardQuery.error}
        onRetry={leaderboardQuery.refetch}
        skeletonRows={10}
        // Safe here specifically because there is no pagination: the table holds
        // the entire result set, so a client sort reorders all of it.
        sortMode="client"
        empty={
          <EmptyState
            size="sm"
            icon="users"
            title="No ranked workers yet"
            description="Workers appear once they have resolved at least one issue."
          />
        }
      />
    </Card>
  );
}
