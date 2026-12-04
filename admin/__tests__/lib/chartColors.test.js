/** Chart colours: fixed order, never cycled, and statuses keep their own tone. */

import { ISSUE_TYPES } from '@civic/domain';
import { CHART_SERIES_COUNT } from '@civic/ui-tokens';

import {
  CHART_OTHER_COLOR,
  issueTypeColor,
  priorityColor,
  seriesColor,
  statusColor,
} from '@/lib/chartColors';

describe('chart colours', () => {
  it('give each series its own colour and never reuse one', () => {
    const colours = Array.from({ length: CHART_SERIES_COUNT }, (_, index) => seriesColor(index));
    expect(new Set(colours).size).toBe(CHART_SERIES_COUNT);
    expect(seriesColor(CHART_SERIES_COUNT)).toBe(CHART_OTHER_COLOR);
  });

  it('give every real issue type a distinct colour, and "other" the neutral one', () => {
    const named = ISSUE_TYPES.filter((type) => type !== 'other').map(issueTypeColor);
    expect(new Set(named).size).toBe(named.length);
    expect(named).not.toContain(CHART_OTHER_COLOR);
    expect(issueTypeColor('other')).toBe(CHART_OTHER_COLOR);
  });

  it('colour a status and a priority by their tone', () => {
    expect(statusColor('resolved')).toBe('var(--color-success)');
    expect(statusColor('open')).toBe('var(--color-danger)');
    expect(priorityColor('urgent')).toBe('var(--color-accent)');
    expect(priorityColor('unknown')).toBe(CHART_OTHER_COLOR);
  });
});
