'use client';

import { useEffect, useMemo, useState } from 'react';
import { FormProvider } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { adminOversightApi } from '@/features/adminOversight/adminOversight.api';
import { adminPeopleApi } from '@/features/adminPeople/adminPeople.api';
import { parseScopeLevel, toPlainOverrideError } from '@/features/adminOversight/overrides.utils';
import { getErrorMessage } from '@civic/api-client';
import { qk } from '@/api/queryKeys';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { useApiForm } from '@/hooks/useApiForm';
import { usePagedList } from '@/hooks/usePagedList';
import { formatDateTime, getRoleLabel } from '@civic/domain';
import { Plus } from 'lucide-react';

import PageHeader from '@/components/ui/PageHeader';
import Card from '@/components/ui/Card';
import DataTable from '@/components/ui/DataTable';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Tabs from '@/components/ui/Tabs';
import Avatar from '@/components/ui/Avatar';
import EmptyState from '@/components/ui/EmptyState';
import Badge, { StatusBadge } from '@/components/ui/Badge';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import { TextField, TextAreaField, FormError } from '@/components/ui/form';
import PlacePicker from '@/components/ui/PlacePicker';
import SearchPicker from '@/components/ui/SearchPicker';
import SegmentedControl from '@/components/ui/SegmentedControl';
import { EMPTY_PLACE, findPlaceId } from '@/components/ui/placePicker.utils';

/**
 * Cross-scope access overrides.
 *
 * **The reason this screen was on the list: neither tab could reach page 2.**
 * Both requests sent `page`, both endpoints return `total`, and the response's
 * `total` was thrown away — there were no pagination controls at all. A super
 * admin auditing override usage saw the twenty most recent grants and had no
 * indication anything else existed. On the audit tab, which is the record of who
 * used elevated access and why, that is the difference between an audit trail
 * and a sample of one.
 *
 * Both tabs now hold their own page state, so switching tabs does not drag the
 * audit log to whatever page the active list happened to be on.
 *
 * Also fixed: both loaders read `res.data?.messages || res.data?.items`, where
 * `messages` is a leftover from the admin-messages screen this was copied from.
 * It resolved to `items` by luck.
 */

const SCOPE_LEVELS = [
  { value: 'district', label: 'District' },
  { value: 'taluka', label: 'Taluka' },
  { value: 'ward', label: 'Ward' },
];

const ADMIN_ROLE_FILTERS = [
  { value: '', label: 'All' },
  { value: 'district_admin', label: 'District' },
  { value: 'taluka_admin', label: 'Taluka' },
  { value: 'ward_admin', label: 'Ward' },
];

// The admin list has no text search on the server, so the picker filters a page of this size,
// narrowed first by role.
const ADMIN_PICKER_PAGE_SIZE = 100;

const TABS = [
  { id: 'active', label: 'Active grants' },
  { id: 'audit', label: 'Audit log' },
];

/** The level and the place's name; the id only when the place has since been deleted. */
function ScopeCell({ level, name }) {
  if (!level) return <span className="text-ink-subtle">—</span>;
  return (
    <span className="flex items-center gap-1.5">
      <Badge tone="primary">{level}</Badge>
      <span className="text-sm text-ink">{name || 'A place that no longer exists'}</span>
    </span>
  );
}

function GrantOverrideModal({ open, onClose }) {
  const user = useAuthStore((state) => state.user);
  const addToast = useUiStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const [adminRole, setAdminRole] = useState('');
  const [adminQuery, setAdminQuery] = useState('');
  const adminsQuery = useQuery({
    queryKey: qk.admins.list({ role: adminRole, page: 1, size: ADMIN_PICKER_PAGE_SIZE, purpose: 'picker' }),
    queryFn: ({ signal }) =>
      adminPeopleApi.listAdmins(
        { role: adminRole || undefined, page: 1, size: ADMIN_PICKER_PAGE_SIZE },
        { signal },
      ),
    enabled: open,
    staleTime: 60_000,
  });
  const admins = adminsQuery.data?.items ?? [];
  const adminOptions = admins
    .filter((admin) => {
      const needle = adminQuery.trim().toLowerCase();
      return !needle || `${admin.name ?? ''} ${getRoleLabel(admin.role)}`.toLowerCase().includes(needle);
    })
    .map((admin) => ({ value: admin.id, label: `${admin.name || 'Unnamed admin'} · ${getRoleLabel(admin.role)}` }));

  const [place, setPlace] = useState(EMPTY_PLACE);

  const form = useApiForm({
    defaultValues: {
      target_admin_id: '',
      scope_level: 'ward',
      target_scope_id: '',
      reason: '',
      duration_minutes: '',
    },
    onSubmit: async (values) => {
      try {
        return await adminOversightApi.grantOverride({
          ...values,
          // An empty string is not "no limit" to the backend, it is a validation
          // error. Null is the documented way to say permanent.
          duration_minutes: values.duration_minutes ? Number(values.duration_minutes) : null,
        });
      } catch (error) {
        // The server's validator wording ("Input should be a valid UUID…") becomes plain words.
        throw toPlainOverrideError(error);
      }
    },
    onSuccess: () => {
      addToast('Override granted', 'success');
      queryClient.invalidateQueries({ queryKey: ['admin', 'overrides'] });
      form.reset();
      setPlace(EMPTY_PLACE);
      setAdminQuery('');
      onClose();
    },
  });

  // The admin and the place come from pickers, so their form values are set by hand.
  const { register, setValue, formState } = form;
  useEffect(() => {
    register('target_admin_id', { required: 'Pick the admin from the list.' });
    register('target_scope_id', { required: 'Pick the place to open up from the lists.' });
  }, [register]);
  const scopeLevel = form.watch('scope_level');
  const targetAdminId = form.watch('target_admin_id');

  const choosePlace = (nextPlace, level = scopeLevel) => {
    setPlace(nextPlace);
    setValue('target_scope_id', findPlaceId(nextPlace, level), { shouldValidate: formState.isSubmitted });
  };

  const reason = form.watch('reason') ?? '';

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon="overrides"
      title="Grant override access"
      description="Gives one admin temporary access outside their own jurisdiction. Every use is recorded in the audit log."
      size="md"
      dismissible={!form.formState.isSubmitting}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={form.formState.isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="grant-override-form"
            isLoading={form.formState.isSubmitting}
            loadingText="Granting…"
          >
            Grant access
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <form id="grant-override-form" onSubmit={form.submit} className="space-y-4" noValidate>
          <FormError message={form.serverError} />

          <div className="space-y-2">
            <SegmentedControl
              label="Admin's level"
              size="sm"
              options={ADMIN_ROLE_FILTERS}
              value={adminRole}
              onChange={setAdminRole}
            />
            <SearchPicker
              label="Admin"
              query={adminQuery}
              onQueryChange={setAdminQuery}
              options={adminOptions}
              value={targetAdminId}
              onChange={(adminId) =>
                setValue('target_admin_id', adminId, { shouldValidate: formState.isSubmitted })
              }
              isLoading={adminsQuery.isPending}
              searchPlaceholder="Type part of a name"
              placeholder="Select an admin"
              hint={
                (adminsQuery.data?.total ?? 0) > ADMIN_PICKER_PAGE_SIZE
                  ? `Showing the first ${ADMIN_PICKER_PAGE_SIZE}; pick a level above to narrow the list.`
                  : undefined
              }
              error={
                formState.errors.target_admin_id?.message ??
                (adminsQuery.error ? getErrorMessage(adminsQuery.error, 'Could not load the admins.') : undefined)
              }
              required
            />
          </div>

          <fieldset className="space-y-3 rounded-card border border-border p-4">
            <legend className="px-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-ink-subtle">
              Place to open up
            </legend>
            <SegmentedControl
              label="Scope level"
              size="sm"
              options={SCOPE_LEVELS}
              value={scopeLevel}
              onChange={(level) => {
                setValue('scope_level', level);
                // The place keeps its upper levels; the id sent is the one at the new level.
                choosePlace(place, level);
              }}
            />
            <PlacePicker
              level={scopeLevel}
              scope={user}
              value={place}
              onChange={(nextPlace) => choosePlace(nextPlace)}
              required
              errors={{ [scopeLevel]: formState.errors.target_scope_id?.message }}
            />
          </fieldset>

          <TextAreaField
            name="reason"
            label="Reason"
            rows={3}
            hint={`${reason.length}/500 — this is what appears in the audit log.`}
            rules={{
              required: 'A reason is required',
              maxLength: { value: 500, message: 'Keep the reason under 500 characters' },
            }}
          />

          <TextField
            name="duration_minutes"
            label="Duration (minutes)"
            type="number"
            min="1"
            hint="Leave blank to grant permanent access."
            rules={{
              min: { value: 1, message: 'Use at least one minute, or leave it blank' },
            }}
          />
        </form>
      </FormProvider>
    </Modal>
  );
}

export default function AdminOverridesPage() {
  const { user } = useAuthStore();
  const addToast = useUiStore((s) => s.addToast);
  const confirm = useConfirm();
  const queryClient = useQueryClient();

  const [tab, setTab] = useState('active');
  const [showGrant, setShowGrant] = useState(false);

  const isSuperAdmin = user?.role === 'admin';

  // One per tab. Sharing a single `page` meant switching to the audit log
  // landed you on its page 4 because that is where the grants list was.
  const activePaged = usePagedList({ initialPageSize: 20 });
  const auditPaged = usePagedList({ initialPageSize: 50 });

  const activeQuery = useQuery({
    queryKey: ['admin', 'overrides', 'active', activePaged.page, activePaged.pageSize],
    queryFn: ({ signal }) =>
      adminOversightApi.listOverrides(activePaged.page, activePaged.pageSize, { signal }),
    enabled: tab === 'active',
  });

  const auditQuery = useQuery({
    queryKey: ['admin', 'overrides', 'audit', auditPaged.page, auditPaged.pageSize],
    queryFn: ({ signal }) =>
      adminOversightApi.listOverrideAudit(auditPaged.page, auditPaged.pageSize, { signal }),
    enabled: tab === 'audit',
  });

  const revoke = useMutation({
    mutationFn: (id) => adminOversightApi.revokeOverride(id),
    onSuccess: () => {
      addToast('Override revoked', 'success');
      queryClient.invalidateQueries({ queryKey: ['admin', 'overrides'] });
    },
    onError: (e) => addToast(getErrorMessage(e, 'Could not revoke this override'), 'error'),
  });

  const activeColumns = useMemo(
    () => [
      {
        key: 'admin_name',
        header: 'Admin',
        render: (o) => (
          <span className="flex items-center gap-2.5">
            <Avatar name={o.admin_name || 'Unknown'} size="xs" />
            <span className="font-semibold text-ink">{o.admin_name || 'Unknown'}</span>
          </span>
        ),
      },
      {
        key: 'target_scope',
        header: 'Scope',
        render: (o) => <ScopeCell level={o.scope_level} name={o.target_scope_name} />,
      },
      {
        key: 'reason',
        header: 'Reason',
        render: (o) => (
          <span className="line-clamp-2 max-w-sm text-ink-muted" title={o.reason}>
            {o.reason || '—'}
          </span>
        ),
      },
      {
        key: 'override_until',
        header: 'Expires',
        hideBelow: 'md',
        width: '11rem',
        render: (o) =>
          o.override_until ? (
            <span className="tabular text-xs text-ink-muted">
              {formatDateTime(o.override_until)}
            </span>
          ) : (
            // Permanent cross-scope access is the state worth noticing on this
            // screen, so it is a badge rather than the word "Never" in grey.
            <Badge tone="warning">Permanent</Badge>
          ),
      },
      ...(isSuperAdmin
        ? [
            {
              key: '_actions',
              header: '',
              align: 'right',
              width: '7rem',
              render: (o) => (
                <Button
                  size="sm"
                  variant="ghost"
                  tone="danger"
                  isLoading={revoke.isPending && revoke.variables === o.id}
                  onClick={async () => {
                    const ok = await confirm({
                      title: `Revoke ${o.admin_name || 'this admin'}’s override?`,
                      description:
                        'Access outside their own jurisdiction stops immediately. The audit log keeps the record of what they did while it was active.',
                      tone: 'danger',
                      confirmLabel: 'Revoke',
                    });
                    if (ok) revoke.mutate(o.id);
                  }}
                >
                  Revoke
                </Button>
              ),
            },
          ]
        : []),
    ],
    [confirm, isSuperAdmin, revoke],
  );

  const auditColumns = useMemo(
    () => [
      {
        key: 'admin_name',
        header: 'Admin',
        render: (e) => (
          <span className="flex items-center gap-2.5">
            <Avatar name={e.admin_name || 'Unknown'} size="xs" />
            <span className="font-semibold text-ink">{e.admin_name || 'Unknown admin'}</span>
          </span>
        ),
      },
      {
        key: 'admin_role',
        header: 'Role',
        width: '9rem',
        render: (e) => <StatusBadge kind="adminRole" value={e.admin_role} />,
      },
      {
        key: 'target_scope',
        header: 'Scope',
        render: (e) => <ScopeCell level={parseScopeLevel(e.target_scope)} name={e.target_scope_name} />,
      },
      {
        key: 'accessed_resource_type',
        header: 'Resource',
        hideBelow: 'md',
        render: (e) => <span className="text-ink-muted">{e.accessed_resource_type || '—'}</span>,
      },
      {
        key: 'reason',
        header: 'Reason',
        hideBelow: 'lg',
        render: (e) => (
          <span className="line-clamp-2 max-w-xs text-ink-muted" title={e.reason}>
            {e.reason || '—'}
          </span>
        ),
      },
      {
        key: 'created_at',
        header: 'When',
        align: 'right',
        width: '11rem',
        render: (e) => (
          <span className="tabular text-xs text-ink-muted">{formatDateTime(e.created_at)}</span>
        ),
      },
    ],
    [],
  );

  const activeTotal = activeQuery.data?.total ?? 0;
  const auditTotal = auditQuery.data?.total ?? 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Admin overrides"
        subtitle="Temporary access outside an admin’s own area, and the record of how it was used."
        actions={
          isSuperAdmin && (
            <Button leadingIcon={<Plus size={16} strokeWidth={2} aria-hidden="true" />} onClick={() => setShowGrant(true)}>
              Grant override
            </Button>
          )
        }
      />

      <Tabs tabs={TABS} value={tab} onChange={setTab} label="Override views" />

      {tab === 'active' ? (
        <Card flush>
          <DataTable
            rows={activeQuery.data?.items ?? []}
            columns={activeColumns}
            getRowId={(o) => o.id}
            caption="Active override grants"
            density="sm"
            loading={activeQuery.isPending}
            error={activeQuery.error}
            onRetry={activeQuery.refetch}
            skeletonRows={6}
            pagination={activePaged.paginationProps(activeTotal)}
            empty={
              <EmptyState
                size="sm"
                icon="checkCircle"
                title="No active overrides"
                description="Every admin is currently working inside their own jurisdiction. That is the normal state."
              />
            }
          />
        </Card>
      ) : (
        <Card flush>
          <DataTable
            rows={auditQuery.data?.items ?? []}
            columns={auditColumns}
            getRowId={(e) => e.id}
            caption="Override access audit log"
            density="sm"
            loading={auditQuery.isPending}
            error={auditQuery.error}
            onRetry={auditQuery.refetch}
            skeletonRows={10}
            pagination={auditPaged.paginationProps(auditTotal)}
            empty={
              <EmptyState
                size="sm"
                icon="infoCircle"
                title="Nothing recorded yet"
                description="Entries appear here the first time an admin reads a record outside their own jurisdiction using an override."
              />
            }
          />
        </Card>
      )}

      <GrantOverrideModal open={showGrant} onClose={() => setShowGrant(false)} />
    </div>
  );
}
