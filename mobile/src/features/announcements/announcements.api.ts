/**
 * `/api/v1/announcements` and `/api/v1/me/ward-subscriptions`: what announcements a reader
 * sees, and the wards they follow. Every function resolves to the payload and rejects with an
 * `ApiError`.
 */

import type { PageResponse_AnnouncementResponse_, WardSubscriptionResponse } from '@civic/api-types';

import { del, get, put } from '../../api/client';

export interface AnnouncementListParams {
  ward_id?: string;
  taluka_id?: string;
  district_id?: string;
  page?: number;
  size?: number;
}

export const announcementsApi = {
  list: (params: AnnouncementListParams = {}) =>
    get<PageResponse_AnnouncementResponse_>('/api/v1/announcements', { params }),

  listSubscriptions: () => get<WardSubscriptionResponse[]>('/api/v1/me/ward-subscriptions'),

  /** Following a ward twice is not an error: the second call changes nothing. */
  subscribe: (wardId: string) => put<WardSubscriptionResponse>(`/api/v1/me/ward-subscriptions/${wardId}`),

  unsubscribe: (wardId: string) => del<null>(`/api/v1/me/ward-subscriptions/${wardId}`),
};
