'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { adminWorkersApi } from '@/features/adminWorkers/adminWorkers.api';
import { qk } from '@/api/queryKeys';
import { getErrorMessage } from '@civic/api-client';
import { useUiStore } from '@/store/uiStore';
import { formatDate } from '@civic/domain';
import { elapsed } from '@/lib/relativeTime';
import { usePagedList } from '@/hooks/usePagedList';

import PageHeader from '@/components/ui/PageHeader';
import Card from '@/components/ui/Card';
import DataTable from '@/components/ui/DataTable';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import EmptyState from '@/components/ui/EmptyState';
import Tabs from '@/components/ui/Tabs';
import { StatusBadge } from '@/components/ui/Badge';
import Field, { CONTROL_CLASSES, borderClass } from '@/components/ui/Field';
import { humanise } from '@/components/ui/statusTones';
import Avatar from '@/components/ui/Avatar';
import SegmentedControl from '@/components/ui/SegmentedControl';

const OUTCOME_OPTIONS = [
  { value: 'resolved', label: 'Upheld, action taken' },
  { value: 'dismissed', label: 'Dismissed' },
];

/**
 * Complaints citizens have raised about a worker's conduct.
 *
 * The resolve form previously had **no validation at all** — an empty decision
 * could be submitted, and the outcome was recorded against a worker's record
 * with no note explaining it.
 */
const TABS = [
  { id: 'pending', label: 'Pending' },
  { id: 'resolved', label: 'Resolved' },
  { id: 'dismissed', label: 'Dismissed' },
];

export default function ComplaintsPage() {
  const addToast = useUiStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const [status, setStatus] = useState('pending');
  const [resolving, setResolving] = useState(null);
  const [outcome, setOutcome] = useState('resolved');
  const [notes, setNotes] = useState('');
  const [noteError, setNoteError] = useState('');

  // The server pages complaints; asking for the status alone stopped at its first page.
  const paged = usePagedList({ resetOn: [status] });
  const listParams = useMemo(() => ({ status, ...paged.params }), [status, paged.params]);
  const complaintsQuery = useQuery({
    queryKey: qk.moderation.complaints(listParams),
    queryFn: ({ signal }) => adminWorkersApi.listComplaints(listParams, { signal }),
  });

  const rows = complaintsQuery.data?.items ?? [];
  const total = complaintsQuery.data?.total ?? 0;

  const resolve = useMutation({
    mutationFn: () =>
      adminWorkersApi.reviewComplaint(resolving.id, { status: outcome, admin_notes: notes.trim() || null }),
    onSuccess: () => {
      addToast(`Complaint ${outcome}`, 'success');
      queryClient.invalidateQueries({ queryKey: qk.moderation.all });
      closeResolve();
    },
    onError: (e) => addToast(getErrorMessage(e, 'Could not record this decision'), 'error'),
  });

  function closeResolve() {
    setResolving(null);
    setNotes('');
    setNoteError('');
    setOutcome('resolved');
  }

  function submitResolve() {
    // A decision against a worker's record with no reasoning attached is not
    // reviewable later. Required, and said so before the request is sent.
    if (!notes.trim()) {
      setNoteError('Explain the decision — this is kept on the worker’s record.');
      return;
    }
    setNoteError('');
    resolve.mutate();
  }

  const columns = useMemo(
    () => [
      {
        key: 'worker_name',
        header: 'Worker',
        render: (c) => (
          <span className="flex items-center gap-2.5">
            <Avatar name={c.worker_name || 'Unknown'} size="sm" tone={c.worker_name ? 'brand' : 'muted'} />
            <span className="min-w-0">
              <span className="block truncate font-semibold text-ink">{c.worker_name || 'Unknown'}</span>
              <span className="block truncate text-xs text-ink-subtle">
                reported by {c.citizen_name || 'a citizen'}
              </span>
            </span>
          </span>
        ),
      },
      {
        key: 'reason',
        header: 'Reason',
        render: (c) => (
          <span className="text-sm text-ink-muted">{humanise(c.reason) || '—'}</span>
        ),
      },
      {
        key: 'description',
        header: 'Detail',
        width: '24rem',
        hideBelow: 'md',
        render: (c) => <span className="block truncate text-ink">{c.description || '—'}</span>,
      },
      {
        key: 'status',
        header: 'Status',
        render: (c) => <StatusBadge kind="complaintStatus" value={c.status} />,
      },
      {
        key: 'created_at',
        header: 'Age',
        align: 'right',
        hideBelow: 'lg',
        render: (c) => (
          <span className="tabular text-xs text-ink-muted" title={formatDate(c.created_at, 'en-IN')}>
            {elapsed(c.created_at)}
          </span>
        ),
      },
      {
        key: '_actions',
        header: '',
        align: 'right',
        width: '8rem',
        render: (c) =>
          c.status === 'pending' ? (
            <Button size="sm" variant="secondary" onClick={() => setResolving(c)}>
              Review
            </Button>
          ) : null,
      },
    ],
    [],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Worker complaints"
        count={complaintsQuery.isPending ? undefined : total}
        subtitle="Conduct reports raised by citizens"
      />

      <Tabs tabs={TABS} value={status} onChange={setStatus} label="Complaint status" />

      <Card flush>
        <DataTable
          rows={rows}
          columns={columns}
          getRowId={(c) => c.id}
          caption="Worker complaints"
          loading={complaintsQuery.isPending}
          error={complaintsQuery.error}
          onRetry={complaintsQuery.refetch}
          skeletonRows={6}
          sortMode="none"
          pagination={paged.paginationProps(total)}
          empty={
            <EmptyState
              size="sm"
              icon="checkCircle"
              title={status === 'pending' ? 'No complaints to review' : `No ${status} complaints`}
              description={
                status === 'pending'
                  ? 'Conduct reports from citizens will appear here.'
                  : 'Decisions you have recorded appear here.'
              }
            />
          }
        />
      </Card>

      <Modal
        open={Boolean(resolving)}
        onClose={closeResolve}
        title={`Review complaint against ${resolving?.worker_name ?? 'worker'}`}
        description={resolving?.description}
        icon="complaints"
        dismissible={!resolve.isPending}
        footer={
          <>
            <Button variant="secondary" onClick={closeResolve}>
              Cancel
            </Button>
            <Button
              isLoading={resolve.isPending}
              loadingText="Recording…"
              onClick={submitResolve}
            >
              Record decision
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <p className="mb-1.5 text-label text-ink">Decision</p>
            <SegmentedControl label="Decision" options={OUTCOME_OPTIONS} value={outcome} onChange={setOutcome} />
          </div>

          <Field
            label="Notes"
            htmlFor="admin_notes"
            error={noteError}
            required
            hint="Kept on the worker’s record and visible to other admins."
          >
            {({ describedBy, invalid }) => (
              <textarea
                id="admin_notes"
                rows={4}
                value={notes}
                aria-invalid={invalid}
                aria-describedby={describedBy}
                onChange={(e) => {
                  setNotes(e.target.value);
                  if (noteError) setNoteError('');
                }}
                className={`${CONTROL_CLASSES} ${borderClass(invalid)} h-auto py-2.5 leading-relaxed`}
                placeholder="What was found, and what was done about it."
              />
            )}
          </Field>
        </div>
      </Modal>
    </div>
  );
}
