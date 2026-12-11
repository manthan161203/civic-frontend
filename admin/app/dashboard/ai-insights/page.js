'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { Sparkles, TrendingDown, TrendingUp } from 'lucide-react';

import { adminIssuesApi } from '@/features/adminIssues/adminIssues.api';
import { insightsApi } from '@/features/insights/insights.api';
import { qk } from '@/api/queryKeys';
import { formatDateTime, getIssueTypeLabel } from '@civic/domain';
import { elapsed } from '@/lib/relativeTime';
import { usePagedList } from '@/hooks/usePagedList';

import PageHeader from '@/components/ui/PageHeader';
import Card from '@/components/ui/Card';
import StatCard from '@/components/ui/StatCard';
import DataTable from '@/components/ui/DataTable';
import EmptyState from '@/components/ui/EmptyState';
import Tabs from '@/components/ui/Tabs';
import SegmentedControl from '@/components/ui/SegmentedControl';
import AsyncBoundary from '@/components/ui/AsyncBoundary';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { SkeletonCards, SkeletonText } from '@/components/ui/Skeleton';

/**
 * Insights.
 *
 * This screen used to have no endpoint at all. It paged `/admin/issues` 200
 * rows at a time up to a 2,000-row ceiling, aggregated in the browser, and
 * rendered an amber banner conceding the figures were "a sample, not a total".
 * Anyone past 2,000 issues was reading numbers wrong by whatever factor their
 * dataset happened to be.
 *
 * `GET /admin/insights` now computes all of it in SQL over the whole scoped
 * dataset, and the drill-down lists page server-side through the new `ai_flag`
 * filter. The banner is gone because the caveat it described is gone.
 */

const TABS = [
  { id: 'low_confidence', label: 'Low confidence' },
  { id: 'poor_resolution', label: 'Poor resolution' },
];

const PERIODS = [
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' },
];

/**
 * The written summary, best-effort: absent when no AI provider is configured or it is down,
 * and the figures stand on their own either way.
 */
function NarrativeCard({ query }) {
  const insights = query.data;
  if (query.isSuccess && !insights?.narrative) return null;

  return (
    <section
      aria-busy={query.isPending}
      className="flex gap-4 rounded-card border border-primary/20 bg-primary-soft p-5"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-gradient-brand text-on-brand">
        <Sparkles size={20} strokeWidth={1.75} aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="text-base font-bold text-ink">Summary</h2>
        {query.isPending ? (
          <div role="status" aria-label="Writing the summary" className="mt-2 space-y-2">
            <p className="text-caption text-ink-subtle">Writing the summary from the figures above…</p>
            <SkeletonText lines={3} />
          </div>
        ) : query.isError ? (
          <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-ink-muted">
            The summary could not be written just now.
            <Button size="sm" variant="secondary" onClick={() => query.refetch()}>
              Try again
            </Button>
          </p>
        ) : (
          <>
            {insights.narrative_generated_at && (
              <p className="text-caption text-ink-subtle">
                Written {elapsed(insights.narrative_generated_at)} ago from the figures above
              </p>
            )}
            <p className="mt-2 text-sm leading-relaxed text-ink">{insights.narrative}</p>
          </>
        )}
      </div>
    </section>
  );
}

export default function AIInsightsPage() {
  const [days, setDays] = useState('30');
  const [tab, setTab] = useState('low_confidence');

  const paged = usePagedList({ initialPageSize: 20, resetOn: [tab] });

  // The figures come back at once; the written summary waits on the AI model, often for
  // seconds, so it is a second request that fills its own card and never holds up the page.
  const insightsQuery = useQuery({
    queryKey: qk.insights.summary({ days, narrative: false }),
    queryFn: ({ signal }) => insightsApi.getInsights(Number(days), false, { signal }),
  });
  const narrativeQuery = useQuery({
    queryKey: qk.insights.summary({ days, narrative: true }),
    queryFn: ({ signal }) => insightsApi.getInsights(Number(days), true, { signal }),
    // A slow model call is not worth repeating on its own; the Retry button is there.
    retry: false,
  });

  const listParams = useMemo(
    () => ({ ...paged.params, ai_flag: tab }),
    [paged.params, tab],
  );

  const issuesQuery = useQuery({
    queryKey: qk.issues.list(listParams),
    queryFn: ({ signal }) => adminIssuesApi.list(listParams, { signal }),
  });

  const insights = insightsQuery.data;
  const ai = insights?.ai_quality;
  const rows = issuesQuery.data?.items ?? [];
  const total = issuesQuery.data?.total ?? 0;

  const coverage =
    ai && ai.total_issues > 0 ? Math.round((ai.analysed / ai.total_issues) * 100) : null;

  const columns = useMemo(
    () => [
      {
        key: 'description',
        header: 'Issue',
        width: '26rem',
        render: (issue) => (
          <>
            <Link
              href={`/dashboard/issues?issue_id=${issue.id}`}
              className="block max-w-full truncate font-semibold text-ink hover:text-primary hover:underline"
            >
              {issue.description || 'Untitled'}
            </Link>
            <span className="block truncate text-xs text-ink-subtle">{issue.address || '—'}</span>
          </>
        ),
      },
      {
        key: 'ai_issue_type',
        header: 'AI type',
        hideBelow: 'md',
        render: (issue) => (
          <span className="text-xs text-ink-muted">{issue.ai_issue_type ? getIssueTypeLabel(issue.ai_issue_type) : '—'}</span>
        ),
      },
      {
        key: 'ai_confidence',
        header: 'Confidence',
        align: 'right',
        render: (issue) =>
          issue.ai_confidence == null ? (
            <span className="text-xs text-ink-subtle">—</span>
          ) : (
            <span
              className={`tabular text-xs ${
                issue.ai_confidence < 0.5 ? 'font-bold text-danger' : 'font-semibold text-warning'
              }`}
            >
              {Math.round(issue.ai_confidence * 100)}%
            </span>
          ),
      },
      {
        key: 'ai_resolution_quality',
        header: 'Resolution',
        render: (issue) =>
          issue.ai_resolution_quality ? (
            <StatusBadge kind="aiQuality" value={issue.ai_resolution_quality} />
          ) : (
            <span className="text-xs text-ink-subtle">—</span>
          ),
      },
      {
        key: 'status',
        header: 'Status',
        hideBelow: 'md',
        render: (issue) => <StatusBadge kind="issueStatus" value={issue.status} />,
      },
      {
        key: 'created_at',
        header: 'Age',
        align: 'right',
        hideBelow: 'lg',
        render: (issue) => (
          <span className="tabular text-xs text-ink-muted">{elapsed(issue.created_at)}</span>
        ),
      },
    ],
    [],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="AI insights"
        subtitle="Classifier quality and reporting trends across your area"
        actions={
          <SegmentedControl label="Reporting period" options={PERIODS} value={days} onChange={setDays} />
        }
      />

      <AsyncBoundary
        loading={insightsQuery.isPending}
        error={insightsQuery.error}
        onRetry={insightsQuery.refetch}
        skeleton={<SkeletonCards count={4} />}
      >
        {insights && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Issues analysed"
                value={ai.analysed.toLocaleString()}
                icon="insights"
                hint={coverage !== null ? `${coverage}% of ${ai.total_issues.toLocaleString()}` : undefined}
              />
              <StatCard
                label="Low confidence"
                value={ai.low_confidence.toLocaleString()}
                tone={ai.low_confidence > 0 ? 'warning' : 'default'}
                hint={`below ${Math.round(ai.low_confidence_threshold * 100)}%`}
              />
              <StatCard
                label="Poor resolution"
                value={ai.poor_resolutions.toLocaleString()}
                tone={ai.poor_resolutions > 0 ? 'danger' : 'default'}
                hint="flagged on the after-photo"
              />
              <StatCard
                label="Mean confidence"
                value={ai.avg_confidence == null ? '—' : `${Math.round(ai.avg_confidence * 100)}%`}
                hint="across analysed issues only"
              />
            </div>

            <NarrativeCard query={narrativeQuery} />

            <div className="grid gap-4 lg:grid-cols-2">
              <Card title="Category movement" subtitle={`This ${days}-day period against the one before`}>
                {insights.movement.length === 0 ? (
                  <EmptyState size="sm" title="No reports in either period" />
                ) : (
                  <ul className="divide-y divide-divider">
                    {insights.movement.slice(0, 6).map((m) => (
                      <li key={m.issue_type} className="flex items-center justify-between gap-3 py-2.5">
                        <span className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-ink">
                            {getIssueTypeLabel(m.issue_type)}
                          </span>
                          {m.notable && <Badge tone="warning">Notable</Badge>}
                        </span>
                        <span className="flex items-baseline gap-2">
                          <span className="tabular text-sm font-bold text-ink">{m.current}</span>
                          <span
                            className={`tabular inline-flex items-center gap-1 text-xs font-semibold ${
                              m.delta > 0 ? 'text-danger' : m.delta < 0 ? 'text-success' : 'text-ink-subtle'
                            }`}
                          >
                            {/* A brand-new category has no baseline, so it
                                reports a delta and no percentage rather than
                                "infinite growth". */}
                            {m.delta > 0 && <TrendingUp size={13} strokeWidth={2} aria-hidden="true" />}
                            {m.delta < 0 && <TrendingDown size={13} strokeWidth={2} aria-hidden="true" />}
                            {m.change_pct == null
                              ? `+${m.delta} new`
                              : `${m.change_pct > 0 ? '+' : ''}${m.change_pct}%`}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card title="Ward anomalies" subtitle="Wards whose volume moved sharply">
                {insights.anomalies.length === 0 ? (
                  <EmptyState
                    size="sm"
                    icon="checkCircle"
                    title="Nothing unusual"
                    description="No ward moved enough, off a large enough base, to be worth flagging."
                  />
                ) : (
                  <ul className="divide-y divide-divider">
                    {insights.anomalies.map((a) => (
                      <li key={a.ward} className="flex items-center justify-between gap-3 py-2.5">
                        <span className="truncate text-sm font-semibold text-ink">{a.ward}</span>
                        <span className="flex items-baseline gap-2">
                          <span className="tabular text-xs text-ink-muted">
                            {a.previous} → {a.current}
                          </span>
                          <Badge tone={a.direction === 'up' ? 'danger' : 'success'}>
                            {a.change_pct > 0 ? '+' : ''}
                            {a.change_pct}%
                          </Badge>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          </div>
        )}
      </AsyncBoundary>

      <div className="space-y-3">
        <Tabs tabs={TABS} value={tab} onChange={setTab} label="Issues needing a look" />

        <Card flush>
          <DataTable
            rows={rows}
            columns={columns}
            getRowId={(issue) => issue.id}
            caption="Issues flagged by the classifier"
            density="sm"
            loading={issuesQuery.isPending}
            error={issuesQuery.error}
            onRetry={issuesQuery.refetch}
            skeletonRows={8}
            sortMode="none"
            // Server-paginated now. The old screen sliced a client-side array
            // that had itself been truncated at 2,000 rows.
            pagination={paged.paginationProps(total)}
            empty={
              <EmptyState
                size="sm"
                icon="checkCircle"
                title={
                  tab === 'low_confidence'
                    ? 'Nothing below the confidence threshold'
                    : 'No resolutions flagged as poor'
                }
                description="Issues the classifier is unsure about would appear here for a human look."
              />
            }
          />
        </Card>
      </div>

      {insights?.generated_at && (
        <p className="text-caption font-normal text-ink-subtle">
          Figures computed {formatDateTime(insights.generated_at, 'en-IN')} across the whole
          dataset in your area.
        </p>
      )}
    </div>
  );
}
