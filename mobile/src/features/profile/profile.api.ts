/**
 * `/api/v1/me`: the signed-in user's own account. Every function resolves to
 * the payload itself and rejects with an `ApiError`.
 */

import type {
  MyDataExport,
  SendOTPResponse,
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

  /** Text a code to the new number; the number changes only once it is verified. */
  sendPhoneChangeCode: (newPhone: string) =>
    post<SendOTPResponse>('/api/v1/me/phone/send-otp', { new_phone: newPhone }),

  /** Switch to the verified number. Every session ends, this one included. */
  changeMyPhone: (newPhone: string, code: string) =>
    post<UserResponse>('/api/v1/me/phone/verify', { new_phone: newPhone, code }),

  deleteMyAccount: () => del<null>('/api/v1/me'),

  exportMyData: () => get<MyDataExport>('/api/v1/me/export'),
};
