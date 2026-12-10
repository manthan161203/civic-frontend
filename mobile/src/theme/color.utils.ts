/**
 * Translucent versions of token colours: glass buttons on the brand gradient, the dark scrim on
 * a photo. Only token colours go in, so no new colour value enters the app this way.
 */

/** `#rrggbb` (or `#rgb`) with an alpha between 0 and 1, as an `rgba()` string. */
export function withAlpha(hexColor: string, alpha: number): string {
  const digits = hexColor.replace('#', '');
  const full = digits.length === 3 ? digits.split('').map((digit) => digit + digit).join('') : digits;
  const red = parseInt(full.slice(0, 2), 16);
  const green = parseInt(full.slice(2, 4), 16);
  const blue = parseInt(full.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}
