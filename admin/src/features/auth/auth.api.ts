/**
 * `/api/v1/auth` for the admin console. Every function resolves to the payload
 * itself and rejects with an `ApiError`.
 */

import type { SendOTPResponse, TokenResponse } from '@civic/api-types';

import { post } from '@/api/http';

export const authApi = {
  sendSignInCode: (phone: string) => post<SendOTPResponse>('/api/v1/auth/send-otp', { phone }),

  signInWithCode: (phone: string, code: string) =>
    post<TokenResponse>('/api/v1/auth/verify-otp', { phone, code }),

  /** A forced change (first sign-in) sends no current password. */
  changePassword: (currentPassword: string | undefined, newPassword: string, confirmPassword: string) =>
    post<null>('/api/v1/auth/change-password', {
      current_password: currentPassword,
      new_password: newPassword,
      confirm_password: confirmPassword,
    }),

  signOut: (refreshToken: string) => post<null>('/api/v1/auth/logout', { refresh_token: refreshToken }),
};
