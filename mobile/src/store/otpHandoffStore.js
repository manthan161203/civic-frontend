import { create } from 'zustand';

/**
 * Hands the phone number (and, in development, the echoed code) from the login
 * screen to the OTP screen, with the server's word on where the code went: while
 * SMS sender registration is pending the backend may email it instead
 * (OTP_DELIVERY), and the OTP screen has to say where to look.
 *
 * They used to travel as route params, which on web are query parameters:
 * `/otp?phone=+91...&devOtp=123456` sat in the address bar and the browser
 * history. Held in memory instead, they are gone when the app closes.
 */
export const useOtpHandoffStore = create((set) => ({
  phone: null,
  devOtp: null,
  deliveryMessage: null,
  start: (phone, devOtp, deliveryMessage) =>
    set({ phone, devOtp: devOtp || null, deliveryMessage: deliveryMessage || null }),
  clear: () => set({ phone: null, devOtp: null, deliveryMessage: null }),
}));
