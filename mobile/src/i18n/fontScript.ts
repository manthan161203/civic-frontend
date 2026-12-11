/**
 * Which languages Inter can draw. Inter has Latin letters only, so Gujarati and Hindi use the
 * system face (src/theme/fonts.ts).
 */

import type { AppLanguage } from '@civic/domain';

const LANGUAGES_INTER_CAN_DRAW: readonly AppLanguage[] = ['en'];

export function usesSystemFont(language: AppLanguage): boolean {
  return !LANGUAGES_INTER_CAN_DRAW.includes(language);
}
