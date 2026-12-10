/**
 * @civic/ui-tokens: every colour pair a screen draws text with meets WCAG 2.2 AA in both themes,
 * and admin/app/tokens.css carries every role. Run from the admin suite because mobile has no
 * test runner yet.
 */

import { readFileSync } from 'node:fs';
import path from 'node:path';

import {
  CHART_SERIES_COUNT,
  COLOR_ROLES,
  darkChartColors,
  lightChartColors,
  ISSUE_STATUS_TONES,
  MIN_FONT_SIZE,
  darkColors,
  lightColors,
  mobileTypeScale,
  spring,
  typeScale,
} from '@civic/ui-tokens';

const TEXT_CONTRAST = 4.5;
const CONTROL_EDGE_CONTRAST = 3;

function channel(value) {
  const share = value / 255;
  return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
}

function luminance(hex) {
  const [red, green, blue] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
  return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue);
}

function contrast(first, second) {
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

const TEXT_PAIRS = [
  ['ink', 'surface'],
  ['ink', 'canvas'],
  ['ink', 'surface-alt'],
  ['ink', 'surface-raised'],
  ['ink-muted', 'surface'],
  ['ink-muted', 'surface-alt'],
  ['ink-subtle', 'surface'],
  ['primary', 'surface'],
  ['primary', 'primary-soft'],
  ['primary-strong', 'primary-soft'],
  ['on-primary', 'primary'],
  ...['danger', 'warning', 'success', 'info', 'accent', 'neutral'].map((tone) => ['on-solid', tone]),
  ['chrome-ink', 'chrome'],
  ['on-saffron', 'saffron'],
  ['saffron-strong', 'saffron-soft'],
  ['saffron-strong', 'surface'],
  ...['danger', 'warning', 'success', 'info', 'accent', 'neutral'].flatMap((tone) => [
    [tone, `${tone}-soft`],
    [`${tone}-strong`, `${tone}-soft`],
    [tone, 'surface'],
  ]),
];

describe.each([
  ['light', lightColors],
  ['dark', darkColors],
])('%s colours', (_scheme, palette) => {
  it('define every role', () => {
    expect(Object.keys(palette).sort()).toEqual([...COLOR_ROLES].sort());
  });

  it.each(TEXT_PAIRS)('%s on %s meets AA for text', (text, background) => {
    expect(contrast(palette[text], palette[background])).toBeGreaterThanOrEqual(TEXT_CONTRAST);
  });

  it('gives control edges 3:1 against the surface', () => {
    expect(contrast(palette['border-strong'], palette.surface)).toBeGreaterThanOrEqual(
      CONTROL_EDGE_CONTRAST,
    );
  });
});

describe('chart colours', () => {
  it('have one light and one dark step per series', () => {
    expect(lightChartColors).toHaveLength(CHART_SERIES_COUNT);
    expect(darkChartColors).toHaveLength(CHART_SERIES_COUNT);
    expect(new Set(lightChartColors).size).toBe(CHART_SERIES_COUNT);
  });
});

describe('status tones', () => {
  it('name a colour family that exists', () => {
    for (const tone of Object.values(ISSUE_STATUS_TONES)) {
      expect(COLOR_ROLES).toContain(`${tone}-soft`);
    }
  });
});

describe('type', () => {
  it('never goes below the minimum size', () => {
    for (const style of [...Object.values(typeScale), ...Object.values(mobileTypeScale)]) {
      expect(style.fontSize).toBeGreaterThanOrEqual(MIN_FONT_SIZE);
    }
  });
});

describe('springs', () => {
  it('turn a damping ratio into the coefficient Motion and Reanimated take', () => {
    // 2 × 0.9 × √700 = 47.6, the worked example in docs/DESIGN-SYSTEM.md.
    expect(spring.spatialDefault.damping).toBe(47.6);
    expect(spring.effectsFast.damping).toBeCloseTo(2 * Math.sqrt(3800), 1);
  });
});

describe('admin/app/tokens.css', () => {
  const css = readFileSync(path.join(__dirname, '../../app/tokens.css'), 'utf8');

  it('carries every chart series colour in light and dark', () => {
    for (let series = 1; series <= CHART_SERIES_COUNT; series += 1) {
      expect(css.match(new RegExp(`--color-chart-${series}:`, 'g'))).toHaveLength(2);
    }
  });

  it('emits every variable, including those only var() reads', () => {
    // Without `static`, Tailwind v4 drops theme variables no utility class uses, and the
    // chart and map colours read through var() came out empty.
    expect(css).toContain('@theme static {');
  });

  it('starts light and lets the dark block override it', () => {
    expect(css.indexOf('color-scheme: light')).toBeLessThan(css.indexOf('color-scheme: dark'));
  });

  it.each(COLOR_ROLES)('carries --color-%s in light and dark', (role) => {
    expect(css.match(new RegExp(`--color-${role}:`, 'g'))).toHaveLength(2);
  });
});
