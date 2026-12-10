/**
 * Colours and shared styling for charts and map markers, as CSS variables, so they follow the
 * light or dark theme. The values live in @civic/ui-tokens (see CHART_SERIES_COUNT there for how
 * they were checked). The recharts props below give every chart the Civic Seva 2.0 look: soft
 * gridlines, no axis lines, quiet axis text, rounded bars and a tooltip drawn as a surface card.
 */

import { ISSUE_TYPES } from '@civic/domain';
import { CHART_SERIES_COUNT, ISSUE_STATUS_TONES } from '@civic/ui-tokens';

/** Gridlines: the softest rule colour, horizontal only (pass `vertical={false}`). */
export const CHART_GRID_COLOR = 'var(--color-divider)';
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

/** Spread onto <XAxis> and <YAxis>: no axis or tick lines, small quiet labels. */
export const CHART_AXIS_PROPS = {
  axisLine: false,
  tickLine: false,
  tick: { fontSize: 12, fill: 'var(--color-ink-subtle)' },
  tickMargin: 8,
} as const;

/** Spread onto <CartesianGrid>. */
export const CHART_GRID_PROPS = {
  stroke: CHART_GRID_COLOR,
  strokeDasharray: '0',
  vertical: false,
} as const;

/** Spread onto recharts <Tooltip>: a raised surface card with the theme's border and shadow. */
export const CHART_TOOLTIP_PROPS = {
  contentStyle: {
    background: 'var(--color-surface-raised)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-control)',
    boxShadow: 'var(--shadow-elevation-2)',
    color: 'var(--color-ink)',
    fontSize: 13,
    padding: '8px 12px',
  },
  labelStyle: { color: 'var(--color-ink-subtle)', fontWeight: 600, marginBottom: 4 },
  itemStyle: { color: 'var(--color-ink)', padding: 0 },
  cursor: { fill: 'var(--color-surface-alt)', stroke: 'var(--color-border)' },
} as const;

/** Spread onto <Legend>: small round keys in the muted ink. */
export const CHART_LEGEND_PROPS = {
  iconType: 'circle',
  iconSize: 8,
  wrapperStyle: { fontSize: 12, color: 'var(--color-ink-muted)', paddingTop: 12 },
} as const;

/** Rounded tops for vertical bars, and rounded ends for horizontal ones. */
export const CHART_BAR_RADIUS: [number, number, number, number] = [8, 8, 0, 0];
export const CHART_BAR_RADIUS_HORIZONTAL: [number, number, number, number] = [0, 8, 8, 0];

/** The id of an area's vertical fade, for a <linearGradient> in the chart's <defs>. */
export function areaGradientId(name: string): string {
  return `civic-area-${name.replace(/[^a-z0-9_-]/gi, '-')}`;
}
