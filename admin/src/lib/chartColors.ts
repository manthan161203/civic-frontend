/**
 * Colours for charts and map markers, as CSS variables, so they follow the light or dark theme.
 * The values live in @civic/ui-tokens (see CHART_SERIES_COUNT there for how they were checked).
 */

import { ISSUE_TYPES } from '@civic/domain';
import { CHART_SERIES_COUNT, ISSUE_STATUS_TONES } from '@civic/ui-tokens';

export const CHART_GRID_COLOR = 'var(--color-border)';
/** Everything past the last series colour, and the "other" bucket. */
export const CHART_OTHER_COLOR = 'var(--color-neutral)';

/** The colour of series ``index``; series are never cycled, extras share the "other" colour. */
export function seriesColor(index: number): string {
  return index < CHART_SERIES_COUNT ? `var(--color-chart-${index + 1})` : CHART_OTHER_COLOR;
}

/** An issue status's own tone, so a status looks the same in a chart as in its pill. */
export function statusColor(status: string): string {
  const tone = ISSUE_STATUS_TONES[status];
  return tone ? `var(--color-${tone})` : CHART_OTHER_COLOR;
}

const PRIORITY_TONES: Record<string, string> = {
  low: 'success',
  medium: 'warning',
  high: 'danger',
  urgent: 'accent',
};

export function priorityColor(priority: string): string {
  const tone = PRIORITY_TONES[priority];
  return tone ? `var(--color-${tone})` : CHART_OTHER_COLOR;
}

/** One fixed colour per issue type, in the domain's order; "other" is neutral. */
export function issueTypeColor(issueType: string): string {
  if (issueType === 'other') {
    return CHART_OTHER_COLOR;
  }
  const index = (ISSUE_TYPES as readonly string[]).indexOf(issueType);
  return index === -1 ? CHART_OTHER_COLOR : seriesColor(index);
}
