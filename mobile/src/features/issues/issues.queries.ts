/** TanStack Query hooks and keys for issues. */

import { useQuery } from '@tanstack/react-query';

import { issuesApi } from './issues.api';

export const issueKeys = {
  all: ['issues'] as const,
  wardHealth: (ward: string) => ['issues', 'ward-health', ward] as const,
  detail: (issueId: string) => ['issues', 'detail', issueId] as const,
  timeline: (issueId: string) => ['issues', 'timeline', issueId] as const,
};

/** The ward health score for the home banner; nothing is fetched without a ward. */
export function useWardHealth(wardName: string | null | undefined) {
  return useQuery({
    queryKey: issueKeys.wardHealth(wardName ?? ''),
    queryFn: () => issuesApi.getWardHealth(wardName as string),
    enabled: Boolean(wardName),
  });
}

/** One issue; nothing is fetched without an id. */
export function useIssue(issueId: string | null | undefined) {
  return useQuery({
    queryKey: issueKeys.detail(issueId ?? ''),
    queryFn: () => issuesApi.get(issueId as string),
    enabled: Boolean(issueId),
  });
}

/** What happened to one issue, oldest first. */
export function useIssueTimeline(issueId: string | null | undefined) {
  return useQuery({
    queryKey: issueKeys.timeline(issueId ?? ''),
    queryFn: () => issuesApi.getTimeline(issueId as string),
    enabled: Boolean(issueId),
  });
}
