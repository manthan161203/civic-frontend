/**
 * `/api/v1/auth` for the admin console. Every function resolves to the payload
 * itself and rejects with an `ApiError`.
 */

import type { SendOTPResponse, TokenResponse } from '@civic/api-types';

import { post } from '@/api/http';

export const authApi = {
  sendSignInCode: (phone: string) => post<SendOTPResponse>('/api/v1/auth/send-otp', { phone }),

  /**
   * Sign in with a Google ID token. `create_account: false`: a Google account no admin uses is
   * refused (401) instead of becoming a citizen account.
   */
  signInWithGoogle: (idToken: string) =>
    post<TokenResponse>('/api/v1/auth/google', { id_token: idToken, create_account: false }),

  signInWithCode: (phone: string, code: string) =>
    post<TokenResponse>('/api/v1/auth/verify-otp', { phone, code }),

  /**
   * A forced change (first sign-in) and a first password (`has_password` false) send no current
   * password. Other sessions end; this one gets new tokens (new cookies, CSRF included, in
   * cookie mode), so the caller stays signed in.
   */
  changePassword: (currentPassword: string | undefined, newPassword: string, confirmPassword: string) =>
    post<TokenResponse>('/api/v1/auth/change-password', {
      current_password: currentPassword,
      new_password: newPassword,
      confirm_password: confirmPassword,
    }),

  /** Without a token (cookie sign-in) the backend ends the session in the refresh cookie. */
  signOut: (refreshToken?: string) =>
    post<null>('/api/v1/auth/logout', refreshToken ? { refresh_token: refreshToken } : {}),
};
