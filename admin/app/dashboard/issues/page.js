'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { adminIssuesApi } from '@/features/adminIssues/adminIssues.api';
import { buildIssueFilterParams } from '@/features/adminIssues/adminIssues.utils';
import { useLocationTree } from '@/features/locations/locations.queries';
import { qk } from '@/api/queryKeys';
import { getErrorMessage, toApiError } from '@civic/api-client';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { elapsed, ageTone } from '@/lib/relativeTime';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { usePagedList } from '@/hooks/usePagedList';

import AdminScopeHeader from '@/components/AdminScopeHeader';
import PageHeader from '@/components/ui/PageHeader';
import Card from '@/components/ui/Card';
import DataTable from '@/components/ui/DataTable';
import Button from '@/components/ui/Button';
import EmptyState from '@/components/ui/EmptyState';
import Toolbar, { SearchInput, FilterSelect } from '@/components/ui/Toolbar';
import { StatusBadge } from '@/components/ui/Badge';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import Icon from '@/components/ui/Icon';
import IconButton from '@/components/ui/IconButton';
import Avatar from '@/components/ui/Avatar';
import Tabs, { TabPanel } from '@/components/ui/Tabs';
import { ArrowUpCircle, ImageOff, Sparkles } from 'lucide-react';
import { BASE_URL } from '@/api/http';

import AssignModal from './AssignModal';
import IssueDetailSheet from './IssueDetailSheet';
import { getImageUrl, getIssueStatusLabel, getIssueTypeLabel } from '@civic/domain';

/**
 * Issue triage.
 *
 * The console's busiest screen, rebuilt on the shared primitives.
 *
 * Fixed here beyond the visual work:
 *
 *  - **`catch {}` swallowed every load failure** (old `load()`), so a failed
 *    fetch rendered an empty table that read as "no issues". Errors now reach
 *    `DataTable`'s error state.
 *  - **The priority filter offered `critical`**, which is not in the backend
 *    enum (`urgent | high | medium | low`) — so selecting it always returned
 *    zero rows, and there was no way to filter for `urgent` at all.
 *  - **Search fired a request per keystroke.** Seven requests for "pothole",
 *    six obsolete on arrival, and whichever landed last won.
 *  - **Select-all had no indeterminate state**, so "3 of 20 selected" looked
 *    identical to "0 selected".
 *  - **`window.confirm` / `alert()`** for delete and auto-assign.
 *  - **Three chained effects with a `useRef(new Set())` cache** backfilled
 *    worker names — a hand-rolled query cache, now one `useQuery`.
 */

/*
 * The five values `Issue.status` can actually hold.
 *
 * `escalated` used to be in this list, and selecting it returned a **500**, not
 * an empty table: `status` is a native Postgres enum, so psycopg rejects an
 * unknown literal outright and the handler's `except Exception` turned that
 * into "Failed to fetch issues".
 *
 * Escalation and blocking are boolean columns *alongside* status — an issue can
 * be `in_progress` and escalated at once — so they are separate controls below,
 * backed by the `is_escalated` / `is_blocked` query parameters.
 */
const STATUSES = ['open', 'assigned', 'in_progress', 'resolved', 'closed'];

/** The flag filters, as a single-select because "escalated AND blocked" is a
 *  narrow enough slice that nobody asks for it from a toolbar. */
const FLAGS = [
  { value: 'escalated', label: 'Escalated only' },
  { value: 'blocked', label: 'Blocked only' },
];

// Matches the backend enum exactly. There is no `critical`.
const PRIORITIES = ['urgent', 'high', 'medium', 'low'];

const AGE_TONE_CLASS = {
  none: 'text-ink-muted',
  watch: 'font-semibold text-warning',
  late: 'font-bold text-danger',
};

/** The status tabs. "All" is the empty filter; its tab id cannot be empty. */
const ALL_STATUSES_TAB = 'all';

/** "1 issue", "3 issues". */
function countIssues(count) {
  return `${count} ${count === 1 ? 'issue' : 'issues'}`;
}

/** The first reported photo as a small square, or a quiet placeholder when there is none. */
function IssueThumbnail({ issue }) {
  const [hasFailed, setHasFailed] = useState(false);
  const url = getImageUrl(issue.before_photos?.[0], BASE_URL);
  if (!url || hasFailed) {
    return (
      <span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-surface-alt text-ink-subtle">
        <ImageOff size={18} strokeWidth={1.75} aria-hidden="true" />
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- signed upload URLs, not static assets
    <img
      src={url}
      alt=""
      loading="lazy"
      onError={() => setHasFailed(true)}
      className="size-11 shrink-0 rounded-control bg-surface-alt object-cover"
    />
  );
}

export default function IssuesPage() {
  const searchParams = useSearchParams();
  const { user } = useAuthStore();
  const addToast = useUiStore((s) => s.addToast);
  const confirm = useConfirm();
  const queryClient = useQueryClient();

  // `?search=` comes from the command palette and the SOS banner's links.
  const searchParam = searchParams.get('search') ?? '';
  const [filters, setFilters] = useState(() => ({
    status: '',
    priority: '',
    flag: '',
    search: searchParam,
  }));
  // A new `?search=` while this page is already open (another SOS link, the palette) replaces
  // the search. It used to be read only when the page mounted, so the link did nothing.
  const [appliedSearchParam, setAppliedSearchParam] = useState(searchParam);
  if (searchParam !== appliedSearchParam) {
    setAppliedSearchParam(searchParam);
    setFilters((current) => ({ ...current, search: searchParam }));
  }

  const [selectedIds, setSelectedIds] = useState([]);
  const [assignIssue, setAssignIssue] = useState(null);
  const [detailIssue, setDetailIssue] = useState(null);
  // The `?issue_id=` whose sheet was closed; a different link opens again.
  const [dismissedLinkedIssueId, setDismissedLinkedIssueId] = useState(null);
  const linkedIssueId = searchParams.get('issue_id');

  const search = useDebouncedValue(filters.search, 350);

  const paged = usePagedList({
    initialPageSize: 20,
    resetOn: [filters.status, filters.priority, filters.flag, search],
    onReset: () => {
      // Selection is page-scoped; keeping it across a filter change would let a
      // bulk action touch rows that are no longer on screen.
      setSelectedIds([]);
      setDetailIssue(null);
      setDismissedLinkedIssueId(linkedIssueId);
    },
  });

  // The filters as the API names them; the CSV export sends the same ones.
  const filterParams = useMemo(
    () =>
      buildIssueFilterParams({
        status: filters.status,
        priority: filters.priority,
        flag: filters.flag,
        search,
      }),
    [filters.status, filters.priority, filters.flag, search],
  );

  const listParams = useMemo(() => ({ ...paged.params, ...filterParams }), [paged.params, filterParams]);

  const issuesQuery = useQuery({
    queryKey: qk.issues.list(listParams),
    queryFn: ({ signal }) => adminIssuesApi.list(listParams, { signal }),
  });

  const rows = useMemo(() => issuesQuery.data?.items ?? [], [issuesQuery.data]);
  const total = issuesQuery.data?.total ?? 0;

  const { tree: locationTree } = useLocationTree();

  const invalidate = () => queryClient.invalidateQueries({ queryKey: qk.issues.all });

  /* ── Mutations ──────────────────────────────────────────────────────────── */

  const escalate = useMutation({
    mutationFn: (id) => adminIssuesApi.escalate(id),
    onSuccess: () => {
      addToast('Issue escalated', 'success');
      invalidate();
    },
    onError: (e) => addToast(getErrorMessage(e, 'Could not escalate'), 'error'),
  });

  const remove = useMutation({
    mutationFn: (id) => adminIssuesApi.remove(id),
    onSuccess: () => {
      addToast('Issue deleted', 'success');
      invalidate();
    },
    onError: (e) => addToast(getErrorMessage(e, 'Could not delete'), 'error'),
  });

  const bulk = useMutation({
    mutationFn: (action) => adminIssuesApi.actOnMany({ issue_ids: selectedIds, action }),
    onSuccess: (_result, action) => {
      addToast(`${countIssues(selectedIds.length)} ${action === 'close' ? 'closed' : 'escalated'}`, 'success');
      setSelectedIds([]);
      invalidate();
    },
    onError: (e) => addToast(getErrorMessage(e, 'Bulk action failed'), 'error'),
  });

  // Both bulk actions reach every selected issue at once, so they ask first, naming the count.
  const confirmBulk = async (action) => {
    const count = selectedIds.length;
    const ok = await confirm(
      action === 'close'
        ? {
            title: `Close ${countIssues(count)}?`,
            description: 'Closed issues leave the open queues. The reporters are told.',
            tone: 'danger',
            confirmLabel: `Close ${countIssues(count)}`,
          }
        : {
            title: `Escalate ${countIssues(count)}?`,
            description: 'The admins above you are told about each one.',
            confirmLabel: `Escalate ${countIssues(count)}`,
          },
    );
    if (ok) bulk.mutate(action);
  };

  const autoAssign = useMutation({
    mutationFn: () => adminIssuesApi.autoAssignOpen(100),
    onSuccess: (data) => {
      addToast(
        `Assigned ${data.assigned} of ${data.total_open} open issues (${data.skipped} skipped)`,
        'success',
      );
      invalidate();
    },
    onError: (e) => addToast(getErrorMessage(e, 'Auto-assign failed'), 'error'),
  });

  /* ── Deep link from the SLA dashboard, surveys and duplicates ───────────── */

  // `?issue_id=` opens that issue's sheet, until it is closed. From the loaded page when it is
  // there; otherwise it is fetched on its own, because it used to open only when it happened
  // to be on the current page.
  const isDeepLinkDismissed = Boolean(linkedIssueId) && dismissedLinkedIssueId === linkedIssueId;
  const linkedIssueOnPage = useMemo(
    () => (linkedIssueId ? rows.find((issue) => issue.id === linkedIssueId) ?? null : null),
    [linkedIssueId, rows],
  );
  const linkedIssueQuery = useQuery({
    queryKey: qk.issues.detail(linkedIssueId ?? ''),
    queryFn: ({ signal }) => adminIssuesApi.get(linkedIssueId, { signal }),
    enabled: Boolean(linkedIssueId) && !isDeepLinkDismissed && !issuesQuery.isPending && !linkedIssueOnPage,
  });
  const linkedIssue = linkedIssueOnPage ?? linkedIssueQuery.data ?? null;
  const isLinkedIssueMissing =
    !isDeepLinkDismissed && !linkedIssueOnPage && toApiError(linkedIssueQuery.error).status === 404;
  const linkedIssueError =
    !isDeepLinkDismissed && !linkedIssueOnPage && linkedIssueQuery.error && !isLinkedIssueMissing
      ? linkedIssueQuery.error
      : null;
  const shownIssue = detailIssue ?? (isDeepLinkDismissed ? null : linkedIssue);
  const closeDetail = () => {
    setDetailIssue(null);
    setDismissedLinkedIssueId(linkedIssueId);
  };

  /* ── Columns ────────────────────────────────────────────────────────────── */

  const columns = useMemo(
    () => [
      {
        key: 'description',
        header: 'Issue',
        width: '24rem',
        render: (issue) => (
          <div className="flex min-w-0 items-center gap-3">
            <IssueThumbnail issue={issue} />
            <div className="min-w-0">
              <button
                type="button"
                onClick={() => setDetailIssue(issue)}
                className="block max-w-full truncate rounded-tag text-left font-semibold text-ink hover:text-primary"
              >
                {issue.description || 'Untitled'}
              </button>
              <span className="block truncate text-caption font-normal text-ink-subtle">
                {issue.address || '—'}
              </span>
            </div>
          </div>
        ),
      },
      {
        key: 'issue_type',
        header: 'Type',
        hideBelow: 'md',
        render: (issue) => (
          <span className="text-sm text-ink-muted">
            {getIssueTypeLabel(issue.issue_type) || '—'}
          </span>
        ),
      },
      {
        key: 'ward',
        header: 'Ward',
        hideBelow: 'lg',
        render: (issue) => <span className="text-sm text-ink-muted">{issue.ward || '—'}</span>,
      },
      {
        key: 'status',
        header: 'Status',
        render: (issue) => (
          <span className="flex flex-wrap items-center gap-1">
            <StatusBadge kind="issueStatus" value={issue.status} size="md" />
            {issue.is_sos && <StatusBadge kind="issueFlag" value="sos" />}
            {issue.is_escalated && <StatusBadge kind="issueFlag" value="escalated" />}
            {issue.is_blocked && <StatusBadge kind="issueFlag" value="blocked" />}
            {issue.is_duplicate &&
              (issue.parent_issue_id ? (
                // Opens the original report's sheet, fetched on its own when it is not on this page.
                <Link
                  href={`/dashboard/issues?issue_id=${issue.parent_issue_id}`}
                  title="Open the original report"
                  aria-label="Duplicate: open the original report"
                  className="rounded-full hover:opacity-80"
                >
                  <StatusBadge kind="issueFlag" value="duplicate" />
                </Link>
              ) : (
                <StatusBadge kind="issueFlag" value="duplicate" />
              ))}
          </span>
        ),
      },
      {
        key: 'priority',
        header: 'Priority',
        render: (issue) => <StatusBadge kind="priority" value={issue.priority} size="md" />,
      },
      {
        key: 'created_at',
        header: 'Age',
        align: 'right',
        // The column an operator is really scanning. A date answers "when";
        // triage asks "how long has this been sitting there".
        render: (issue) => (
          <span
            className={`tabular text-sm ${AGE_TONE_CLASS[ageTone(issue.created_at, issue.status)]}`}
            title={issue.created_at}
          >
            {elapsed(issue.created_at)}
          </span>
        ),
      },
      {
        /*
         * The name comes off the row.
         *
         * This column used to be backed by a second query that fetched 200
         * workers and built an id→name map. Two problems, and the API had
         * already solved both: `assigned_worker_name` is a relationship-backed
         * property on `Issue`, so it is on every row already.
         *
         *  - 200 is the endpoint's hard cap, so worker #201 onward rendered a
         *    permanent "…" with nothing saying the list had been truncated.
         *  - It was a whole extra request per session to look up data that had
         *    arrived with the issues.
         */
        key: 'assigned_worker_name',
        header: 'Assigned',
        render: (issue) =>
          issue.assigned_worker_id ? (
            <span className="flex min-w-0 items-center gap-2">
              <Avatar name={issue.assigned_worker_name} size="xs" />
              <span className="truncate text-sm text-ink-muted">{issue.assigned_worker_name ?? '—'}</span>
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <Avatar name={null} size="xs" tone="muted" />
              <span className="text-sm text-ink-subtle">Unassigned</span>
            </span>
          ),
      },
      {
        key: '_actions',
        header: '',
        align: 'right',
        width: '11rem',
        render: (issue) => (
          <div className="flex items-center justify-end gap-1">
            <Button size="sm" variant="secondary" onClick={() => setAssignIssue(issue)}>
              {issue.assigned_worker_id ? 'Reassign' : 'Assign'}
            </Button>
            <IconButton
              icon={ArrowUpCircle}
              label={issue.is_escalated ? 'Already escalated' : 'Escalate issue'}
              size="sm"
              disabled={issue.is_escalated || (escalate.isPending && escalate.variables === issue.id)}
              onClick={async () => {
                const ok = await confirm({
                  title: 'Escalate this issue?',
                  description: issue.description || 'The admins above you are told about it.',
                  confirmLabel: 'Escalate',
                });
                if (ok) escalate.mutate(issue.id);
              }}
            />
            <IconButton
              icon="trash"
              label="Delete issue"
              size="sm"
              tone="danger"
              onClick={async () => {
                const ok = await confirm({
                  title: 'Delete this issue?',
                  description: issue.description,
                  tone: 'danger',
                  confirmLabel: 'Delete',
                });
                if (ok) remove.mutate(issue.id);
              }}
            />
          </div>
        ),
      },
    ],
    [escalate, remove, confirm],
  );

  const statusTab = filters.status || ALL_STATUSES_TAB;

  const hasFilters = Boolean(
    filters.status || filters.priority || filters.flag || filters.search,
  );

  const handleExport = async () => {
    try {
      // The same filters as the list on screen; it used to export everything.
      const csv = await adminIssuesApi.exportCsv(filterParams);
      const url = URL.createObjectURL(csv);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'issues.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      // Was `catch {}` — an export that silently did nothing.
      addToast(getErrorMessage(error, 'Export failed'), 'error');
    }
  };

  return (
    <div className="space-y-4">
      {user && <AdminScopeHeader user={user} locationTree={locationTree} />}

      <PageHeader
        title="Issues"
        count={issuesQuery.isPending ? undefined : total}
        subtitle="Triage, assign and escalate reports in your area"
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              leadingIcon={<Icon name="download" size={16} />}
              onClick={handleExport}
            >
              Export CSV
            </Button>
            <Button
              size="sm"
              leadingIcon={<Sparkles size={16} strokeWidth={2} aria-hidden="true" />}
              isLoading={autoAssign.isPending}
              loadingText="Assigning…"
              onClick={async () => {
                const ok = await confirm({
                  title: 'Auto-assign open issues?',
                  description:
                    'Up to 100 unassigned open issues will be matched to the nearest available worker.',
                  confirmLabel: 'Auto-assign',
                });
                if (ok) autoAssign.mutate();
              }}
            >
              Auto-assign
            </Button>
          </>
        }
      />

      {/* Status as pill tabs. Only the tab in view shows a count, because only its total comes
          back from the server; the other tabs would need a request each to be honest. */}
      <Tabs
        label="Filter by status"
        value={statusTab}
        onChange={(id) =>
          setFilters((f) => ({ ...f, status: id === ALL_STATUSES_TAB ? '' : id }))
        }
        tabs={[
          { id: ALL_STATUSES_TAB, label: 'All' },
          ...STATUSES.map((s) => ({ id: s, label: getIssueStatusLabel(s) })),
        ].map((tab) => ({
          ...tab,
          badge: tab.id === statusTab && !issuesQuery.isPending ? total.toLocaleString() : undefined,
        }))}
      />

      <Toolbar>
        <SearchInput
          value={filters.search}
          onChange={(v) => setFilters((f) => ({ ...f, search: v }))}
          placeholder="Search by description, ID or street"
          width="min-w-56 flex-1"
        />
        <FilterSelect
          value={filters.priority}
          onChange={(v) => setFilters((f) => ({ ...f, priority: v }))}
          options={PRIORITIES}
          placeholder="All priorities"
          label="Filter by priority"
        />
        <FilterSelect
          value={filters.flag}
          onChange={(v) => setFilters((f) => ({ ...f, flag: v }))}
          options={FLAGS}
          placeholder="Escalated / blocked"
          label="Filter by flag"
        />
        {hasFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setFilters({ status: '', priority: '', flag: '', search: '' })}
          >
            Reset
          </Button>
        )}

      </Toolbar>

      <Toolbar.Selection count={selectedIds.length} onClear={() => setSelectedIds([])}>
        <Button
          size="sm"
          variant="secondary"
          isLoading={bulk.isPending && bulk.variables === 'close'}
          onClick={() => confirmBulk('close')}
        >
          Close
        </Button>
        <Button
          size="sm"
          variant="secondary"
          isLoading={bulk.isPending && bulk.variables === 'escalate'}
          onClick={() => confirmBulk('escalate')}
        >
          Escalate
        </Button>
      </Toolbar.Selection>

      {(isLinkedIssueMissing || linkedIssueError) && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-card border border-warning/30 bg-warning-soft px-4 py-3 text-sm text-ink"
        >
          <span>
            {isLinkedIssueMissing
              ? 'That issue was not found, or it is outside your area.'
              : getErrorMessage(linkedIssueError, 'Could not open that issue.')}
          </span>
          <Button size="sm" variant="ghost" onClick={() => setDismissedLinkedIssueId(linkedIssueId)}>
            Dismiss
          </Button>
        </div>
      )}

      <TabPanel id={statusTab} value={statusTab}>
        <Card flush>
          <DataTable
            rows={rows}
            columns={columns}
            getRowId={(issue) => issue.id}
            caption="Issues in your area"
            density="sm"
            loading={issuesQuery.isPending}
            error={issuesQuery.error}
            onRetry={issuesQuery.refetch}
            skeletonRows={Math.min(paged.pageSize, 10)}
            selectable
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            onRowClick={setDetailIssue}
            maxHeight="70vh"
            /* `/admin/issues` accepts no `sort` parameter. Rendering sort arrows
               would reorder the 20 rows on this page while reading as a sort of
               all {total} — see the invariant in DataTable. */
            sortMode="none"
            pagination={paged.paginationProps(total)}
            empty={
              <EmptyState
                size="sm"
                icon="search"
                title={hasFilters ? 'No issues match these filters' : 'No issues yet'}
                description={
                  hasFilters
                    ? 'Try widening the status or priority filter.'
                    : 'Reports submitted by citizens in your jurisdiction will appear here.'
                }
                action={
                  hasFilters ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setFilters({ status: '', priority: '', flag: '', search: '' })}
                    >
                      Clear filters
                    </Button>
                  ) : undefined
                }
              />
            }
          />
        </Card>
      </TabPanel>

      <AssignModal
        open={Boolean(assignIssue)}
        issue={assignIssue}
        onClose={() => setAssignIssue(null)}
        onAssigned={invalidate}
      />

      <IssueDetailSheet
        open={Boolean(shownIssue)}
        issue={shownIssue}
        workerName={shownIssue?.assigned_worker_name ?? undefined}
        onClose={closeDetail}
        onAssign={(issue) => {
          closeDetail();
          setAssignIssue(issue);
        }}
      />
    </div>
  );
}
