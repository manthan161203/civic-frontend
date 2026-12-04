'use client';

import { useState } from 'react';
import { CivicMap, MapMarker } from '@/components/map/CivicMap';
import { formatDateTime, getImageUrl, getIssueTypeLabel } from '@civic/domain';
import { elapsed } from '@/lib/relativeTime';
import { BASE_URL } from '@/api/http';
import { useIssueComments, useIssueTimeline } from '@/features/issues/issues.queries';
import Modal from '@/components/ui/Modal';
import Button from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badge';
import { SkeletonText } from '@/components/ui/Skeleton';

/**
 * One issue in a side sheet over the list, so the row it came from stays in view: status
 * and flags, photos, the map, the facts, what happened so far, and the latest comments
 * (internal notes marked, since staff see them).
 *
 * The map container has an explicit height: MapLibre measures its parent, and a portal'd
 * parent with auto height renders a blank box.
 */

const LATEST_COMMENTS_SHOWN = 3;

/** One label/value row. */
function Row({ label, children }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-divider py-2 last:border-0">
      <dt className="shrink-0 text-xs text-ink-muted">{label}</dt>
      <dd className="min-w-0 truncate text-right text-sm text-ink">{children}</dd>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted">{title}</h3>
      {children}
    </section>
  );
}

function Photo({ url, alt }) {
  const [hasFailed, setHasFailed] = useState(false);
  if (hasFailed) {
    return (
      <div className="flex h-28 items-center justify-center rounded-card bg-surface-alt text-xs text-ink-subtle">
        Photo could not be loaded
      </div>
    );
  }
  return (
    <a href={url} target="_blank" rel="noreferrer" className="block focus-visible:outline-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={alt}
        onError={() => setHasFailed(true)}
        className="h-28 w-full rounded-card bg-surface-alt object-cover"
      />
    </a>
  );
}

/** Top-level comments and their replies, newest first. */
function flattenComments(comments) {
  return comments
    .flatMap((comment) => [comment, ...(comment.replies ?? [])])
    .sort((first, second) => Date.parse(second.created_at) - Date.parse(first.created_at));
}

export default function IssueDetailSheet({ open, issue, workerName, onClose, onAssign }) {
  const timelineQuery = useIssueTimeline(open ? issue?.id : null);
  const commentsQuery = useIssueComments(open ? issue?.id : null);

  if (!issue) return null;

  const typeLabel = issue.custom_issue_type_label || getIssueTypeLabel(issue.issue_type) || 'Issue';
  const beforePhotos = (issue.before_photos ?? []).map((path) => getImageUrl(path, BASE_URL)).filter(Boolean);
  const afterPhotos = (issue.after_photos ?? []).map((path) => getImageUrl(path, BASE_URL)).filter(Boolean);
  const events = [...(timelineQuery.data ?? [])].sort(
    (first, second) => Date.parse(second.at ?? '') - Date.parse(first.at ?? ''),
  );
  const comments = flattenComments(commentsQuery.data ?? []);
  const canAssign = Boolean(onAssign) && ['open', 'assigned'].includes(issue.status);

  return (
    <Modal
      open={open}
      onClose={onClose}
      placement="side"
      size="lg"
      title={typeLabel}
      description={issue.address || issue.ward || undefined}
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
          {canAssign && (
            <Button size="sm" onClick={() => onAssign(issue)}>
              {issue.assigned_worker_id ? 'Reassign' : 'Assign a worker'}
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge kind="issueStatus" value={issue.status} />
          <StatusBadge kind="priority" value={issue.priority} />
          {/* `issueFlag`, not `issueStatus`: escalated and blocked sit alongside the status. */}
          {issue.is_escalated && <StatusBadge kind="issueFlag" value="escalated" appearance="solid" />}
          {issue.is_blocked && <StatusBadge kind="issueFlag" value="blocked" appearance="solid" />}
        </div>

        <p className="whitespace-pre-wrap text-sm text-ink">{issue.description}</p>
        {issue.is_blocked && issue.blocked_reason && (
          <p className="rounded-control bg-danger-soft px-3 py-2 text-sm text-danger" role="note">
            Blocked: {issue.blocked_reason}
          </p>
        )}

        {(beforePhotos.length > 0 || afterPhotos.length > 0) && (
          <Section title="Photos">
            <div className="grid grid-cols-2 gap-2">
              {beforePhotos.map((url, index) => (
                <Photo key={url} url={url} alt={`${typeLabel}, reported photo ${index + 1}`} />
              ))}
              {afterPhotos.map((url, index) => (
                <Photo key={url} url={url} alt={`${typeLabel}, after the fix, photo ${index + 1}`} />
              ))}
            </div>
          </Section>
        )}

        {issue.latitude != null && issue.longitude != null && (
          <div className="overflow-hidden rounded-card border border-border" style={{ height: 190 }}>
            <CivicMap
              defaultCenter={{ lat: issue.latitude, lng: issue.longitude }}
              defaultZoom={15}
              showControls={false}
            >
              <MapMarker position={{ lat: issue.latitude, lng: issue.longitude }} />
            </CivicMap>
          </div>
        )}

        <dl>
          <Row label="Ward">{issue.ward || '—'}</Row>
          <Row label="Department">
            <span className="capitalize">{issue.department || '—'}</span>
          </Row>
          <Row label="Assigned to">
            {issue.assigned_worker_id ? (
              workerName || 'Assigned'
            ) : (
              <span className="text-ink-subtle">Unassigned</span>
            )}
          </Row>
          <Row label="Upvotes">
            <span className="tabular">{issue.upvote_count ?? 0}</span>
          </Row>
          <Row label="Reported">
            <span className="tabular">{formatDateTime(issue.created_at, 'en-IN')}</span>
          </Row>
          {/* The number an operator is actually judging the row on. */}
          <Row label="Open for">
            <span className="tabular">{elapsed(issue.created_at)}</span>
          </Row>
          {issue.resolution_notes && (
            <Row label="Resolution notes">
              <span className="whitespace-pre-wrap">{issue.resolution_notes}</span>
            </Row>
          )}
        </dl>

        <Section title="What happened">
          {timelineQuery.isPending ? (
            <SkeletonText lines={3} />
          ) : timelineQuery.error ? (
            <p className="text-sm text-danger">The history could not be loaded.</p>
          ) : (
            <ol className="space-y-2">
              {events.map((event, index) => (
                <li key={`${event.event}-${event.at}-${index}`} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${index === 0 ? 'bg-primary' : 'bg-border-strong'}`}
                  />
                  <div className="min-w-0">
                    <p className={`text-sm text-ink ${index === 0 ? 'font-semibold' : ''}`}>
                      {event.label || event.event.replace(/_/g, ' ')}
                    </p>
                    <p className="tabular text-xs text-ink-muted">{formatDateTime(event.at, 'en-IN')}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Section>

        <Section title={`Comments${comments.length ? ` (${comments.length})` : ''}`}>
          {commentsQuery.isPending ? (
            <SkeletonText lines={2} />
          ) : commentsQuery.error ? (
            <p className="text-sm text-danger">The comments could not be loaded.</p>
          ) : comments.length === 0 ? (
            <p className="text-sm text-ink-subtle">No comments yet.</p>
          ) : (
            <ul className="space-y-2">
              {comments.slice(0, LATEST_COMMENTS_SHOWN).map((comment) => (
                <li
                  key={comment.id}
                  className={`rounded-control border px-3 py-2 ${
                    comment.is_internal ? 'border-warning/40 bg-warning-soft' : 'border-border bg-surface-alt'
                  }`}
                >
                  <p className="flex items-center gap-2 text-xs text-ink-muted">
                    <span className="font-semibold text-ink">{comment.author?.name || 'Resident'}</span>
                    {comment.is_internal && <span className="font-semibold text-warning">Internal note</span>}
                    <span className="tabular ml-auto">{formatDateTime(comment.created_at, 'en-IN')}</span>
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-ink">{comment.body}</p>
                </li>
              ))}
              {comments.length > LATEST_COMMENTS_SHOWN && (
                <li className="text-xs text-ink-muted">
                  and {comments.length - LATEST_COMMENTS_SHOWN} older
                </li>
              )}
            </ul>
          )}
        </Section>
      </div>
    </Modal>
  );
}
