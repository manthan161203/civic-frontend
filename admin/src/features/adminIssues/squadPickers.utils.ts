/**
 * How issues and workers read in the Squads pickers, so an admin picks them by what they are
 * instead of pasting ids.
 */

import { getIssueTypeLabel } from '@civic/domain';

const DESCRIPTION_PREVIEW_LENGTH = 48;

interface IssueSummary {
  id: string;
  issue_type?: string | null;
  description?: string | null;
  address?: string | null;
}

interface WorkerSummary {
  id: string;
  name?: string | null;
  department?: string | null;
  is_online?: boolean | null;
}

/** "#fa600bbb · Garbage · Overflowing bin near the… · Raiya Road", the short id the console shows. */
export function formatIssueOption(issue: IssueSummary): string {
  const description = (issue.description ?? '').trim();
  const preview =
    description.length > DESCRIPTION_PREVIEW_LENGTH
      ? `${description.slice(0, DESCRIPTION_PREVIEW_LENGTH).trimEnd()}…`
      : description;
  return [`#${issue.id.slice(0, 8)}`, issue.issue_type ? getIssueTypeLabel(issue.issue_type) : null, preview, issue.address]
    .filter(Boolean)
    .join(' · ');
}

/** "Ravi Patel · Roads · online". */
export function formatWorkerOption(worker: WorkerSummary): string {
  const department = worker.department ? worker.department[0].toUpperCase() + worker.department.slice(1) : null;
  return [worker.name || 'Unnamed worker', department, worker.is_online ? 'online' : null].filter(Boolean).join(' · ');
}
