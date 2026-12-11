'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ClipboardCheck, Gauge, Repeat } from 'lucide-react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { surveysApi } from '@/features/surveys/surveys.api';
import { fetchAllSurveys } from '@/features/surveys/surveys.utils';
import { getErrorMessage } from '@civic/api-client';
import { useUiStore } from '@/store/uiStore';
import { formatDate } from '@civic/domain';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { usePagedList } from '@/hooks/usePagedList';

import PageHeader from '@/components/ui/PageHeader';
import Card from '@/components/ui/Card';
import StatCard from '@/components/ui/StatCard';
import SegmentedControl from '@/components/ui/SegmentedControl';
import DataTable from '@/components/ui/DataTable';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Toolbar, { SearchInput, FilterSelect } from '@/components/ui/Toolbar';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import AsyncBoundary from '@/components/ui/AsyncBoundary';
import { SkeletonText } from '@/components/ui/Skeleton';
import Icon from '@/components/ui/Icon';
import { resolveTone } from '@/components/ui/statusTones';

/**
 * Satisfaction surveys.
 *
 * Two defects fixed here, one of them the reason this screen was on the list.
 *
 * **It rendered every row.** The legacy stats returned every survey in the
 * window, with the citizen's id, and the table mapped over all of them. The
 * totals now come from `GET /api/v1/admin/surveys/stats`, and the table pages,
 * filters and searches on the server (`GET /api/v1/admin/surveys`), which never
 * names the citizen.
 *
 * **It dropped load failures on the floor** — `.catch(() => {})` — so a 500
 * rendered "Failed to load survey data" with no way to retry and no idea why.
 *
 * ── What was removed ─────────────────────────────────────────────────────────
 *
 * A 440-line issue-detail modal lived in this file, complete with its own
 * unblock and respond-to-block dialogs duplicated from `/dashboard/blocked-tasks`.
 * It found its issue by calling `getIssues({ search: issueId })` and scanning
 * the page for a matching id — a lookup that silently returned "Issue not
 * found" whenever the issue was not in the first page of search results.
 *
 * The issue link now goes to the issues console, which already deep-links on
 * `?issue_id=` and already has a working detail view. One issue modal, not two.
 */

const SPEED_OPTIONS = [
  { value: '3', label: 'Fast' },
  { value: '2', label: 'Average' },
  { value: '1', label: 'Slow' },
];

const RESOLVED_OPTIONS = [
  { value: 'yes', label: 'Fully resolved' },
  { value: 'no', label: 'Not resolved' },
];

const WINDOWS = [7, 30, 90];
const WINDOW_OPTIONS = WINDOWS.map((window) => ({ value: String(window), label: `${window} days` }));

/**
 * CSV of every answer matching the filters (the page fetches them all first).
 *
 * Quoting matters more than it looks: `feedback` is free text a citizen typed,
 * so it routinely contains commas, quotes and newlines. The old version escaped
 * quotes but not the other two, which broke the row alignment of the export.
 */
function exportCsv(rows, days) {
  const cell = (value) => {
    const text = value === null || value === undefined ? '' : String(value);
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };

  const header = ['Issue ID', 'Speed', 'Fully resolved', 'Would report again', 'Feedback', 'Date'];
  const body = rows.map((s) => [
    s.issue_id ?? '',
    resolveTone('surveySpeed', s.speed_rating).label,
    s.fully_resolved ? 'Yes' : 'No',
    s.would_report_again ? 'Yes' : 'No',
    s.feedback ?? '',
    s.created_at ? new Date(s.created_at).toISOString() : '',
  ]);

  const csv = [header, ...body].map((row) => row.map(cell).join(',')).join('\r\n');
  // The BOM is what makes Excel read this as UTF-8 rather than mojibake —
  // feedback is often Gujarati or Hindi.
  const blob = new Blob([`﻿${csv}`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `surveys-${days}d-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function SurveysPage() {
  const [days, setDays] = useState(30);
  const [searchInput, setSearchInput] = useState('');
  const [speed, setSpeed] = useState('');
  const [resolved, setResolved] = useState('');

  const search = useDebouncedValue(searchInput, 300);
  const addToast = useUiStore((s) => s.addToast);
  // How far a running export has got, or null when none is running.
  const [exportProgress, setExportProgress] = useState(null);

  const statsQuery = useQuery({
    queryKey: ['admin', 'surveys', 'stats', days],
    queryFn: ({ signal }) => surveysApi.getStats(days, { signal }),
  });

  const stats = statsQuery.data;
  const total = stats?.total_responses ?? 0;
  // Filtering shrinks the set, so page 7 can stop existing. `resetOn` is what
  // stops the table showing an empty page that reads as "no matches".
  const paged = usePagedList({ initialPageSize: 25, resetOn: [days, speed, resolved, search] });
  const searchText = search.trim();
  // The filters without paging: the table adds its page, the export walks every page.
  const surveyFilters = {
    days,
    speed_rating: speed ? Number(speed) : undefined,
    fully_resolved: resolved ? resolved === 'yes' : undefined,
    q: searchText || undefined,
  };
  const listParams = { ...surveyFilters, ...paged.params };
  const listQuery = useQuery({
    queryKey: ['admin', 'surveys', 'list', listParams],
    queryFn: ({ signal }) => surveysApi.list(listParams, { signal }),
    // The current page stays on screen while the next one loads.
    placeholderData: keepPreviousData,
    enabled: total > 0,
  });
  const rows = listQuery.data?.items ?? [];
  const matchingCount = listQuery.data?.total ?? 0;

  // The export used to hold only the page on screen. It now fetches every matching page,
  // 100 at a time, and says how far it has got.
  const handleExport = async () => {
    setExportProgress({ loaded: 0, total: matchingCount });
    try {
      const surveys = await fetchAllSurveys(surveyFilters, setExportProgress);
      exportCsv(surveys, days);
    } catch (error) {
      addToast(getErrorMessage(error, 'Could not export the surveys'), 'error');
    } finally {
      setExportProgress(null);
    }
  };

  const pct = (n) => (total > 0 ? Math.round(((n ?? 0) / total) * 100) : 0);

  const columns = useMemo(
    () => [
      {
        key: 'issue_id',
        header: 'Issue',
        width: '7rem',
        render: (s) => (
          <Link
            href={`/dashboard/issues?issue_id=${s.issue_id}`}
            className="tabular font-semibold text-primary hover:underline"
          >
            #{String(s.issue_id ?? '').slice(0, 8)}
          </Link>
        ),
      },
      {
        key: 'speed_rating',
        header: 'Speed',
        width: '7rem',
        render: (s) => <StatusBadge kind="surveySpeed" value={String(s.speed_rating)} />,
      },
      {
        key: 'fully_resolved',
        header: 'Resolved',
        width: '7rem',
        render: (s) => <StatusBadge kind="yesNo" value={s.fully_resolved ? 'yes' : 'no'} />,
      },
      {
        key: 'would_report_again',
        header: 'Would report again',
        hideBelow: 'md',
        width: '11rem',
        render: (s) => <StatusBadge kind="yesNo" value={s.would_report_again ? 'yes' : 'no'} />,
      },
      {
        key: 'feedback',
        header: 'Feedback',
        render: (s) =>
          s.feedback ? (
            // `title` rather than a modal: the text is a sentence or two, and a
            // dialog for reading one sentence is a click nobody wants.
            <span className="line-clamp-2 max-w-md text-ink" title={s.feedback}>
              {s.feedback}
            </span>
          ) : (
            <span className="text-ink-subtle">No comment</span>
          ),
      },
      {
        key: 'created_at',
        header: 'Date',
        align: 'right',
        hideBelow: 'md',
        width: '8rem',
        render: (s) => (
          <span className="tabular text-xs text-ink-muted">
            {s.created_at ? formatDate(s.created_at, 'en-IN') : '—'}
          </span>
        ),
      },
    ],
    [],
  );

  const isFiltered = Boolean(search || speed || resolved);

  const clearFilters = () => {
    setSearchInput('');
    setSpeed('');
    setResolved('');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Satisfaction surveys"
        count={statsQuery.isPending ? undefined : total}
        subtitle={`Responses from citizens whose issues were resolved in the last ${days} days`}
        actions={
          <>
            <SegmentedControl
              label="Time window"
              size="sm"
              options={WINDOW_OPTIONS}
              value={String(days)}
              onChange={(value) => setDays(Number(value))}
            />

            <Button
              variant="secondary"
              disabled={matchingCount === 0}
              isLoading={exportProgress !== null}
              loadingText={
                exportProgress && exportProgress.total > 0
                  ? `Exporting ${exportProgress.loaded.toLocaleString()} of ${exportProgress.total.toLocaleString()}…`
                  : 'Exporting…'
              }
              onClick={handleExport}
              leadingIcon={<Icon name="download" size={16} />}
            >
              Export {matchingCount.toLocaleString()} {matchingCount === 1 ? 'row' : 'rows'}
            </Button>
          </>
        }
      />

      <AsyncBoundary
        loading={statsQuery.isPending}
        error={statsQuery.error}
        onRetry={statsQuery.refetch}
        skeleton={<SkeletonText lines={6} />}
      >
        {/* `!stats` matters as much as the count: JSX children are built eagerly,
            so the branch below would dereference `stats` while the query is
            still pending even though AsyncBoundary would never render it. */}
        {!stats || total === 0 ? (
          <EmptyState
              bordered
              icon={ClipboardCheck}
              title="No responses in this window"
              description={
                days === 90
                  ? 'Surveys are sent when an issue is closed. None have been answered in the last 90 days.'
                  : 'Try a wider window — surveys are only sent once an issue is closed.'
              }
              action={
                days !== 90 ? (
                  <Button size="sm" variant="secondary" onClick={() => setDays(90)}>
                    Look back 90 days
                  </Button>
                ) : undefined
              }
            />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatCard label="Responses" value={total.toLocaleString()} icon="surveys" />
              <StatCard
                label="Fully resolved"
                value={`${pct(stats.fully_resolved_count)}%`}
                hint={`${stats.fully_resolved_count ?? 0} of ${total}`}
                tone={pct(stats.fully_resolved_count) < 60 ? 'warning' : 'success'}
                icon="checkCircle"
              />
              <StatCard
                label="Avg speed"
                value={stats.avg_speed_rating != null ? stats.avg_speed_rating.toFixed(1) : '—'}
                hint={
                  stats.avg_speed_rating != null
                    ? resolveTone('surveySpeed', String(Math.round(stats.avg_speed_rating))).label
                    : 'No ratings yet'
                }
                icon={<Gauge size={18} strokeWidth={1.75} aria-hidden="true" />}
              />
              <StatCard
                label="Would report again"
                value={`${pct(stats.would_report_again_count)}%`}
                hint={`${stats.would_report_again_count ?? 0} said yes`}
                tone={pct(stats.would_report_again_count) < 60 ? 'danger' : 'success'}
                icon={<Repeat size={18} strokeWidth={1.75} aria-hidden="true" />}
              />
            </div>

            {stats.speed_breakdown && (
              <Card title="Speed rating" subtitle="How fast citizens felt the fix arrived">
                <div className="space-y-3">
                  {['3', '2', '1'].map((rating) => {
                    const count = stats.speed_breakdown[rating] ?? 0;
                    const share = pct(count);
                    const { tone, label } = resolveTone('surveySpeed', rating);
                    return (
                      <div key={rating} className="flex items-center gap-3">
                        <span className="w-16 shrink-0 text-sm font-semibold text-ink-muted">{label}</span>
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-alt">
                          <div
                            className={`h-full rounded-full ${
                              { success: 'bg-success', warning: 'bg-warning', danger: 'bg-danger' }[
                                tone
                              ]
                            }`}
                            // Zero stays zero-width rather than showing a stub
                            // that reads as "a few".
                            style={{ width: `${share}%` }}
                          />
                        </div>
                        <span className="tabular w-24 shrink-0 text-right text-xs text-ink-muted">
                          {count.toLocaleString()} · {share}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </Card>
            )}

            <Toolbar>
              <SearchInput
                value={searchInput}
                onChange={setSearchInput}
                placeholder="Search feedback or issue ID…"
              />
              <FilterSelect
                value={speed}
                onChange={setSpeed}
                options={SPEED_OPTIONS}
                placeholder="All speeds"
                label="Speed rating"
              />
              <FilterSelect
                value={resolved}
                onChange={setResolved}
                options={RESOLVED_OPTIONS}
                placeholder="All outcomes"
                label="Resolution outcome"
              />
              {isFiltered && (
                <>
                  <Badge tone="info">
                    {matchingCount.toLocaleString()} of {total.toLocaleString()}
                  </Badge>
                  <Button variant="ghost" size="sm" onClick={clearFilters}>
                    Clear
                  </Button>
                </>
              )}
            </Toolbar>

            <Card flush>
              <DataTable
                rows={rows}
                columns={columns}
                getRowId={(s) => s.id}
                caption="Survey responses"
                skeletonRows={8}
                loading={listQuery.isPending}
                error={listQuery.error}
                onRetry={listQuery.refetch}
                pagination={paged.paginationProps(matchingCount)}
                empty={
                  <EmptyState
                    size="sm"
                    icon="search"
                    title="No responses match these filters"
                    description="Try a different rating, outcome or search term."
                    action={
                      <Button size="sm" variant="secondary" onClick={clearFilters}>
                        Clear filters
                      </Button>
                    }
                  />
                }
              />
            </Card>
          </>
        )}
      </AsyncBoundary>
    </div>
  );
}
