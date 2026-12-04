/** TanStack Query hooks and keys for issues. */

import { useQuery } from '@tanstack/react-query';

import { issuesApi } from './issues.api';

export const issueKeys = {
  all: ['issues'] as const,
  wardHealth: (ward: string) => ['issues', 'ward-health', ward] as const,
};

/** The ward health score for the home banner; nothing is fetched without a ward. */
export function useWardHealth(wardName: string | null | undefined) {
  return useQuery({
    queryKey: issueKeys.wardHealth(wardName ?? ''),
    queryFn: () => issuesApi.getWardHealth(wardName as string),
    enabled: Boolean(wardName),
  });
}
