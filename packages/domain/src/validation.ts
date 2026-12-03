/**
 * Input checks both apps run before calling the API. The backend validates too;
 * these only give the user a faster, clearer message.
 */

// Something@something.something, no spaces: deliberately loose, since the
// server is the real check and a strict pattern rejects valid addresses.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email.trim());
}
