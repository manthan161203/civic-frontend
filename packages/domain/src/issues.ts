import type { AppLanguage } from './languages';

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

/**
 * Every label in the mobile app's three languages. English is the map above, so the admin
 * console (always English) and the one-argument functions read exactly what they did before.
 */
export const ISSUE_TYPE_LABELS_BY_LANGUAGE: Record<AppLanguage, Record<IssueType, string>> = {
  en: ISSUE_TYPE_LABELS,
  gu: {
    pothole: 'ખાડો',
    streetlight: 'સ્ટ્રીટલાઇટ',
    garbage: 'કચરો',
    drain: 'ગટર',
    water: 'પાણી',
    other: 'અન્ય',
  },
  hi: {
    pothole: 'गड्ढा',
    streetlight: 'स्ट्रीट लाइट',
    garbage: 'कचरा',
    drain: 'नाली',
    water: 'पानी',
    other: 'अन्य',
  },
};

/**
 * One label from a by-language map: the reader's language, then English, then the raw value
 * made readable (a value this version does not know yet has no translation either).
 */
function pickLabel(
  labelsByLanguage: Record<AppLanguage, Record<string, string>>,
  value: string,
  language: AppLanguage | string | null | undefined,
): string {
  const translated = language ? labelsByLanguage[language as AppLanguage]?.[value] : undefined;
  return translated ?? labelsByLanguage.en[value] ?? humanise(value);
}

/**
 * The display name for an issue type, or the raw value made readable for one this version does
 * not know. Without `language` it is English, as the admin console shows it.
 */
export function getIssueTypeLabel(issueType: string | null | undefined, language?: AppLanguage | string | null): string {
  if (!issueType) return '';
  return pickLabel(ISSUE_TYPE_LABELS_BY_LANGUAGE, issueType, language);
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

export const ISSUE_STATUS_LABELS_BY_LANGUAGE: Record<AppLanguage, Record<IssueStatus, string>> = {
  en: ISSUE_STATUS_LABELS,
  gu: {
    open: 'ખુલ્લી',
    assigned: 'સોંપાઈ',
    in_progress: 'કામ ચાલુ',
    resolved: 'ઉકેલાઈ',
    closed: 'બંધ',
  },
  hi: {
    open: 'खुली',
    assigned: 'सौंपी गई',
    in_progress: 'काम जारी',
    resolved: 'हल हुई',
    closed: 'बंद',
  },
};

export function getIssueStatusLabel(status: string | null | undefined, language?: AppLanguage | string | null): string {
  if (!status) return '';
  return pickLabel(ISSUE_STATUS_LABELS_BY_LANGUAGE, status, language);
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

export const ISSUE_PRIORITY_LABELS_BY_LANGUAGE: Record<AppLanguage, Record<IssuePriority, string>> = {
  en: ISSUE_PRIORITY_LABELS,
  gu: {
    urgent: 'તાત્કાલિક',
    high: 'ઊંચી',
    medium: 'મધ્યમ',
    low: 'ઓછી',
  },
  hi: {
    urgent: 'तत्काल',
    high: 'ऊँची',
    medium: 'मध्यम',
    low: 'कम',
  },
};

export function getIssuePriorityLabel(
  priority: string | null | undefined,
  language?: AppLanguage | string | null,
): string {
  if (!priority) return '';
  return pickLabel(ISSUE_PRIORITY_LABELS_BY_LANGUAGE, priority, language);
}
