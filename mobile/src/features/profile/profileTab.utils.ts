/** Small helpers shared by the profile's Complaints and Surveys tabs. */

import { formatDate as formatDomainDate } from '@civic/domain';

export type { Tone } from '@civic/ui-tokens';

/** The date a complaint or survey was sent, in the reader's locale, or nothing when it has none. */
export function formatDate(value: string | null | undefined, localeTag: string): string {
  return value ? formatDomainDate(value, localeTag) : '';
}
