'use client';
import { useState, useEffect } from 'react';
import { ChevronRight, ImageIcon, Scale } from 'lucide-react';
import { logger } from '@/lib/logger';
import { disputesApi } from '@/features/disputes/disputes.api';
import { getErrorMessage } from '@/lib/apiError';
import { useUiStore } from '@/store/uiStore';
import { formatDate, getImageUrl } from '@civic/domain';
import { BASE_URL } from '@/api/http';
import Button from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { resolveTone } from '@/components/ui/statusTones';
import Sheet from '@/components/ui/Sheet';
import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import Skeleton from '@/components/ui/Skeleton';
import Pagination from '@/components/ui/Pagination';
import SegmentedControl from '@/components/ui/SegmentedControl';
import Field, { CONTROL_CLASSES, borderClass, FormError } from '@/components/ui/Field';

const FILTER_OPTIONS = [
  { value: 'open', label: 'Open' },
  { value: 'under_review', label: 'Under review' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'rejected', label: 'Rejected' },
  { value: '', label: 'All' },
];

const NOTES_MAX_LENGTH = 2000;

function DisputeStatusBadge({ status, size }) {
  return <StatusBadge kind="disputeStatus" value={status} size={size} dot />;
}

const OUTCOMES = [
  { value: 'accepted', label: 'Accept dispute', description: 'The issue stays open for a worker to fix again.' },
  { value: 'rejected', label: 'Reject dispute', description: 'The resolution is confirmed as valid.' },
];

// ── Detail sheet ───────────────────────────────────────────────────────────────
function DisputeDetailSheet({ dispute, onClose, onResolved }) {
  const { addToast } = useUiStore();
  const [outcome, setOutcome] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isStartingReview, setIsStartingReview] = useState(false);
  const [error, setError] = useState('');

  // Marking a dispute under review tells the citizen and other admins someone is on it.
  const startReview = async () => {
    setError('');
    setIsStartingReview(true);
    try {
      await disputesApi.review(dispute.id, { status: 'under_review' });
      addToast('Marked under review.', 'success');
      onResolved();
      onClose();
    } catch (err) {
      const errorMsg = getErrorMessage(err, 'Could not start the review');
      setError(errorMsg);
      logger.error('Disputes', 'Error starting review', err);
    } finally {
      setIsStartingReview(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!outcome) {
      setError('Please select an outcome');
      return;
    }

    setError('');
    setIsSubmitting(true);

    try {
      await disputesApi.review(dispute.id, { status: outcome, admin_notes: notes.trim() || null });
      addToast('Dispute resolved successfully!', 'success');
      onResolved();
      onClose();
    } catch (err) {
      const errorMsg = getErrorMessage(err, 'Failed to resolve dispute');
      setError(errorMsg);
      addToast(errorMsg, 'error');
      logger.error('Disputes', 'Error resolving dispute', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isDecided = dispute.status === 'accepted' || dispute.status === 'rejected';
  const photos = (dispute.photos ?? []).map((path) => getImageUrl(path, BASE_URL)).filter(Boolean);

  return (
    <Sheet
      open
      onClose={onClose}
      title="Dispute"
      description={`Filed ${formatDate(dispute.created_at, 'en-IN')} · ID ${String(dispute.id).slice(0, 8)}`}
      icon="disputes"
      size="lg"
      dismissible={!isSubmitting && !isStartingReview}
      footer={
        isDecided ? (
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        ) : (
          <>
            {dispute.status === 'open' && (
              <Button
                variant="secondary"
                onClick={startReview}
                isLoading={isStartingReview}
                loadingText="Saving…"
                className="mr-auto"
              >
                Start review
              </Button>
            )}
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" form="dispute-decision" isLoading={isSubmitting} loadingText="Submitting…">
              Submit decision
            </Button>
          </>
        )
      }
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          <DisputeStatusBadge status={dispute.status} size="md" />
          <span className="rounded-full bg-surface-alt px-2.5 py-1 font-mono text-xs text-ink-muted">
            Issue {String(dispute.issue_id).slice(0, 12)}
          </span>
        </div>

        <section>
          <h3 className="mb-2 text-label text-ink">What the citizen says</h3>
          <p className="whitespace-pre-wrap rounded-2xl border border-border bg-surface-alt p-4 text-sm leading-relaxed text-ink-muted">
            {dispute.reason}
          </p>
        </section>

        {photos.length > 0 && (
          <section>
            <h3 className="mb-2 text-label text-ink">Supporting photos ({photos.length})</h3>
            <div className="grid grid-cols-2 gap-3">
              {photos.map((photo, idx) => (
                <a
                  key={photo}
                  href={photo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block overflow-hidden rounded-2xl border border-border transition-shadow hover:shadow-elevation-2"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- signed upload URLs from the API, not static assets */}
                  <img src={photo} alt={`Dispute photo ${idx + 1}`} className="h-40 w-full object-cover" />
                </a>
              ))}
            </div>
          </section>
        )}

        {dispute.admin_notes && (
          <section>
            <h3 className="mb-2 text-label text-ink">Previous admin notes</h3>
            <p className="rounded-2xl border border-border bg-surface-alt p-4 text-sm text-ink-muted">{dispute.admin_notes}</p>
          </section>
        )}

        {!isDecided && (
          <form id="dispute-decision" onSubmit={handleSubmit} className="space-y-4">
            <fieldset>
              <legend className="mb-2 text-label text-ink">Decision</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {OUTCOMES.map((option) => (
                  <label
                    key={option.value}
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary ${
                      outcome === option.value
                        ? 'border-primary bg-primary-soft'
                        : 'border-border bg-surface hover:border-border-strong/60'
                    }`}
                  >
                    <input
                      type="radio"
                      name="outcome"
                      value={option.value}
                      checked={outcome === option.value}
                      onChange={(e) => setOutcome(e.target.value)}
                      className="mt-0.5 size-4 accent-[var(--color-primary)]"
                    />
                    <span>
                      <span className="block text-sm font-bold text-ink">{option.label}</span>
                      <span className="block text-caption font-normal text-ink-subtle">{option.description}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <Field
              label="Note to the citizen (optional)"
              htmlFor="dispute-notes"
              hint={`${notes.length}/${NOTES_MAX_LENGTH}`}
            >
              {({ describedBy }) => (
                <textarea
                  id="dispute-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Explain your decision to the citizen…"
                  maxLength={NOTES_MAX_LENGTH}
                  rows={4}
                  aria-describedby={describedBy}
                  className={`${CONTROL_CLASSES} ${borderClass(false)} h-auto resize-y py-2.5 leading-relaxed`}
                />
              )}
            </Field>
          </form>
        )}

        <FormError message={error} />
      </div>
    </Sheet>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────
export default function DisputesPage() {
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('open');
  const [selectedDispute, setSelectedDispute] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [pagination, setPagination] = useState({ page: 1, size: 20, total: 0 });

  const loadDisputes = async (page = 1) => {
    setLoading(true);
    try {
      const data = await disputesApi.list({
        status: filterStatus || undefined,
        page,
        size: pagination.size,
      });

      // Handle response structure
      let disputesList = [];
      let totalCount = 0;
      
      if (Array.isArray(data)) {
        disputesList = data;
        totalCount = data.length;
      } else if (data && typeof data === 'object') {
        disputesList = data.items || [];
        totalCount = data.total || 0;
      }
      
      setDisputes(disputesList);
      if (totalCount !== undefined) {
        setPagination((p) => ({ ...p, page, total: totalCount }));
      }
    } catch (err) {
      logger.error('Disputes', 'Failed to load disputes', err);
      setDisputes([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDisputes(1);
  }, [filterStatus]);

  const handleSelectDispute = (dispute) => {
    setSelectedDispute(dispute);
    setShowDetails(true);
  };

  const handleDisputeResolved = () => {
    loadDisputes(pagination.page);
  };

  return (
    <div className="space-y-5">
      {showDetails && selectedDispute && (
        <DisputeDetailSheet
          dispute={selectedDispute}
          onClose={() => setShowDetails(false)}
          onResolved={handleDisputeResolved}
        />
      )}

      <PageHeader
        title="Disputes"
        count={loading ? undefined : pagination.total}
        subtitle="Citizens who say an issue marked resolved is not fixed"
      />

      <SegmentedControl label="Dispute status" options={FILTER_OPTIONS} value={filterStatus} onChange={setFilterStatus} />

      {loading ? (
        <div className="space-y-3" role="status" aria-label="Loading disputes">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-card border border-border bg-surface p-5 shadow-elevation-1">
              <Skeleton height={18} width="8rem" />
              <Skeleton height={12} className="mt-3" />
              <Skeleton height={12} width="70%" className="mt-2" />
            </div>
          ))}
        </div>
      ) : disputes.length === 0 ? (
        <EmptyState
          bordered
          icon={Scale}
          title="No disputes found"
          description={
            filterStatus
              ? `Nothing is ${resolveTone('disputeStatus', filterStatus).label.toLowerCase()} right now. Pick another status above.`
              : 'When a citizen disputes a resolution, it appears here.'
          }
        />
      ) : (
        <ul className="space-y-3">
          {disputes.map((dispute) => (
            <li key={dispute.id}>
              <button
                type="button"
                onClick={() => handleSelectDispute(dispute)}
                className="group flex w-full items-start gap-4 rounded-card border border-border bg-surface p-5 text-left shadow-elevation-1 transition-[border-color,box-shadow] hover:border-primary/40 hover:shadow-elevation-2"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary">
                  <Scale size={18} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="mb-1.5 flex flex-wrap items-center gap-2">
                    <DisputeStatusBadge status={dispute.status} />
                    <span className="font-mono text-caption text-ink-subtle">ID {String(dispute.id).slice(0, 8)}</span>
                  </span>
                  <span className="line-clamp-2 block text-sm font-semibold text-ink">{dispute.reason}</span>
                  <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-ink-subtle">
                    <span>Issue {String(dispute.issue_id).slice(0, 12)}</span>
                    <span>{formatDate(dispute.created_at, 'en-IN')}</span>
                    {dispute.photos?.length > 0 && (
                      <span className="inline-flex items-center gap-1 font-semibold text-primary">
                        <ImageIcon size={13} strokeWidth={2} aria-hidden="true" />
                        {dispute.photos.length} photo{dispute.photos.length > 1 ? 's' : ''}
                      </span>
                    )}
                  </span>
                </span>
                <ChevronRight
                  size={20}
                  strokeWidth={1.75}
                  aria-hidden="true"
                  className="mt-2 shrink-0 text-ink-subtle transition-transform group-hover:translate-x-0.5"
                />
              </button>
            </li>
          ))}
        </ul>
      )}

      {!loading && pagination.total > 0 && (
        <div className="rounded-card border border-border bg-surface shadow-elevation-1">
          <Pagination
            page={pagination.page}
            pageSize={pagination.size}
            total={pagination.total}
            onPageChange={(page) => loadDisputes(page)}
            compact
          />
        </div>
      )}
    </div>
  );
}
