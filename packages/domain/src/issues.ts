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
  return (ISSUE_TYPE_LABELS as Record<string, string>)[issueType] ?? issueType.replace(/_/g, ' ');
}
