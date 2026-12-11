/**
 * `/api/v1/admin` moderation and outreach: citizen and AI flags, announcements, geofences and
 * geofence broadcasts. Every push is queued by the server and sent by its jobs process.
 * Resolves to the payload and rejects with an `ApiError`.
 */

import type { RequestOptions } from '@civic/api-client';
import type {
  AdminAnnouncementResponse,
  AdminFlagResponse,
  AnnouncementCreateRequest,
  AnnouncementUpdateRequest,
  FlagReviewRequest,
  GeofenceAlertCreateRequest,
  GeofenceAlertResponse,
  GeofenceCreateRequest,
  GeofenceResponse,
  GeofenceUpdateRequest,
  GeofenceWorkersResponse,
  PageResponse_AdminAnnouncementResponse_,
  PageResponse_AdminFlagResponse_,
  PageResponse_GeofenceAlertResponse_,
  PageResponse_GeofenceResponse_,
} from '@civic/api-types';

import { del, get, patch, post } from '@/api/http';

export interface FlagListParams {
  status?: string;
  page?: number;
  size?: number;
}

export interface AnnouncementListParams {
  /** Leave out expired ones (the default). */
  active_only?: boolean;
  page?: number;
  size?: number;
}

export const adminCommsApi = {
  listFlags: (params: FlagListParams = {}, options: RequestOptions = {}) =>
    get<PageResponse_AdminFlagResponse_>('/api/v1/admin/flags', { params, ...options }),

  reviewFlag: (flagId: string, status: FlagReviewRequest['status']) =>
    patch<AdminFlagResponse>(`/api/v1/admin/flags/${flagId}`, { status }),

  listAnnouncements: (params: AnnouncementListParams = {}, options: RequestOptions = {}) =>
    get<PageResponse_AdminAnnouncementResponse_>('/api/v1/admin/announcements', { params, ...options }),

  createAnnouncement: (request: AnnouncementCreateRequest) =>
    post<AdminAnnouncementResponse>('/api/v1/admin/announcements', request),

  updateAnnouncement: (announcementId: string, request: AnnouncementUpdateRequest) =>
    patch<AdminAnnouncementResponse>(`/api/v1/admin/announcements/${announcementId}`, request),

  deleteAnnouncement: (announcementId: string) => del<null>(`/api/v1/admin/announcements/${announcementId}`),

  listGeofences: (page = 1, size = 20, options: RequestOptions = {}) =>
    get<PageResponse_GeofenceResponse_>('/api/v1/admin/geofences', { params: { page, size }, ...options }),

  createGeofence: (request: GeofenceCreateRequest) => post<GeofenceResponse>('/api/v1/admin/geofences', request),

  /** Rename, move or resize a zone; only the fields sent change. */
  updateGeofence: (geofenceId: string, changes: GeofenceUpdateRequest) =>
    patch<GeofenceResponse>(`/api/v1/admin/geofences/${geofenceId}`, changes),

  deleteGeofence: (geofenceId: string) => del<null>(`/api/v1/admin/geofences/${geofenceId}`),

  /** Alerts already sent to a zone, newest first. */
  listGeofenceAlerts: (geofenceId: string, page = 1, size = 10, options: RequestOptions = {}) =>
    get<PageResponse_GeofenceAlertResponse_>(`/api/v1/admin/geofences/${geofenceId}/alerts`, {
      params: { page, size },
      ...options,
    }),

  /** Workers whose last known position is inside a zone, with how fresh that position is. */
  listGeofenceWorkers: (geofenceId: string, options: RequestOptions = {}) =>
    get<GeofenceWorkersResponse>(`/api/v1/admin/geofences/${geofenceId}/workers`, options),

  /** A broadcast to a saved zone or to an ad-hoc circle, limited to people in the admin's area. */
  sendGeofenceAlert: (request: GeofenceAlertCreateRequest) =>
    post<GeofenceAlertResponse>('/api/v1/admin/geofence-alerts', request),
};
