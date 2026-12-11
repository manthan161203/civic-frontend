'use client';

import { useCallback, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { adminWorkersApi } from '@/features/adminWorkers/adminWorkers.api';
import { qk } from '@/api/queryKeys';
import { getErrorMessage } from '@civic/api-client';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { formatDate, humanise } from '@civic/domain';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { usePagedList } from '@/hooks/usePagedList';
import { useWardOptions } from '@/hooks/useWardOptions';

import AdminScopeHeader from '@/components/AdminScopeHeader';
import PageHeader from '@/components/ui/PageHeader';
import Card from '@/components/ui/Card';
import DataTable from '@/components/ui/DataTable';
import Button from '@/components/ui/Button';
import Tabs from '@/components/ui/Tabs';
import Avatar from '@/components/ui/Avatar';
import Icon from '@/components/ui/Icon';
import Pagination from '@/components/ui/Pagination';
import SegmentedControl from '@/components/ui/SegmentedControl';
import Skeleton from '@/components/ui/Skeleton';
import { ErrorPanel } from '@/components/ui/AsyncBoundary';
import EmptyState from '@/components/ui/EmptyState';
import Toolbar, { SearchInput, FilterSelect } from '@/components/ui/Toolbar';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import { useConfirm } from '@/components/ui/ConfirmDialog';

import WorkerFormModal from './WorkerFormModal';
import TemporaryPasswordNotice from './TemporaryPasswordNotice';
import WorkerReportModal from './WorkerReportModal';
import WorkerMapTab from './WorkerMapTab';
import LeaderboardTab from './LeaderboardTab';

/**
 * Workers.
 *
 * ── The bug that mattered ────────────────────────────────────────────────────
 *
 * The tab labelled **"Invited Workers" listed deactivated workers.** It was
 * built on `is_active=false`, which is a different population entirely — and
 * because the "Resend invite" button only renders for `must_change_password &&
 * is_active`, that tab could never show the one action it existed for. Someone
 * whose invitation email bounced was invisible on the screen meant to find them,
 * and the only recovery was to delete and recreate the account.
 *
 * `GET /admin/workers` now takes `pending_invite`, which asks the real question:
 * invited and never signed in. An invited worker stays inactive until that
 * first sign-in, so they are in neither the default (active) list nor the
 * Deactivated filter; this tab is the one place they appear, with Resend.
 *
 * Also fixed here:
 *
 *  - **Search fired a request per keystroke.** No debounce, and `setSearch` also
 *    reset the page, so typing "patel" issued five paginated requests.
 *  - **`catch {}` twice inside one loader**, so a failed worker list and a
 *    failed location tree both rendered as an empty table.
 *  - **`GET /locations/tree` re-ran on every page change**, because it was
 *    nested inside the list loader. It is the whole hierarchy and it changes
 *    about never; it is a cached query now, shared with both forms.
 *  - **`load` omitted `showInactive` from its dependencies.** Harmless only
 *    because the two tabs were separate mounts — the kind of latent bug that
 *    surfaces the moment someone makes the tabs share a component.
 */

const STATUS_FILTERS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Deactivated' },
];

const TABS = [
  { id: 'list', label: 'Workers' },
  { id: 'invited', label: 'Awaiting first sign-in' },
  { id: 'map', label: 'Live map' },
  { id: 'leaderboard', label: 'Leaderboard' },
];

const PRESENCE_FILTERS = [
  { value: 'any', label: 'Anyone' },
  { value: 'online', label: 'Online now' },
];

const LAYOUTS = [
  { value: 'cards', label: 'Cards' },
  { value: 'table', label: 'Table' },
];

/**
 * The worker's ward by name: from the location tree, else the name stored on the account
 * (an invitee's ward is named there too), else null.
 */
function wardNameOf(worker, wardNames) {
  if (!worker.ward_id) return null;
  return wardNames[worker.ward_id] ?? worker.ward ?? 'Unknown ward';
}

/**
 * Presence for the avatar dot and the card: online and free, online but busy, or offline.
 * Availability only means something while the worker is online.
 */
function presenceOf(worker) {
  if (!worker.is_online) return 'offline';
  return worker.is_available === false ? 'busy' : 'online';
}

const PRESENCE_LABELS = { online: 'Online', busy: 'Busy', offline: 'Offline' };

/** One figure in a card's three-up row. */
function MiniStat({ label, value, tone = 'text-ink' }) {
  return (
    <div className="min-w-0 rounded-control bg-surface-alt px-2 py-2 text-center">
      <p className={`truncate text-sm font-bold ${tone}`}>{value}</p>
      <p className="text-[11px] text-ink-subtle">{label}</p>
    </div>
  );
}

/**
 * A worker as a card: who, where, and three facts the list endpoint actually returns
 * (presence, account state, when they joined). Performance figures live in the report, which
 * the name opens, and on the Leaderboard tab; the list does not carry them.
 */
function WorkerCard({ worker, wardName, onOpenReport, onEdit, onToggleActive, isToggling }) {
  const presence = presenceOf(worker);
  return (
    <li className="flex flex-col rounded-card border border-border bg-surface p-5 shadow-elevation-1 transition-shadow duration-[var(--duration-short-4)] hover:shadow-elevation-2">
      <div className="flex items-center gap-3">
        <Avatar
          name={worker.name}
          size="lg"
          tone={worker.is_active ? 'brand' : 'muted'}
          status={worker.is_active ? presence : undefined}
        />
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onOpenReport(worker)}
            className="block max-w-full truncate rounded-tag text-left text-base font-bold text-ink hover:text-primary hover:underline"
          >
            {worker.name || 'Unnamed'}
          </button>
          <p className="truncate text-sm text-ink-subtle">
            {[wardName ?? 'No ward', worker.department && humanise(worker.department)]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
      </div>

      {(!worker.is_active || worker.must_change_password) && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {!worker.is_active && <Badge tone="neutral">Deactivated</Badge>}
          {worker.must_change_password && worker.is_active && <Badge tone="warning">Not signed in</Badge>}
        </div>
      )}

      <div className="mt-4 grid grid-cols-3 gap-2">
        <MiniStat
          label="Now"
          value={PRESENCE_LABELS[presence]}
          tone={presence === 'online' ? 'text-success' : presence === 'busy' ? 'text-warning' : 'text-ink-muted'}
        />
        <MiniStat label="Account" value={worker.is_active ? 'Active' : 'Off'} />
        <MiniStat label="Joined" value={formatDate(worker.created_at, 'en-IN', { day: undefined, month: 'short', year: 'numeric' })} />
      </div>

      <div className="mt-4 flex items-center justify-end gap-1.5 border-t border-divider pt-3">
        <Button size="sm" variant="ghost" onClick={() => onOpenReport(worker)}>
          Report
        </Button>
        <Button size="sm" variant="ghost" onClick={() => onEdit(worker)}>
          Edit
        </Button>
        <Button
          size="sm"
          variant="ghost"
          tone={worker.is_active ? 'danger' : undefined}
          isLoading={isToggling}
          onClick={() => onToggleActive(worker)}
        >
          {worker.is_active ? 'Deactivate' : 'Reactivate'}
        </Button>
      </div>
    </li>
  );
}

/** The card grid's loading shape: the same size as the cards that replace it. */
function WorkerCardsSkeleton({ count }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <li key={index} className="rounded-card border border-border bg-surface p-5">
          <div className="flex items-center gap-3">
            <Skeleton width={48} height={48} />
            <div className="flex-1 space-y-2">
              <Skeleton width="60%" height={14} />
              <Skeleton width="40%" height={12} />
            </div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[0, 1, 2].map((cell) => (
              <Skeleton key={cell} height={44} />
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * The worker table.
 *
 * @param {{ mode: 'list' | 'invited' }} props
 *   `invited` is not a filter on top of `list` — it asks the backend a different
 *   question and shows a different action set.
 */
function WorkerList({ mode }) {
  const { user } = useAuthStore();
  const addToast = useUiStore((s) => s.addToast);
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const { wardNames, tree } = useWardOptions();

  const [searchInput, setSearchInput] = useState('');
  const [status, setStatus] = useState('active');
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [layout, setLayout] = useState('cards');
  const [formWorker, setFormWorker] = useState(null); // a worker, or 'new'
  const [reportWorker, setReportWorker] = useState(null);
  const [unsentInvitation, setUnsentInvitation] = useState(null);

  const invited = mode === 'invited';
  const search = useDebouncedValue(searchInput, 350);

  const paged = usePagedList({
    initialPageSize: 20,
    resetOn: [search, status, onlineOnly, mode],
  });

  const listParams = useMemo(
    () => ({
      ...paged.params,
      ...(search && { search }),
      ...(onlineOnly && { is_online: true }),
      ...(invited ? { pending_invite: true } : { is_active: status === 'active' }),
    }),
    [paged.params, search, onlineOnly, invited, status],
  );

  const workersQuery = useQuery({
    queryKey: qk.workers.list(listParams),
    queryFn: ({ signal }) => adminWorkersApi.list(listParams, { signal }),
  });

  const rows = useMemo(() => workersQuery.data?.items ?? [], [workersQuery.data]);
  const total = workersQuery.data?.total ?? 0;

  const setActive = useMutation({
    mutationFn: ({ id, isActive }) =>
      isActive ? adminWorkersApi.deactivate(id) : adminWorkersApi.reactivate(id),
    onSuccess: (_r, { isActive }) => {
      addToast(isActive ? 'Worker deactivated' : 'Worker reactivated', 'success');
      queryClient.invalidateQueries({ queryKey: qk.workers.all });
    },
    onError: (e) => addToast(getErrorMessage(e, 'Could not update this worker'), 'error'),
  });

  const askToggleActive = useCallback(
    async (w) => {
      const ok = await confirm({
        title: w.is_active
          ? `Deactivate ${w.name || 'this worker'}?`
          : `Reactivate ${w.name || 'this worker'}?`,
        description: w.is_active
          ? 'They stop receiving new assignments immediately. Tasks already assigned to them stay assigned — reassign those separately.'
          : 'They can sign in and receive assignments again.',
        tone: w.is_active ? 'danger' : 'primary',
        confirmLabel: w.is_active ? 'Deactivate' : 'Reactivate',
      });
      if (ok) setActive.mutate({ id: w.id, isActive: w.is_active });
    },
    [confirm, setActive],
  );

  /*
   * Re-send a worker's invitation.
   *
   * `POST /api/v1/admin/workers/{id}/invitation` existed on the backend the
   * whole time with nothing calling it, so a bounced or expired invitation left
   * the account permanently unreachable.
   */
  const resend = useMutation({
    mutationFn: (id) => adminWorkersApi.resendInvitation(id),
    onSuccess: (data, id) => {
      const worker = rows.find((w) => w.id === id);
      if (data.invitation_email_sent) {
        addToast(`Invitation re-sent to ${worker?.email || worker?.name || 'the worker'}.`, 'success', 6000);
      } else {
        setUnsentInvitation(data);
      }
      queryClient.invalidateQueries({ queryKey: qk.workers.all });
    },
    onError: (e) => addToast(getErrorMessage(e, 'Could not re-send the invitation'), 'error'),
  });

  const columns = useMemo(() => {
    const base = [
      {
        key: 'name',
        header: 'Worker',
        render: (w) => (
          <span className="flex items-center gap-3">
            <Avatar
              name={w.name}
              size="sm"
              tone={w.is_active ? 'brand' : 'muted'}
              status={w.is_active ? presenceOf(w) : undefined}
            />
            <span className="min-w-0">
              {/* A text link, not a pill: the name opens the worker's report. */}
              <button
                type="button"
                onClick={() => setReportWorker(w)}
                className="block max-w-full truncate rounded-tag text-left font-semibold text-ink hover:text-primary hover:underline"
              >
                {w.name || 'Unnamed'}
              </button>
              <span className="tabular block truncate text-caption text-ink-subtle">{w.phone}</span>
            </span>
          </span>
        ),
      },
      {
        key: 'ward_id',
        header: 'Ward',
        hideBelow: 'md',
        render: (w) =>
          w.ward_id ? (
            <span className="text-xs text-ink-muted">{wardNameOf(w, wardNames)}</span>
          ) : (
            // Not cosmetic: auto-assignment matches on ward, so a blank here
            // means this worker is only ever reachable by manual assignment.
            <span className="text-xs text-warning-strong">Unassigned</span>
          ),
      },
      {
        key: 'department',
        header: 'Dept.',
        hideBelow: 'md',
        width: '8rem',
        render: (w) =>
          w.department ? (
            <span className="text-xs capitalize text-ink-muted">{w.department}</span>
          ) : (
            <span className="text-xs text-ink-subtle">—</span>
          ),
      },
    ];

    if (invited) {
      base.push(
        {
          key: 'email',
          header: 'Invitation sent to',
          render: (w) => (
            <span className="truncate text-xs text-ink-muted" title={w.email}>
              {w.email || <span className="text-warning-strong">No address on file</span>}
            </span>
          ),
        },
        {
          key: 'created_at',
          header: 'Invited',
          align: 'right',
          hideBelow: 'md',
          width: '7rem',
          render: (w) => (
            <span className="tabular text-xs text-ink-muted">{formatDate(w.created_at)}</span>
          ),
        },
        {
          key: '_actions',
          header: '',
          align: 'right',
          width: '10rem',
          render: (w) => (
            <Button
              size="sm"
              variant="secondary"
              isLoading={resend.isPending && resend.variables === w.id}
              loadingText="Sending…"
              onClick={async () => {
                const ok = await confirm({
                  title: 'Re-send the invitation?',
                  description: `A new sign-in link goes to ${w.email || w.name}. Any earlier link stops working immediately.`,
                  confirmLabel: 'Re-send',
                });
                if (ok) resend.mutate(w.id);
              }}
            >
              Resend invite
            </Button>
          ),
        },
      );
      return base;
    }

    base.push(
      {
        key: 'is_online',
        header: 'Presence',
        width: '7rem',
        render: (w) => <StatusBadge kind="presence" value={w.is_online ? 'online' : 'offline'} />,
      },
      {
        key: 'is_active',
        header: 'Account',
        width: '9rem',
        render: (w) => (
          <span className="flex flex-wrap gap-1">
            {/* Whether the account may sign in; presence has its own column. */}
            <StatusBadge kind="accountStatus" value={w.is_active ? 'active' : 'deactivated'} />
            {/* Surfaced on the main list too, so an outstanding invitation is
                visible without switching tabs. */}
            {w.must_change_password && w.is_active && <Badge tone="warning">Not signed in</Badge>}
          </span>
        ),
      },
      {
        key: 'created_at',
        header: 'Joined',
        align: 'right',
        hideBelow: 'lg',
        width: '7rem',
        render: (w) => (
          <span className="tabular text-xs text-ink-muted">{formatDate(w.created_at)}</span>
        ),
      },
      {
        key: '_actions',
        header: '',
        align: 'right',
        width: '13rem',
        render: (w) => (
          <div className="flex justify-end gap-1.5">
            <Button size="sm" variant="ghost" onClick={() => setFormWorker(w)}>
              Edit
            </Button>
            <Button
              size="sm"
              variant="ghost"
              tone={w.is_active ? 'danger' : undefined}
              isLoading={setActive.isPending && setActive.variables?.id === w.id}
              onClick={() => askToggleActive(w)}
            >
              {w.is_active ? 'Deactivate' : 'Reactivate'}
            </Button>
          </div>
        ),
      },
    );

    return base;
  }, [askToggleActive, confirm, invited, resend, setActive, wardNames]);

  const isFiltered = Boolean(search || onlineOnly || (!invited && status !== 'active'));
  const showCards = !invited && layout === 'cards';

  const emptyState = (
    invited ? (
      <EmptyState
        size="sm"
        icon="checkCircle"
        title="Everyone has signed in"
        description="Workers appear here between being invited and their first sign-in."
      />
    ) : (
      <EmptyState
        size="sm"
        icon="users"
        title={
          isFiltered
            ? 'No workers match these filters'
            : status === 'inactive'
              ? 'No deactivated workers'
              : 'No workers yet'
        }
        description={
          isFiltered
            ? 'Try a different search, or clear the filters.'
            : status === 'inactive'
              ? 'Workers you deactivate appear here. Invitations not yet used are under Awaiting first sign-in.'
              : 'Workers appear here after their first sign-in. Invitations not yet used are under Awaiting first sign-in.'
        }
        action={
          isFiltered ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setSearchInput('');
                setStatus('active');
                setOnlineOnly(false);
              }}
            >
              Clear filters
            </Button>
          ) : (
            <Button size="sm" onClick={() => setFormWorker('new')}>
              Add the first worker
            </Button>
          )
        }
      />
    )
  );

  return (
    <div className="space-y-4">
      {user && <AdminScopeHeader user={user} locationTree={tree} />}

      <Toolbar>
        <SearchInput
          value={searchInput}
          onChange={setSearchInput}
          placeholder="Search by name or phone…"
        />

        {!invited && (
          <>
            <FilterSelect
              value={status}
              onChange={setStatus}
              options={STATUS_FILTERS}
              placeholder="Any status"
              label="Account status"
            />
            <SegmentedControl
              label="Presence"
              options={PRESENCE_FILTERS}
              value={onlineOnly ? 'online' : 'any'}
              onChange={(value) => setOnlineOnly(value === 'online')}
            />
          </>
        )}

        <div className="flex-1" />

        {isFiltered && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearchInput('');
              setStatus('active');
              setOnlineOnly(false);
            }}
          >
            Clear
          </Button>
        )}

        {!invited && (
          <SegmentedControl label="Layout" options={LAYOUTS} value={layout} onChange={setLayout} />
        )}

        <Button onClick={() => setFormWorker('new')} leadingIcon={<Icon name="plus" size={16} strokeWidth={2} />}>
          Invite worker
        </Button>
      </Toolbar>

      {showCards ? (
        workersQuery.error ? (
          <ErrorPanel error={workersQuery.error} onRetry={workersQuery.refetch} />
        ) : workersQuery.isPending ? (
          <WorkerCardsSkeleton count={6} />
        ) : rows.length === 0 ? (
          <Card>{emptyState}</Card>
        ) : (
          <div className="space-y-3">
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {rows.map((w) => (
                <WorkerCard
                  key={w.id}
                  worker={w}
                  wardName={wardNameOf(w, wardNames)}
                  onOpenReport={setReportWorker}
                  onEdit={setFormWorker}
                  onToggleActive={askToggleActive}
                  isToggling={setActive.isPending && setActive.variables?.id === w.id}
                />
              ))}
            </ul>
            <Card flush>
              <Pagination {...paged.paginationProps(total)} />
            </Card>
          </div>
        )
      ) : (
        <Card flush>
          <DataTable
            rows={rows}
            columns={columns}
            getRowId={(w) => w.id}
            caption={invited ? 'Workers awaiting first sign-in' : 'Workers'}
            density="sm"
            loading={workersQuery.isPending}
            error={workersQuery.error}
            onRetry={workersQuery.refetch}
            skeletonRows={Math.min(paged.pageSize, 8)}
            pagination={paged.paginationProps(total)}
            empty={emptyState}
          />
        </Card>
      )}

      {/* Keyed on the worker so switching straight from one Edit to another
          rebuilds the form rather than keeping the first worker's values. */}
      {formWorker && (
        <WorkerFormModal
          key={formWorker === 'new' ? 'new' : formWorker.id}
          open
          worker={formWorker === 'new' ? null : formWorker}
          onClose={() => setFormWorker(null)}
          onInvitationNotSent={setUnsentInvitation}
        />
      )}

      <TemporaryPasswordNotice invitation={unsentInvitation} onClose={() => setUnsentInvitation(null)} />

      {reportWorker && (
        <WorkerReportModal worker={reportWorker} onClose={() => setReportWorker(null)} />
      )}
    </div>
  );
}

export default function WorkersPage() {
  const [tab, setTab] = useState('list');

  return (
    <div className="space-y-4">
      <PageHeader
        title="Workers"
        subtitle="Field staff in your jurisdiction — accounts, positions and performance"
      />

      <Tabs tabs={TABS} value={tab} onChange={setTab} label="Worker views" />

      {tab === 'list' && <WorkerList mode="list" />}
      {tab === 'invited' && <WorkerList mode="invited" />}
      {tab === 'map' && <WorkerMapTab />}
      {tab === 'leaderboard' && <LeaderboardTab />}
    </div>
  );
}
