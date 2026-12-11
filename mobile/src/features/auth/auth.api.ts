/**
 * `/api/v1/auth`: signing in and staying signed in. Every function resolves to
 * the payload itself and rejects with an `ApiError`.
 */

import type {
  AadharSendOTPResponse,
  RegisterRequest,
  SendOTPResponse,
  TokenResponse,
} from '@civic/api-types';

import { post } from '../../api/client';

export const authApi = {
  sendSignInCode: (phone: string) => post<SendOTPResponse>('/api/v1/auth/send-otp', { phone }),

  signInWithCode: (phone: string, code: string) =>
    post<TokenResponse>('/api/v1/auth/verify-otp', { phone, code }),

  signInWithPassword: (identifier: string, password: string) =>
    post<TokenResponse>('/api/v1/auth/login', { identifier, password }),

  /** `idToken` comes from Google Sign-In; a Google account Civic does not know becomes a citizen. */
  signInWithGoogle: (idToken: string) =>
    post<TokenResponse>('/api/v1/auth/google', { id_token: idToken, create_account: true }),

  sendAadhaarCode: (aadhaarNumber: string) =>
    post<AadharSendOTPResponse>('/api/v1/auth/aadhaar/send-otp', { aadhaar_number: aadhaarNumber }),

  /** `transactionId` is the `client_id` that `sendAadhaarCode` returned. */
  signInWithAadhaar: (aadhaarNumber: string, code: string, transactionId: string) =>
    post<TokenResponse>('/api/v1/auth/aadhaar/verify', {
      aadhaar_number: aadhaarNumber,
      otp: code,
      txn_id: transactionId,
    }),

  register: (body: RegisterRequest) => post<null>('/api/v1/auth/register', body),

  /**
   * Sent once, never retried behind the user's back: the server emails a new code for every
   * request, so a hidden retry of a slow answer sent duplicate codes.
   */
  requestPasswordReset: (identifier: string) =>
    post<null>('/api/v1/auth/forgot-password', { identifier }, { maxAttempts: 1 }),

  /** Checks a reset code without using it up; `resetPassword` uses it afterwards. Wrong guesses count. */
  verifyResetCode: (phone: string, code: string) =>
    post<null>('/api/v1/auth/verify-reset-code', { phone, code }),

  resetPassword: (phone: string, code: string, newPassword: string, confirmPassword: string) =>
    post<TokenResponse>('/api/v1/auth/reset-password', {
      phone,
      code,
      new_password: newPassword,
      confirm_password: confirmPassword,
    }),

  /**
   * Every other session ends and the device token is cleared, so the answer carries a fresh pair of
   * tokens for this device. `currentPassword` is left out on a forced change or for an account with
   * no password yet (`has_password` false).
   */
  changePassword: (currentPassword: string | null, newPassword: string, confirmPassword: string) =>
    post<TokenResponse>('/api/v1/auth/change-password', {
      ...(currentPassword ? { current_password: currentPassword } : {}),
      new_password: newPassword,
      confirm_password: confirmPassword,
    }),

  signOut: (refreshToken: string) => post<null>('/api/v1/auth/logout', { refresh_token: refreshToken }),
};
