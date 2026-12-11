/**
 * `/api/v1/admin` overrides (the super admin's temporary grants of another area, with their
 * audit log) and messages between admins. Resolves to the payload and rejects with an
 * `ApiError`.
 */

import type { RequestOptions } from '@civic/api-client';
import type {
  AdminMessageResponse,
  AdminMessageSendRequest,
  MessageRecipientResponse,
  OverrideGrantRequest,
  OverrideResponse,
  PageResponse_AdminMessageResponse_,
  PageResponse_OverrideLogEntryResponse_,
  PageResponse_OverrideResponse_,
  UnreadCountResponse,
} from '@civic/api-types';

import { get, post } from '@/api/http';

export const adminOversightApi = {
  /** Live grants only: not revoked, not expired. */
  listOverrides: (page = 1, size = 20, options: RequestOptions = {}) =>
    get<PageResponse_OverrideResponse_>('/api/v1/admin/overrides', { params: { page, size }, ...options }),

  grantOverride: (request: OverrideGrantRequest) => post<OverrideResponse>('/api/v1/admin/overrides', request),

  revokeOverride: (overrideId: string) => post<OverrideResponse>(`/api/v1/admin/overrides/${overrideId}/revoke`),

  listOverrideAudit: (page = 1, size = 50, options: RequestOptions = {}) =>
    get<PageResponse_OverrideLogEntryResponse_>('/api/v1/admin/overrides/audit-log', {
      params: { page, size },
      ...options,
    }),

  /**
   * Who this admin may write to: the admins above them up to the super admin, and those in their
   * area below. Sending to anyone else is refused (403), except a reply to someone who wrote.
   */
  listMessageRecipients: (options: RequestOptions = {}) =>
    get<MessageRecipientResponse[]>('/api/v1/admin/messages/recipients', options),

  sendMessage: (request: AdminMessageSendRequest) => post<AdminMessageResponse>('/api/v1/admin/messages', request),

  listInbox: (page = 1, size = 20, options: RequestOptions = {}) =>
    get<PageResponse_AdminMessageResponse_>('/api/v1/admin/messages/inbox', { params: { page, size }, ...options }),

  listSent: (page = 1, size = 20, options: RequestOptions = {}) =>
    get<PageResponse_AdminMessageResponse_>('/api/v1/admin/messages/sent', { params: { page, size }, ...options }),

  /** Reading a message received marks it read. */
  getMessage: (messageId: string) => get<AdminMessageResponse>(`/api/v1/admin/messages/${messageId}`),

  getUnreadCount: () => get<UnreadCountResponse>('/api/v1/admin/messages/unread-count'),
};
