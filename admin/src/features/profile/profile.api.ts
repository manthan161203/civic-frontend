/**
 * `/api/v1/me` for the admin console. Every function resolves to the payload
 * itself and rejects with an `ApiError`.
 */

import type { SendOTPResponse, UpdateProfileRequest, UserResponse } from '@civic/api-types';

import { get, patch, post } from '@/api/http';

export const profileApi = {
  getMyProfile: (config: { signal?: AbortSignal } = {}) => get<UserResponse>('/api/v1/me', config),

  /** An admin's ward, taluka and district are assigned through /admin/admins, never here. */
  updateMyProfile: (changes: UpdateProfileRequest) => patch<UserResponse>('/api/v1/me', changes),

  sendPhoneChangeCode: (newPhone: string) =>
    post<SendOTPResponse>('/api/v1/me/phone/send-otp', { new_phone: newPhone }),

  changeMyPhone: (newPhone: string, code: string) =>
    post<UserResponse>('/api/v1/me/phone/verify', { new_phone: newPhone, code }),
};
