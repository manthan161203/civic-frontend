'use client';

import { useMemo, useState } from 'react';
import { FormProvider } from 'react-hook-form';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { MessageSquareQuote } from 'lucide-react';
import { getIssueTypeLabel } from '@civic/domain';

import { adminIssuesApi } from '@/features/adminIssues/adminIssues.api';
import { qk } from '@/api/queryKeys';
import { useUiStore } from '@/store/uiStore';
import { useApiForm } from '@/hooks/useApiForm';
import { usePagedList } from '@/hooks/usePagedList';

import PageHeader from '@/components/ui/PageHeader';
import Card from '@/components/ui/Card';
import DataTable from '@/components/ui/DataTable';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import EmptyState from '@/components/ui/EmptyState';
import Badge from '@/components/ui/Badge';
import Avatar from '@/components/ui/Avatar';
import Toolbar from '@/components/ui/Toolbar';
import { TextField, TextAreaField, ChoiceField, FormError } from '@/components/ui/form';

/**
 * Tasks a worker has flagged as blocked.
 *
 * **The reason this screen was on the list: page 6 did not exist.** The pager
 * rendered `Math.min(5, pages)` numbered buttons starting at 1, so with 400
 * blocked tasks at 50 per page the last three pages were unreachable — and
 * because the default sort is longest-blocked-first, the pages you could not
 * reach were the *newest* blocks. Next/Prev worked, so the bug looked like a
 * cosmetic gap in the numbers rather than lost records. `Pagination` slides its
 * window instead, and the last page is always one click away.
 *
 * The list is always blocked longest first. It once had an "Order" select, but the server
 * ignored its `sort` value, so every choice showed the same order; it is gone.
 */

/**
 * Hours blocked, coloured by how bad it has got.
 *
 * A block is someone standing next to a hole in the road waiting for a decision,
 * so the number is the point of the screen and grey text undersells it.
 */
function BlockedFor({ hours }) {
  if (hours === null || hours === undefined) return <span className="text-ink-subtle">—</span>;

  const tone = hours >= 72 ? 'danger' : hours >= 24 ? 'warning' : 'neutral';
  const label = hours < 1 ? '<1h' : hours < 48 ? `${hours.toFixed(0)}h` : `${(hours / 24).toFixed(1)}d`;

  return (
    <Badge tone={tone} dot>
      <span className="tabular">{label}</span>
    </Badge>
  );
}

/**
 * Unblock one task, or every selected task — one form, because the note the
 * admin writes and the validation on it are identical either way. `ids` is what
 * distinguishes them, and it is always an array so there is no null-vs-single
 * branch inside the submit handler.
 */
function UnblockModal({ open, task, ids, onClose, onDone }) {
  const addToast = useUiStore((s) => s.addToast);
  const queryClient = useQueryClient();
  const bulk = !task;

  const form = useApiForm({
    defaultValues: { admin_notes: '' },
    onSubmit: (values) =>
      bulk
        ? adminIssuesApi.unblockMany(ids, values.admin_notes.trim())
        : adminIssuesApi.unblock(task.id, values.admin_notes.trim()),
    onSuccess: () => {
      addToast(bulk ? `${ids.length} tasks unblocked` : 'Task unblocked', 'success');
      queryClient.invalidateQueries({ queryKey: qk.issues.all });
      form.reset();
      onDone?.();
      onClose();
    },
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={bulk ? `Unblock ${ids.length} tasks` : 'Unblock task'}
      description={
        bulk
          ? 'The same note is recorded against every task, and each assigned worker is notified.'
          : getIssueTypeLabel(task.issue_type) || task.issue_type
      }
      size="md"
      icon="checkCircle"
      dismissible={!form.formState.isSubmitting}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={form.formState.isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="unblock-form"
            isLoading={form.formState.isSubmitting}
            loadingText="Unblocking…"
          >
            {bulk ? `Unblock ${ids.length}` : 'Unblock'}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <form id="unblock-form" onSubmit={form.submit} className="space-y-4" noValidate>
          <FormError message={form.serverError} />

          {!bulk && (
            <dl className="grid grid-cols-2 gap-2.5">
              {[
                ['Reason given', task.blocked_reason || 'None recorded'],
                ['Worker', task.assigned_worker_name || 'Unassigned'],
                [
                  'Blocked for',
                  task.blocked_duration_hours != null
                    ? `${task.blocked_duration_hours.toFixed(1)} hours`
                    : 'Unknown',
                ],
              ].map(([label, value], index) => (
                <div
                  key={label}
                  className={`min-w-0 rounded-control border border-divider px-3 py-2.5 ${index === 0 ? 'col-span-2' : ''}`}
                >
                  <dt className="text-caption font-normal text-ink-subtle">{label}</dt>
                  <dd className={`mt-0.5 text-sm font-bold text-ink ${index === 0 ? 'whitespace-pre-wrap' : 'truncate'}`}>
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          <TextAreaField
            name="admin_notes"
            label="Why is this unblocked?"
            rows={3}
            hint="The worker sees this. “Permits approved” beats “ok”."
            rules={{ required: 'Say what changed — the worker sees this note' }}
          />
        </form>
      </FormProvider>
    </Modal>
  );
}

function RespondModal({ task, open, onClose }) {
  const addToast = useUiStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const form = useApiForm({
    defaultValues: { message: '', resources_provided: '', can_proceed: 'no' },
    onSubmit: (values) =>
      adminIssuesApi.respondToBlock(task.id, {
        message: values.message.trim(),
        resources_provided: values.resources_provided.trim() || null,
        // ChoiceField is a radio group, so this is the string 'yes' or 'no'.
        can_proceed: values.can_proceed === 'yes',
      }),
    onSuccess: () => {
      addToast('Response sent to the worker', 'success');
      queryClient.invalidateQueries({ queryKey: qk.issues.all });
      form.reset();
      onClose();
    },
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Respond to block"
      description={getIssueTypeLabel(task?.issue_type) || task?.issue_type}
      size="md"
      icon="messages"
      dismissible={!form.formState.isSubmitting}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={form.formState.isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="respond-form"
            isLoading={form.formState.isSubmitting}
            loadingText="Sending…"
          >
            Send response
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <form id="respond-form" onSubmit={form.submit} className="space-y-4" noValidate>
          <FormError message={form.serverError} />

          {task?.blocked_reason && (
            <blockquote className="flex gap-3 rounded-control bg-warning-soft px-3.5 py-3 text-sm text-ink">
              <MessageSquareQuote size={18} strokeWidth={1.75} aria-hidden="true" className="mt-0.5 shrink-0 text-warning" />
              <span className="min-w-0">
                <span className="mb-0.5 block text-caption text-warning">
                  {task.assigned_worker_name || 'The worker'} said
                </span>
                {task.blocked_reason}
              </span>
            </blockquote>
          )}

          <TextAreaField
            name="message"
            label="Message to the worker"
            rows={3}
            rules={{ required: 'Write something for the worker to act on' }}
          />

          <TextField
            name="resources_provided"
            label="Resources provided"
            hint="Optional — e.g. “excavator, pump, fuel”."
          />

          <ChoiceField
            name="can_proceed"
            label="Can they start again?"
            hint="Choosing yes clears the block as well as sending the message."
            options={[
              { value: 'no', label: 'Not yet — still blocked' },
              { value: 'yes', label: 'Yes — they can proceed' },
            ]}
          />
        </form>
      </FormProvider>
    </Modal>
  );
}

export default function BlockedTasksPage() {
  const [selectedIds, setSelectedIds] = useState([]);
  const [unblockTask, setUnblockTask] = useState(null);
  const [respondTask, setRespondTask] = useState(null);
  const [bulkOpen, setBulkOpen] = useState(false);

  const paged = usePagedList({
    initialPageSize: 50,
    onReset: () => setSelectedIds([]),
  });

  const tasksQuery = useQuery({
    queryKey: qk.issues.blocked(paged.params),
    queryFn: ({ signal }) => adminIssuesApi.listBlocked(paged.params, { signal }),
  });

  const rows = tasksQuery.data?.items ?? [];
  const total = tasksQuery.data?.total ?? 0;

  const columns = useMemo(
    () => [
      {
        key: 'issue_type',
        header: 'Issue',
        render: (t) => (
          <>
            <Link
              href={`/dashboard/issues?issue_id=${t.id}`}
              className="block truncate rounded-tag font-semibold text-ink hover:text-primary"
            >
              {getIssueTypeLabel(t.issue_type) || t.issue_type || 'Untyped'}
            </Link>
            <span className="tabular block text-caption font-normal text-ink-subtle">
              #{String(t.id ?? '').slice(0, 8)}
            </span>
          </>
        ),
      },
      {
        key: 'blocked_reason',
        header: 'Reason given',
        render: (t) =>
          t.blocked_reason ? (
            <span className="line-clamp-2 max-w-sm text-ink-muted" title={t.blocked_reason}>
              {t.blocked_reason}
            </span>
          ) : (
            // Worth flagging rather than dashing: a block with no reason is
            // one an admin cannot act on without chasing the worker.
            <span className="font-semibold text-warning">No reason given</span>
          ),
      },
      {
        key: 'blocked_duration_hours',
        header: 'Blocked for',
        width: '8rem',
        render: (t) => <BlockedFor hours={t.blocked_duration_hours} />,
      },
      {
        key: 'assigned_worker_name',
        header: 'Worker',
        hideBelow: 'md',
        render: (t) =>
          t.assigned_worker_name ? (
            <span className="flex min-w-0 items-center gap-2">
              <Avatar name={t.assigned_worker_name} size="xs" />
              <span className="truncate text-ink-muted">{t.assigned_worker_name}</span>
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <Avatar name={null} size="xs" tone="muted" />
              <span className="text-ink-subtle">Unassigned</span>
            </span>
          ),
      },
      {
        key: '_actions',
        header: '',
        align: 'right',
        width: '12rem',
        render: (t) => (
          <div className="flex justify-end gap-1.5">
            <Button size="sm" variant="ghost" onClick={() => setRespondTask(t)}>
              Respond
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setUnblockTask(t)}>
              Unblock
            </Button>
          </div>
        ),
      },
    ],
    [],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Blocked tasks"
        count={tasksQuery.isPending ? undefined : total}
        subtitle="Work a field worker has stopped on, waiting for a decision or a resource"
      />

      <Card flush>
        <DataTable
          rows={rows}
          columns={columns}
          getRowId={(t) => t.id}
          caption="Blocked tasks"
          density="sm"
          loading={tasksQuery.isPending}
          error={tasksQuery.error}
          onRetry={tasksQuery.refetch}
          skeletonRows={8}
          selectable
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          maxHeight="70vh"
          bulkActions={
            <Toolbar.Selection count={selectedIds.length} onClear={() => setSelectedIds([])}>
              <Button size="sm" variant="secondary" onClick={() => setBulkOpen(true)}>
                Unblock selected
              </Button>
            </Toolbar.Selection>
          }
          pagination={paged.paginationProps(total)}
          empty={
            <EmptyState
              size="sm"
              icon="checkCircle"
              title="Nothing is blocked"
              description="Workers flag a task as blocked when they cannot continue. An empty list is the good outcome."
            />
          }
        />
      </Card>

      {/* Mounted only while open, so each modal starts from a clean form rather
          than whatever the last task left in it. */}
      {unblockTask && (
        <UnblockModal open task={unblockTask} onClose={() => setUnblockTask(null)} />
      )}

      {bulkOpen && (
        <UnblockModal
          open
          ids={selectedIds}
          onDone={() => setSelectedIds([])}
          onClose={() => setBulkOpen(false)}
        />
      )}

      {respondTask && <RespondModal open task={respondTask} onClose={() => setRespondTask(null)} />}
    </div>
  );
}
