/**
 * `/api/v1/me/notifications`: the signed-in user's inbox. Every function resolves to the
 * payload and rejects with an `ApiError`.
 */

import type {
  NotificationCountResponse,
  NotificationsChangedResponse,
  PageResponse_NotificationResponse_,
} from '@civic/api-types';

import { del, get, post } from '../../api/client';

export const notificationsApi = {
  list: (params: { page?: number; size?: number; unread_only?: boolean } = {}) =>
    get<PageResponse_NotificationResponse_>('/api/v1/me/notifications', { params }),

  count: () => get<NotificationCountResponse>('/api/v1/me/notifications/count'),

  readAll: () => post<NotificationsChangedResponse>('/api/v1/me/notifications/read-all'),

  readOne: (notificationId: string) => post<null>(`/api/v1/me/notifications/${notificationId}/read`),

  deleteOne: (notificationId: string) => del<null>(`/api/v1/me/notifications/${notificationId}`),

  deleteAll: () => del<NotificationsChangedResponse>('/api/v1/me/notifications'),
};
