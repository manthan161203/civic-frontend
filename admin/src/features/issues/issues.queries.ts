/** TanStack Query hooks for one issue's history and comments in the console. */

import { useQuery } from '@tanstack/react-query';

import { issuesApi } from './issues.api';

export const issueDetailKeys = {
  timeline: (issueId: string) => ['admin', 'issues', 'timeline', issueId] as const,
  comments: (issueId: string) => ['admin', 'issues', 'comments', issueId] as const,
};

export function useIssueTimeline(issueId: string | null | undefined) {
  return useQuery({
    queryKey: issueDetailKeys.timeline(issueId ?? ''),
    queryFn: ({ signal }) => issuesApi.getTimeline(issueId as string, { signal }),
    enabled: Boolean(issueId),
  });
}

export function useIssueComments(issueId: string | null | undefined) {
  return useQuery({
    queryKey: issueDetailKeys.comments(issueId ?? ''),
    queryFn: ({ signal }) => issuesApi.listComments(issueId as string, { signal }),
    enabled: Boolean(issueId),
  });
}
