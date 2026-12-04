/**
 * Indian mobile numbers. The backend stores and expects E.164 (`+919876543210`); people type
 * ten digits, sometimes with a leading 0 or 91, spaces or dashes.
 */

const LOCAL_DIGITS = 10;
const COUNTRY_CODE = '91';
const MOBILE_FIRST_DIGIT = /^[6-9]/;

/** The ten local digits of ``input``, or null when it is not an Indian mobile number. */
export function toLocalPhoneDigits(input: string | null | undefined): string | null {
  let digits = String(input ?? '').replace(/\D/g, '');
  if (digits.length === LOCAL_DIGITS + COUNTRY_CODE.length && digits.startsWith(COUNTRY_CODE)) {
    digits = digits.slice(COUNTRY_CODE.length);
  } else if (digits.length === LOCAL_DIGITS + 1 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }
  return digits.length === LOCAL_DIGITS && MOBILE_FIRST_DIGIT.test(digits) ? digits : null;
}

/** ``input`` as `+91XXXXXXXXXX`, or null when it is not an Indian mobile number. */
export function toE164IndianPhone(input: string | null | undefined): string | null {
  const digits = toLocalPhoneDigits(input);
  return digits ? `+${COUNTRY_CODE}${digits}` : null;
}
