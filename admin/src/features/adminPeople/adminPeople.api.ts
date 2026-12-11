/**
 * `/api/v1/admin` people: citizens in the admin's area, the sub-admins below them, role
 * changes and account deletion. Resolves to the payload and rejects with an `ApiError`.
 */

import type { RequestOptions } from '@civic/api-client';
import type {
  AccountActiveResponse,
  CitizenProfileResponse,
  PageResponse_CitizenSummaryResponse_,
  PageResponse_UserResponse_,
  SubAdminCreateRequest,
  SubAdminUpdateRequest,
  UserResponse,
} from '@civic/api-types';

import { del, get, patch, post } from '@/api/http';

export interface PeopleListParams {
  page?: number;
  size?: number;
  search?: string;
}

export interface CitizenListParams extends PeopleListParams {
  ward?: string;
}

export interface SubAdminListParams extends PeopleListParams {
  role?: string;
}

export const adminPeopleApi = {
  listCitizens: (params: CitizenListParams = {}, options: RequestOptions = {}) =>
    get<PageResponse_CitizenSummaryResponse_>('/api/v1/admin/citizens', { params, ...options }),

  getCitizen: (citizenId: string, options: RequestOptions = {}) =>
    get<CitizenProfileResponse>(`/api/v1/admin/citizens/${citizenId}`, options),

  deactivateCitizen: (citizenId: string) =>
    post<AccountActiveResponse>(`/api/v1/admin/citizens/${citizenId}/deactivate`),

  reactivateCitizen: (citizenId: string) =>
    post<AccountActiveResponse>(`/api/v1/admin/citizens/${citizenId}/reactivate`),

  /** Sub-admins below the caller; at most 100 a page. */
  listAdmins: (params: SubAdminListParams = {}, options: RequestOptions = {}) =>
    get<PageResponse_UserResponse_>('/api/v1/admin/admins', { params, ...options }),

  createAdmin: (request: SubAdminCreateRequest) => post<UserResponse>('/api/v1/admin/admins', request),

  /** Only the fields sent change. */
  updateAdmin: (adminId: string, request: SubAdminUpdateRequest) =>
    patch<UserResponse>(`/api/v1/admin/admins/${adminId}`, request),

  /** Deactivates the account for good: sessions end, the record stays. Admins come back with `reactivateAdmin`. */
  deleteUser: (userId: string) => del<null>(`/api/v1/admin/users/${userId}`),

  /** Undo removing a sub-admin: they may sign in again. */
  reactivateAdmin: (adminId: string) => post<UserResponse>(`/api/v1/admin/admins/${adminId}/reactivate`),
};
