/**
 * The issue list's filters as API query parameters, shared by the list and the CSV export so
 * the export always holds what the list shows.
 */

import type { IssueExportParams } from './adminIssues.api';

/** The flag filter is one select: escalated or blocked, never both. */
export type IssueFlagFilter = '' | 'escalated' | 'blocked';

export interface IssueListFilters {
  status?: string;
  priority?: string;
  flag?: IssueFlagFilter | string;
  search?: string;
}

/** Only the filters that are set, as the list and export endpoints name them. */
export function buildIssueFilterParams({ status, priority, flag, search }: IssueListFilters): IssueExportParams {
  const trimmedSearch = search?.trim();
  return {
    ...(status && { status }),
    ...(priority && { priority }),
    ...(flag === 'escalated' && { is_escalated: true }),
    ...(flag === 'blocked' && { is_blocked: true }),
    ...(trimmedSearch && { search: trimmedSearch }),
  };
}
