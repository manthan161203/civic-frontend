/**
 * `/api/v1/rewards`: the signed-in user's points, rank and badges, the leaderboards and the
 * badge catalogue. Every function resolves to the payload and rejects with an `ApiError`.
 */

import type {
  BadgeDefinitionResponse,
  PageResponse_LeaderboardEntryResponse_,
  RewardSummaryResponse,
} from '@civic/api-types';

import { get } from '../../api/client';

export type RankedRole = 'citizen' | 'worker';

export interface LeaderboardParams {
  page?: number;
  size?: number;
  /** Points earned in the last `days`; all time when omitted. */
  days?: number;
}

export const rewardsApi = {
  getMine: () => get<RewardSummaryResponse>('/api/v1/rewards/me'),

  listLeaderboard: (role: RankedRole, params: LeaderboardParams = {}) =>
    get<PageResponse_LeaderboardEntryResponse_>('/api/v1/rewards/leaderboard', { params: { role, ...params } }),

  listBadges: (role?: RankedRole) =>
    get<BadgeDefinitionResponse[]>('/api/v1/rewards/badges', { params: role ? { role } : {} }),
};
