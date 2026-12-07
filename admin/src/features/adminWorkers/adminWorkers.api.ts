/**
 * `/api/v1/admin/workers` and `/api/v1/admin/worker-complaints`: the workers in the admin's
 * area, their locations, reports and leaderboard, and complaints citizens made about them.
 * Resolves to the payload and rejects with an `ApiError`.
 */

import type { RequestOptions } from '@civic/api-client';
import type {
  AdminWorkerLocationResponse,
  PageResponse_AdminWorkerLeaderboardEntryResponse_,
  PageResponse_UserResponse_,
  PageResponse_WorkerComplaintResponse_,
  UserResponse,
  WorkerComplaintResponse,
  WorkerComplaintReviewRequest,
  WorkerCreateRequest,
  WorkerInvitationResponse,
  WorkerReportResponse,
  WorkerUpdateRequest,
} from '@civic/api-types';

import { get, patch, post } from '@/api/http';

export interface WorkerListParams {
  page?: number;
  size?: number;
  is_online?: boolean;
  /** Omitted means active workers only. */
  is_active?: boolean;
  pending_invite?: boolean;
  ward?: string;
  department?: string;
  search?: string;
}

export interface WorkerComplaintListParams {
  status?: string;
  worker_id?: string;
  page?: number;
  size?: number;
}

export const adminWorkersApi = {
  list: (params: WorkerListParams = {}, options: RequestOptions = {}) =>
    get<PageResponse_UserResponse_>('/api/v1/admin/workers', { params, ...options }),

  /** Creates the account and emails the invitation; `temp_password` is set only when that email failed. */
  create: (request: WorkerCreateRequest) => post<WorkerInvitationResponse>('/api/v1/admin/workers', request),

  update: (workerId: string, request: WorkerUpdateRequest) =>
    patch<UserResponse>(`/api/v1/admin/workers/${workerId}`, request),

  deactivate: (workerId: string) => post<UserResponse>(`/api/v1/admin/workers/${workerId}/deactivate`),

  reactivate: (workerId: string) => post<UserResponse>(`/api/v1/admin/workers/${workerId}/reactivate`),

  /** A new temporary password and email; `temp_password` is set only when that email failed. */
  resendInvitation: (workerId: string) =>
    post<WorkerInvitationResponse>(`/api/v1/admin/workers/${workerId}/invitation`),

  listLocations: (onlineOnly = true, options: RequestOptions = {}) =>
    get<AdminWorkerLocationResponse[]>('/api/v1/admin/workers/locations', {
      params: { online_only: onlineOnly },
      ...options,
    }),

  getReport: (workerId: string, days = 30, options: RequestOptions = {}) =>
    get<WorkerReportResponse>(`/api/v1/admin/workers/${workerId}/report`, { params: { days }, ...options }),

  /** Ranked by ledger points; `days` limits the points to that window. */
  getLeaderboard: (size = 50, options: RequestOptions = {}) =>
    get<PageResponse_AdminWorkerLeaderboardEntryResponse_>('/api/v1/admin/workers/leaderboard', {
      params: { page: 1, size },
      ...options,
    }),

  listComplaints: (params: WorkerComplaintListParams = {}, options: RequestOptions = {}) =>
    get<PageResponse_WorkerComplaintResponse_>('/api/v1/admin/worker-complaints', { params, ...options }),

  reviewComplaint: (complaintId: string, review: WorkerComplaintReviewRequest) =>
    patch<WorkerComplaintResponse>(`/api/v1/admin/worker-complaints/${complaintId}`, review),
};
