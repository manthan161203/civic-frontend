import { create } from 'zustand';

/**
 * Hands the phone number (and, in development, the echoed code) from the login
 * screen to the OTP screen.
 *
 * They used to travel as route params, which on web are query parameters:
 * `/otp?phone=+91...&devOtp=123456` sat in the address bar and the browser
 * history. Held in memory instead, they are gone when the app closes.
 */
export const useOtpHandoffStore = create((set) => ({
  phone: null,
  devOtp: null,
  start: (phone, devOtp) => set({ phone, devOtp: devOtp || null }),
  clear: () => set({ phone: null, devOtp: null }),
}));
