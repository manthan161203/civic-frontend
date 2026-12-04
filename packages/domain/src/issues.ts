/**
 * The built-in issue types, as the backend's `IssueTypeEnum` names them. A
 * citizen's own kind of problem is reported as `other` with a label, and an
 * admin-approved label is offered back to everyone the same way.
 *
 * The mobile report screen once offered roads, electricity, sanitation and
 * parks: department names, which the backend refuses, so those reports failed.
 */
export const ISSUE_TYPES = ['pothole', 'streetlight', 'garbage', 'drain', 'water', 'other'] as const;

export type IssueType = (typeof ISSUE_TYPES)[number];

export const ISSUE_TYPE_LABELS: Record<IssueType, string> = {
  pothole: 'Pothole',
  streetlight: 'Streetlight',
  garbage: 'Garbage',
  drain: 'Drain',
  water: 'Water',
  other: 'Other',
};

/** The display name for an issue type, or the raw value made readable for one this version does not know. */
export function getIssueTypeLabel(issueType: string | null | undefined): string {
  if (!issueType) return '';
  return (ISSUE_TYPE_LABELS as Record<string, string>)[issueType] ?? humanise(issueType);
}

/** Any snake_case or kebab-case value made readable: `in_progress` → `In progress`. */
export function humanise(value: string | null | undefined): string {
  if (!value) return '';
  const words = String(value).replace(/[_-]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** The backend's `issue_status`; escalated and blocked are flags, not statuses. */
export const ISSUE_STATUSES = ['open', 'assigned', 'in_progress', 'resolved', 'closed'] as const;

export type IssueStatus = (typeof ISSUE_STATUSES)[number];

export const ISSUE_STATUS_LABELS: Record<IssueStatus, string> = {
  open: 'Open',
  assigned: 'Assigned',
  in_progress: 'In progress',
  resolved: 'Resolved',
  closed: 'Closed',
};

export function getIssueStatusLabel(status: string | null | undefined): string {
  if (!status) return '';
  return (ISSUE_STATUS_LABELS as Record<string, string>)[status] ?? humanise(status);
}

/** The backend's `issue_priority`, most urgent first. */
export const ISSUE_PRIORITIES = ['urgent', 'high', 'medium', 'low'] as const;

export type IssuePriority = (typeof ISSUE_PRIORITIES)[number];

export const ISSUE_PRIORITY_LABELS: Record<IssuePriority, string> = {
  urgent: 'Urgent',
  high: 'High',
  medium: 'Medium',
  low: 'Low',
};

export function getIssuePriorityLabel(priority: string | null | undefined): string {
  if (!priority) return '';
  return (ISSUE_PRIORITY_LABELS as Record<string, string>)[priority] ?? humanise(priority);
}
