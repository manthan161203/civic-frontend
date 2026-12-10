/**
 * The two extra blocks on the citizen home: the newest announcement for the reader and the
 * most upvoted open issues around their home. Both are supplementary: a failure hides the block
 * and leaves the feed working.
 */

import { useQuery } from '@tanstack/react-query';
import type { IssueResponse } from '@civic/api-types';

import { announcementsApi } from '../../announcements/announcements.api';
import { issuesApi } from '../issues.api';

/** The same radius the citizen map loads. */
const TRENDING_RADIUS_KM = 5;
const TRENDING_COUNT = 6;

export const homeKeys = {
  latestAnnouncement: ['announcements', 'latest'] as const,
  trending: (latitude: number, longitude: number) => ['issues', 'trending', latitude, longitude] as const,
};

/** The newest announcement the reader can see, or null when there is none. */
export function useLatestAnnouncement() {
  return useQuery({
    queryKey: homeKeys.latestAnnouncement,
    queryFn: async () => (await announcementsApi.list({ page: 1, size: 1 })).items[0] ?? null,
  });
}

function byUpvotes(first: IssueResponse, second: IssueResponse) {
  return (second.upvote_count || 0) - (first.upvote_count || 0);
}

/** Open issues near the citizen's home, most upvoted first; nothing without a home point. */
export function useTrendingNearby(latitude: number | null | undefined, longitude: number | null | undefined) {
  const hasPoint = typeof latitude === 'number' && typeof longitude === 'number';
  return useQuery({
    queryKey: homeKeys.trending(latitude ?? 0, longitude ?? 0),
    queryFn: async () => {
      const nearby = await issuesApi.listNearby({
        latitude: latitude as number,
        longitude: longitude as number,
        radiusKm: TRENDING_RADIUS_KM,
      });
      return [...nearby].sort(byUpvotes).slice(0, TRENDING_COUNT);
    },
    enabled: hasPoint,
  });
}
