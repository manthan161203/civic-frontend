/**
 * `/api/v1/me/notifications`: the signed-in admin's own alerts (an issue needs a worker, SOS,
 * reopened, escalated, blocked, disputed, a complaint, an AI quality failure). The server writes
 * them; the console only reads, marks and deletes. Resolves to the payload and rejects with an
 * `ApiError`.
 */

import type { RequestOptions } from '@civic/api-client';
import type {
  NotificationCountResponse,
  NotificationsChangedResponse,
  PageResponse_NotificationResponse_,
} from '@civic/api-types';

import { del, get, post } from '@/api/http';

export interface NotificationListParams {
  unread_only?: boolean;
  page?: number;
  size?: number;
}

export const notificationsApi = {
  /** Newest first. */
  list: (params: NotificationListParams = {}, options: RequestOptions = {}) =>
    get<PageResponse_NotificationResponse_>('/api/v1/me/notifications', { params, ...options }),

  /** `unread` drives the header badge; `total` counts read ones too. */
  getCount: (options: RequestOptions = {}) =>
    get<NotificationCountResponse>('/api/v1/me/notifications/count', options),

  markRead: (notificationId: string) => post<null>(`/api/v1/me/notifications/${notificationId}/read`),

  markAllRead: () => post<NotificationsChangedResponse>('/api/v1/me/notifications/read-all'),

  delete: (notificationId: string) => del<null>(`/api/v1/me/notifications/${notificationId}`),
};
