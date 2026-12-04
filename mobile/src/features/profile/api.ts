/**
 * `/api/v1/me`: the signed-in user's own account. Every function resolves to
 * the payload itself and rejects with an `ApiError`.
 */

import type {
  MyDataExport,
  UpdateProfileRequest,
  UserResponse,
} from '@civic/api-types';

import { del, get, patch, post } from '../../api/client';

export const profileApi = {
  getMyProfile: () => get<UserResponse>('/api/v1/me'),

  /** Only the fields sent change. A home ward is for citizens only. */
  updateMyProfile: (changes: UpdateProfileRequest) => patch<UserResponse>('/api/v1/me', changes),

  uploadMyPhoto: (formData: FormData) =>
    post<UserResponse>('/api/v1/me/photo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),

  deleteMyAccount: () => del<null>('/api/v1/me'),

  exportMyData: () => get<MyDataExport>('/api/v1/me/export'),
};
