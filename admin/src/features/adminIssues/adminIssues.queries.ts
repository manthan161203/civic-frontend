/** TanStack Query hooks for an admin's work on one issue. */

import { useQuery } from '@tanstack/react-query';

import { adminIssuesApi } from './adminIssues.api';

export const adminIssueKeys = {
  // Under ['admin', 'issues'], so invalidating the issue family after an assignment refreshes it.
  workerSuggestions: (issueId: string) => ['admin', 'issues', 'worker-suggestions', issueId] as const,
};

/** The ranked workers for ``issueId``; nothing is fetched while it is empty. */
export function useWorkerSuggestions(issueId: string | null | undefined) {
  return useQuery({
    queryKey: adminIssueKeys.workerSuggestions(issueId ?? ''),
    queryFn: ({ signal }) => adminIssuesApi.listWorkerSuggestions(issueId as string, { signal }),
    enabled: Boolean(issueId),
  });
}
