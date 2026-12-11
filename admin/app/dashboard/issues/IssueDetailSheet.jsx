'use client';

import { useState } from 'react';
import { CivicMap, MapMarker } from '@/components/map/CivicMap';
import { formatDateTime, getImageUrl, getIssueTypeLabel, humanise } from '@civic/domain';
import { elapsed } from '@/lib/relativeTime';
import { BASE_URL } from '@/api/http';
import { useIssueComments, useIssueTimeline } from '@/features/issues/issues.queries';
import { useWorkerSuggestions } from '@/features/adminIssues/adminIssues.queries';
import { ImageOff, Sparkles } from 'lucide-react';
import Sheet from '@/components/ui/Sheet';
import Button from '@/components/ui/Button';
import Avatar from '@/components/ui/Avatar';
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
const SUGGESTIONS_SHOWN = 3;

/** "350 m" or "1.2 km"; nothing when either side has no GPS fix. */
function formatDistance(distanceKm) {
  if (typeof distanceKm !== 'number') return null;
  return distanceKm < 1 ? `${Math.round(distanceKm * 1000)} m` : `${distanceKm.toFixed(1)} km`;
}

/** The ranked workers for an issue that still needs one, the best first, as the API orders them. */
function SuggestedWorkers({ issueId }) {
  const suggestionsQuery = useWorkerSuggestions(issueId);
  if (suggestionsQuery.isPending) return <SkeletonText lines={2} />;
  if (suggestionsQuery.error) {
    return <p className="text-sm text-danger">Suggestions could not be loaded.</p>;
  }
  const suggestions = (suggestionsQuery.data?.suggestions ?? []).slice(0, SUGGESTIONS_SHOWN);
  if (suggestions.length === 0) {
    return <p className="text-sm text-ink-subtle">No worker is available in this area right now.</p>;
  }
  return (
    <ul className="space-y-2">
      {suggestions.map((suggestion, index) => {
        const isBest = index === 0;
        const details = [
          formatDistance(suggestion.distance_km),
          `${suggestion.open_tasks} open ${suggestion.open_tasks === 1 ? 'task' : 'tasks'}`,
          suggestion.is_on_shift ? 'On shift' : 'Off shift',
        ].filter(Boolean);
        return (
          <li
            key={suggestion.worker_id}
            className={`flex items-center gap-3 rounded-control p-2.5 ${
              isBest ? 'border-2 border-primary bg-primary-soft' : 'border border-divider'
            }`}
          >
            <Avatar
              name={suggestion.name}
              tone={isBest ? 'brand' : 'muted'}
              status={suggestion.is_online ? (suggestion.is_available ? 'online' : 'busy') : 'offline'}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-ink">{suggestion.name}</p>
              <p className="truncate text-caption font-normal text-ink-subtle">{details.join(' · ')}</p>
            </div>
            {isBest && <span className="text-caption font-bold text-primary">Best</span>}
          </li>
        );
      })}
    </ul>
  );
}

/** One fact on a small tile; the tiles sit two to a row. */
function Fact({ label, children, isWide = false }) {
  return (
    <div className={`min-w-0 rounded-control border border-divider px-3 py-2.5 ${isWide ? 'col-span-2' : ''}`}>
      <dt className="text-caption font-normal text-ink-subtle">{label}</dt>
      <dd className="mt-0.5 min-w-0 truncate text-sm font-bold text-ink">{children}</dd>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section className="space-y-2.5">
      <h3 className="text-[12px] font-bold uppercase tracking-wide text-ink-subtle">{title}</h3>
      {children}
    </section>
  );
}

/**
 * The first reported photo across the top of the sheet, with the photo count and, when the
 * photo was classified, what the AI took it for and how sure it was.
 */
function HeroPhoto({ url, alt, photoCount, aiLabel }) {
  const [hasFailed, setHasFailed] = useState(false);
  return (
    <div className="relative h-48 shrink-0 bg-surface-alt">
      {url && !hasFailed ? (
        // eslint-disable-next-line @next/next/no-img-element -- signed upload URLs, not static assets
        <img src={url} alt={alt} onError={() => setHasFailed(true)} className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-1.5 text-sm text-ink-subtle">
          <ImageOff size={24} strokeWidth={1.75} aria-hidden="true" />
          {url ? 'Photo could not be loaded' : 'No photo'}
        </div>
      )}
      {(photoCount > 1 || aiLabel) && (
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-ink/70 px-2.5 py-1 text-caption text-canvas backdrop-blur-sm">
          {photoCount > 1 && `1 / ${photoCount}`}
          {photoCount > 1 && aiLabel && <span aria-hidden="true">·</span>}
          {aiLabel && (
            <>
              <Sparkles size={12} strokeWidth={2} aria-hidden="true" />
              {aiLabel}
            </>
          )}
        </span>
      )}
    </div>
  );
}

function Photo({ url, alt }) {
  const [hasFailed, setHasFailed] = useState(false);
  if (hasFailed) {
    return (
      <div className="flex h-28 items-center justify-center rounded-control bg-surface-alt text-xs text-ink-subtle">
        Photo could not be loaded
      </div>
    );
  }
  return (
    <a href={url} target="_blank" rel="noreferrer" className="block rounded-control">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url}
        alt={alt}
        onError={() => setHasFailed(true)}
        className="h-28 w-full rounded-control bg-surface-alt object-cover"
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
  const aiLabel =
    issue.ai_issue_type && typeof issue.ai_confidence === 'number'
      ? `AI: ${humanise(issue.ai_issue_type)} ${Math.round(issue.ai_confidence * 100)}%`
      : null;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      size="lg"
      title={typeLabel}
      description={issue.address || issue.ward || undefined}
      media={
        <HeroPhoto
          url={beforePhotos[0]}
          alt={`${typeLabel}, reported photo`}
          photoCount={beforePhotos.length + afterPhotos.length}
          aiLabel={aiLabel}
        />
      }
      footer={
        <>
          <Button variant="secondary" className="flex-1" onClick={onClose}>
            Close
          </Button>
          {canAssign && (
            <Button className="flex-1" onClick={() => onAssign(issue)}>
              {issue.assigned_worker_id ? 'Reassign' : 'Assign a worker'}
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge kind="issueStatus" value={issue.status} size="md" />
          <StatusBadge kind="priority" value={issue.priority} size="md" />
          {issue.is_sos && <StatusBadge kind="issueFlag" value="sos" appearance="solid" size="md" />}
          {/* `issueFlag`, not `issueStatus`: escalated and blocked sit alongside the status. */}
          {issue.is_escalated && <StatusBadge kind="issueFlag" value="escalated" appearance="solid" size="md" />}
          {issue.is_blocked && <StatusBadge kind="issueFlag" value="blocked" appearance="solid" size="md" />}
        </div>

        <p className="whitespace-pre-wrap text-body text-ink">{issue.description}</p>
        {issue.is_blocked && issue.blocked_reason && (
          <p className="rounded-control bg-danger-soft px-3.5 py-2.5 text-sm text-danger" role="note">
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
          <div className="overflow-hidden rounded-control border border-border" style={{ height: 190 }}>
            <CivicMap
              defaultCenter={{ lat: issue.latitude, lng: issue.longitude }}
              defaultZoom={15}
              showControls={false}
              // Scrolling over this small map scrolls the panel instead of zooming the map.
              scrollZoom={false}
            >
              <MapMarker position={{ lat: issue.latitude, lng: issue.longitude }} />
            </CivicMap>
          </div>
        )}

        <dl className="grid grid-cols-2 gap-2.5">
          {/* The number an operator is actually judging the row on. */}
          <Fact label="Open for">
            <span className="tabular">{elapsed(issue.created_at)}</span>
          </Fact>
          <Fact label="Ward">{issue.ward || '—'}</Fact>
          <Fact label="Assigned to">
            {issue.assigned_worker_id ? (
              <span className="flex items-center gap-2">
                <Avatar name={workerName} size="xs" />
                <span className="truncate">{workerName || 'Assigned'}</span>
              </span>
            ) : (
              <span className="font-normal text-ink-subtle">Unassigned</span>
            )}
          </Fact>
          <Fact label="Upvotes">
            <span className="tabular">{issue.upvote_count ?? 0}</span>
          </Fact>
          <Fact label="Reported">
            <span className="tabular">{formatDateTime(issue.created_at, 'en-IN')}</span>
          </Fact>
          <Fact label="Department">
            <span className="capitalize">{issue.department || '—'}</span>
          </Fact>
          {issue.resolution_notes && (
            <Fact label="Resolution notes" isWide>
              <span className="whitespace-pre-wrap font-normal">{issue.resolution_notes}</span>
            </Fact>
          )}
        </dl>

        {canAssign && (
          <Section title="Suggested workers">
            <SuggestedWorkers issueId={open ? issue.id : null} />
          </Section>
        )}

        <Section title="What happened">
          {timelineQuery.isPending ? (
            <SkeletonText lines={3} />
          ) : timelineQuery.error ? (
            <p className="text-sm text-danger">The history could not be loaded.</p>
          ) : (
            <ol className="space-y-3">
              {events.map((event, index) => (
                <li key={`${event.event}-${event.at}-${index}`} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 size-2.5 shrink-0 rounded-full ${index === 0 ? 'bg-primary ring-4 ring-primary-soft' : 'bg-border-strong'}`}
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
                  className={`rounded-control border px-3.5 py-2.5 ${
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
    </Sheet>
  );
}
