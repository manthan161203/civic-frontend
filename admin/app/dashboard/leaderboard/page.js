'use client';
import { useEffect, useState } from 'react';
import { CircleCheck, Star, Trophy } from 'lucide-react';
import { adminWorkersApi } from '@/features/adminWorkers/adminWorkers.api';

import PageHeader from '@/components/ui/PageHeader';
import Card from '@/components/ui/Card';
import Avatar from '@/components/ui/Avatar';
import EmptyState from '@/components/ui/EmptyState';
import Pagination from '@/components/ui/Pagination';
import SegmentedControl from '@/components/ui/SegmentedControl';
import Skeleton from '@/components/ui/Skeleton';
import { ErrorPanel } from '@/components/ui/AsyncBoundary';

const PAGE_SIZE = 10;

const METRICS = [
  { value: 'points', label: 'Points', icon: <Star size={14} strokeWidth={2} aria-hidden="true" /> },
  { value: 'issues', label: 'Issues resolved', icon: <CircleCheck size={14} strokeWidth={2} aria-hidden="true" /> },
  { value: 'rating', label: 'Rating', icon: <Trophy size={14} strokeWidth={2} aria-hidden="true" /> },
];

/** The figure the list is ranked by, and the word under it. */
function rankedValue(worker, metric) {
  if (metric === 'issues') return { value: worker.tasks_completed || 0, unit: 'resolved' };
  if (metric === 'rating') {
    return { value: worker.avg_rating ? worker.avg_rating.toFixed(1) : '—', unit: 'rating' };
  }
  return { value: worker.total_points || 0, unit: 'points' };
}

/** The rank: the top three on a saffron tile with a trophy, the rest as a plain number. */
function RankMark({ rank }) {
  if (rank <= 3) {
    return (
      <span className="flex size-10 shrink-0 flex-col items-center justify-center rounded-control bg-saffron-soft text-saffron-strong">
        <Trophy size={14} strokeWidth={2} aria-hidden="true" />
        <span className="tabular text-caption font-extrabold leading-none">{rank}</span>
      </span>
    );
  }
  return (
    <span className="tabular flex size-10 shrink-0 items-center justify-center text-sm font-bold text-ink-subtle">
      {rank}
    </span>
  );
}

export default function LeaderboardPage() {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterType, setFilterType] = useState('points');
  const [page, setPage] = useState(1);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    setLoading(true);
    setError(null);
    adminWorkersApi
      .getLeaderboard(50)
      .then(({ items: rows }) => {

        // Sorting is client-side because the endpoint returns one fixed
        // ordering. That is fine for a metric switch over a bounded list;
        // a period filter would need backend support — see below.
        const sorted = [...rows].sort((a, b) => {
          if (filterType === 'issues') return (b.tasks_completed || 0) - (a.tasks_completed || 0);
          if (filterType === 'rating') return (b.avg_rating || 0) - (a.avg_rating || 0);
          return (b.total_points || 0) - (a.total_points || 0);
        });

        setWorkers(sorted);
        setPage(1);
      })
      .catch((err) => setError(err))
      .finally(() => setLoading(false));
  }, [filterType, reloadCount]);

  const displayWorkers = workers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Worker leaderboard"
        subtitle="The top workers in your area, all time."
        actions={
          <SegmentedControl
            label="Rank workers by"
            options={METRICS}
            value={filterType}
            onChange={setFilterType}
          />
        }
      />

      {/*
        The weekly / monthly / all-time tabs used to sit here. They set state
        that was never sent anywhere: `GET /admin/workers/leaderboard` accepts
        only `limit`, so all three showed identical all-time figures while
        labelling two of them "This Week" and "This Month".

        Removed rather than left as decoration — a period filter needs a `days`
        or `period` parameter on the backend first.
      */}

      {error ? (
        <ErrorPanel error={error} onRetry={() => setReloadCount((count) => count + 1)} />
      ) : (
        <Card flush>
          {loading ? (
            <ul className="divide-y divide-divider" aria-hidden="true">
              {Array.from({ length: 5 }, (_, index) => (
                <li key={index} className="flex items-center gap-4 px-5 py-4">
                  <Skeleton width={40} height={40} />
                  <Skeleton width={40} height={40} />
                  <div className="flex-1 space-y-2">
                    <Skeleton width="40%" height={14} />
                    <Skeleton width="25%" height={12} />
                  </div>
                  <Skeleton width={48} height={28} />
                </li>
              ))}
            </ul>
          ) : displayWorkers.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title="No ranked workers yet"
              description="Workers appear here once they have resolved at least one issue."
            />
          ) : (
            <>
              <ol className="divide-y divide-divider">
                {displayWorkers.map((worker, idx) => {
                  const rank = (page - 1) * PAGE_SIZE + idx + 1;
                  const uniqueKey = worker.user_id || `worker-${idx}-${page}`;
                  const ranked = rankedValue(worker, filterType);

                  return (
                    <li
                      key={uniqueKey}
                      className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-surface-alt"
                    >
                      <RankMark rank={rank} />
                      <Avatar name={worker.name} size="md" tone={rank <= 3 ? 'brand' : 'muted'} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold text-ink">
                          {worker.name || `Worker ${worker.user_id.slice(0, 8)}`}
                        </p>
                        <p className="mt-0.5 flex flex-wrap gap-x-3 text-caption text-ink-subtle">
                          {worker.phone && <span className="tabular">{worker.phone}</span>}
                          <span className="inline-flex items-center gap-1">
                            <CircleCheck size={12} strokeWidth={2} aria-hidden="true" />
                            {worker.tasks_completed || 0} resolved
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Star size={12} strokeWidth={2} aria-hidden="true" />
                            {worker.avg_rating ? worker.avg_rating.toFixed(1) : 'No rating'}
                          </span>
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className={`tabular text-2xl font-extrabold leading-none ${rank <= 3 ? 'text-saffron-strong' : 'text-primary'}`}>
                          {ranked.value}
                        </p>
                        <p className="mt-1 text-caption text-ink-subtle">{ranked.unit}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
              {workers.length > PAGE_SIZE && (
                <div className="border-t border-divider">
                  <Pagination page={page} pageSize={PAGE_SIZE} total={workers.length} onPageChange={setPage} compact />
                </div>
              )}
            </>
          )}
        </Card>
      )}
    </div>
  );
}
