'use client';

/**
 * SLA: the open issues past their SLA or close to it, and compliance by priority, within the
 * admin's jurisdiction (`GET /api/v1/issues/sla/dashboard`, capped on the server).
 *
 * Rebuilt on TanStack Query and the console primitives. The old screen reloaded on every
 * filter tap, and its "on track" count read a `total_open` field the API does not send, so
 * it showed 0 whenever anything was at risk. Each row opens the issue in the issues console's
 * side sheet (`?issue_id=`), so there is one issue detail view, not two.
 *
 * "Resolved on time" counts only issues resolved in the last `compliance_period_days`; open
 * issues never count towards it (one open issue used to read as "100% resolved within SLA").
 * They are shown on their own as on track or overdue.
 */

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { AlarmClockOff, Hourglass, ShieldCheck, TimerReset } from 'lucide-react';
import { getIssuePriorityLabel, getIssueTypeLabel } from '@civic/domain';

import { issuesApi } from '@/features/issues/issues.api';
import { usePagedList } from '@/hooks/usePagedList';
import PageHeader from '@/components/ui/PageHeader';
import Card, { StatCard } from '@/components/ui/Card';
import DataTable from '@/components/ui/DataTable';
import EmptyState from '@/components/ui/EmptyState';
import AsyncBoundary from '@/components/ui/AsyncBoundary';
import { SkeletonText } from '@/components/ui/Skeleton';
import { StatusBadge } from '@/components/ui/Badge';
import Tabs, { TabPanel } from '@/components/ui/Tabs';

const REFRESH_INTERVAL_MS = 60_000;
const PRIORITY_ORDER = ['urgent', 'high', 'medium', 'low'];
const VIEWS = [
  { key: 'all', label: 'All' },
  { key: 'breached', label: 'Past SLA' },
  { key: 'at_risk', label: 'At risk' },
];

const HOURS_PER_DAY = 24;
/** Past this many hours, time reads in days: "155 d over" rather than "3719 h over". */
const HOURS_SHOWN_AS_HOURS = 48;

/** "4 h left", "6 h over" or "12 d over". */
function describeTimeLeft(hoursRemaining) {
  const hours = Math.abs(hoursRemaining);
  const amount =
    hours >= HOURS_SHOWN_AS_HOURS ? `${Math.round(hours / HOURS_PER_DAY)} d` : `${Math.round(hours)} h`;
  return hoursRemaining < 0 ? `${amount} over` : `${amount} left`;
}

export default function SlaPage() {
  const [view, setView] = useState('all');
  const paged = usePagedList({ initialPageSize: 20, resetOn: [view] });

  const slaQuery = useQuery({
    queryKey: ['admin', 'sla', 'dashboard'],
    queryFn: ({ signal }) => issuesApi.getSlaDashboard({ signal }),
    refetchInterval: REFRESH_INTERVAL_MS,
  });
  const sla = slaQuery.data;

  const rows = useMemo(() => {
    if (!sla) return [];
    const breached = (sla.escalated_issues ?? []).map((issue) => ({ ...issue, slaState: 'breached' }));
    const atRisk = (sla.at_risk_issues ?? []).map((issue) => ({ ...issue, slaState: 'at_risk' }));
    if (view === 'breached') return breached;
    if (view === 'at_risk') return atRisk;
    return [...breached, ...atRisk];
  }, [sla, view]);

  const compliance = useMemo(() => {
    const byPriority = sla?.compliance_by_priority ?? {};
    const priorities = PRIORITY_ORDER.filter((priority) => byPriority[priority]);
    const total = priorities.reduce((sum, priority) => sum + byPriority[priority].total, 0);
    const compliant = priorities.reduce((sum, priority) => sum + byPriority[priority].compliant, 0);
    return {
      byPriority,
      priorities,
      total,
      compliant,
      rate: total > 0 ? Math.round((compliant / total) * 100) : null,
    };
  }, [sla]);
  const periodDays = sla?.compliance_period_days ?? 30;

  const columns = useMemo(
    () => [
      {
        key: 'id_short',
        header: 'Issue',
        width: '7rem',
        render: (issue) => (
          <Link
            href={`/dashboard/issues?issue_id=${issue.id}`}
            className="tabular rounded-tag font-semibold text-primary hover:underline"
          >
            #{issue.id_short}
          </Link>
        ),
      },
      {
        key: 'issue_type',
        header: 'Type',
        render: (issue) => <span className="font-semibold text-ink">{getIssueTypeLabel(issue.issue_type)}</span>,
      },
      {
        key: 'priority',
        header: 'Priority',
        width: '7rem',
        render: (issue) => <StatusBadge kind="priority" value={issue.priority} size="md" />,
      },
      {
        key: 'ward',
        header: 'Ward',
        hideBelow: 'md',
        render: (issue) => <span className="text-ink-muted">{issue.ward || '—'}</span>,
      },
      {
        key: 'sla_hours',
        header: 'SLA',
        align: 'right',
        hideBelow: 'md',
        width: '5rem',
        render: (issue) => <span className="tabular text-ink-muted">{issue.sla_hours} h</span>,
      },
      {
        key: 'hours_remaining',
        header: 'Time',
        align: 'right',
        width: '7rem',
        render: (issue) => (
          <span
            className={`tabular font-bold ${issue.slaState === 'breached' ? 'text-danger' : 'text-warning'}`}
          >
            {describeTimeLeft(issue.hours_remaining)}
          </span>
        ),
      },
    ],
    [],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="SLA monitor"
        count={slaQuery.isPending ? undefined : rows.length}
        subtitle="Open issues past their SLA or close to it, in your area. Refreshes every minute."
      />

      <AsyncBoundary
        loading={slaQuery.isPending}
        error={slaQuery.error}
        onRetry={slaQuery.refetch}
        skeleton={<SkeletonText lines={6} />}
      >
        {sla && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Past SLA"
                value={sla.escalated_count.toLocaleString()}
                hint="Escalated to the admins above"
                icon={<AlarmClockOff size={18} strokeWidth={1.75} aria-hidden="true" />}
                tone={sla.escalated_count > 0 ? 'danger' : 'success'}
              />
              <StatCard
                label="At risk"
                value={sla.at_risk_count.toLocaleString()}
                hint="Due within the warning window"
                icon={<TimerReset size={18} strokeWidth={1.75} aria-hidden="true" />}
                tone={sla.at_risk_count > 0 ? 'warning' : 'success'}
                isHighlighted={sla.at_risk_count > 0}
              />
              <StatCard
                label="Open issues"
                value={`${(sla.open_on_track ?? 0).toLocaleString()} on track`}
                hint={`${(sla.open_overdue ?? 0).toLocaleString()} overdue`}
                icon={<Hourglass size={18} strokeWidth={1.75} aria-hidden="true" />}
                tone={(sla.open_overdue ?? 0) > 0 ? 'danger' : 'success'}
              />
              <StatCard
                label={`Resolved on time, last ${periodDays} days`}
                value={compliance.rate === null ? '—' : `${compliance.rate}%`}
                hint={
                  compliance.total > 0
                    ? `${compliance.compliant.toLocaleString()} of ${compliance.total.toLocaleString()} resolved issues`
                    : `No issues resolved in the last ${periodDays} days`
                }
                icon={<ShieldCheck size={18} strokeWidth={1.75} aria-hidden="true" />}
                tone={compliance.rate === null ? 'default' : compliance.rate < 80 ? 'warning' : 'success'}
              />
            </div>

            <Card title={`Resolved on time by priority, last ${periodDays} days`}>
              {compliance.priorities.length === 0 ? (
                <p className="text-sm text-ink-muted">No issues resolved in the last {periodDays} days.</p>
              ) : (
                <dl className="space-y-3">
                  {compliance.priorities.map((priority) => {
                    const { total, compliant, compliance_rate: rate } = compliance.byPriority[priority];
                    const percent = Math.round(rate);
                    return (
                      <div key={priority} className="flex items-center gap-3">
                        <dt className="w-20 shrink-0 text-sm font-semibold text-ink-muted">{getIssuePriorityLabel(priority)}</dt>
                        <dd className="flex flex-1 items-center gap-3">
                          <div
                            className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-alt"
                            role="img"
                            aria-label={`${getIssuePriorityLabel(priority)}: ${percent}% of ${total} resolved on time`}
                          >
                            <div
                              className={`h-full rounded-full ${percent >= 80 ? 'bg-success' : percent >= 50 ? 'bg-warning' : 'bg-danger'}`}
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                          <span className="tabular w-28 shrink-0 text-right text-label text-ink-muted">
                            {percent}% · {compliant}/{total}
                          </span>
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              )}
            </Card>

            {/* The counts come with the dashboard response, so every tab can show its own. */}
            <Tabs
              label="Which issues"
              value={view}
              onChange={setView}
              tabs={VIEWS.map((candidate) => ({
                id: candidate.key,
                label: candidate.label,
                badge: {
                  all: (sla.escalated_issues?.length ?? 0) + (sla.at_risk_issues?.length ?? 0),
                  breached: sla.escalated_issues?.length ?? 0,
                  at_risk: sla.at_risk_issues?.length ?? 0,
                }[candidate.key].toLocaleString(),
              }))}
            />

            <TabPanel id={view} value={view}>
              <Card flush>
                <DataTable
                  rows={rows}
                  columns={columns}
                  getRowId={(issue) => issue.id}
                  caption="Issues past or close to their SLA"
                  density="sm"
                  pagination={{ ...paged.paginationProps(rows.length), clientSide: true }}
                  empty={
                    <EmptyState
                      size="sm"
                      icon="checkCircle"
                      title={view === 'all' ? 'Nothing is late or close to it' : 'No issues in this view'}
                      description="Issues appear here when they pass their SLA or are about to."
                    />
                  }
                />
              </Card>
            </TabPanel>
          </>
        )}
      </AsyncBoundary>
    </div>
  );
}
