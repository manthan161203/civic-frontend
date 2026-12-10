/**
 * Colour roles for the Civic Seva 2.0 design (docs/DESIGN-SYSTEM.md, section 3), light and dark.
 *
 * A role names what a colour is for, never what it looks like. Every pair a screen draws text
 * with meets WCAG 2.2 AA in both themes; `admin/__tests__/ui-tokens` checks it.
 */

export const COLOR_ROLES = [
  'canvas',
  'surface',
  'surface-raised',
  'surface-alt',
  'surface-tint',
  'border',
  'border-strong',
  'divider',
  'ink',
  'ink-muted',
  'ink-subtle',
  'primary',
  'primary-hover',
  'primary-soft',
  'primary-strong',
  'on-primary',
  'on-solid',
  'danger',
  'danger-soft',
  'danger-strong',
  'warning',
  'warning-soft',
  'warning-strong',
  'success',
  'success-soft',
  'success-strong',
  'info',
  'info-soft',
  'info-strong',
  'accent',
  'accent-soft',
  'accent-strong',
  'saffron',
  'saffron-soft',
  'saffron-strong',
  'on-saffron',
  'neutral',
  'neutral-soft',
  'neutral-strong',
  'chrome',
  'chrome-hover',
  'chrome-border',
  'chrome-ink',
] as const;

export type ColorRole = (typeof COLOR_ROLES)[number];
export type ColorScheme = 'light' | 'dark';
export type ColorPalette = Readonly<Record<ColorRole, string>>;

export const lightColors: ColorPalette = {
  canvas: '#f6f8fc',
  surface: '#ffffff',
  'surface-raised': '#ffffff',
  'surface-alt': '#f6f8fc',
  'surface-tint': '#eef3ff',
  border: '#e6eaf2',
  'border-strong': '#7c8597',
  divider: '#eef1f7',
  ink: '#0b1220',
  'ink-muted': '#3b4559',
  'ink-subtle': '#5f6880',
  primary: '#1d4ed8',
  'primary-hover': '#1e40af',
  'primary-soft': '#eef3ff',
  'primary-strong': '#1e3a8a',
  'on-primary': '#ffffff',
  'on-solid': '#ffffff',
  danger: '#b91c1c',
  'danger-soft': '#fde8e8',
  'danger-strong': '#991b1b',
  warning: '#92400e',
  'warning-soft': '#fef3c7',
  'warning-strong': '#78350f',
  success: '#065f46',
  'success-soft': '#dcfce7',
  'success-strong': '#064e3b',
  info: '#155e75',
  'info-soft': '#e0f2fe',
  'info-strong': '#164e63',
  accent: '#5b21b6',
  'accent-soft': '#ede9fe',
  'accent-strong': '#4c1d95',
  saffron: '#f59e0b',
  'saffron-soft': '#fff4dc',
  'saffron-strong': '#92400e',
  'on-saffron': '#1f1300',
  neutral: '#475569',
  'neutral-soft': '#f1f5f9',
  'neutral-strong': '#334155',
  chrome: '#ffffff',
  'chrome-hover': '#f1f5ff',
  'chrome-border': '#e6eaf2',
  'chrome-ink': '#3b4559',
};

export const darkColors: ColorPalette = {
  canvas: '#0b1220',
  surface: '#111a2e',
  'surface-raised': '#16213a',
  'surface-alt': '#0f1729',
  'surface-tint': '#16224a',
  border: '#22304a',
  'border-strong': '#6b7894',
  divider: '#18223a',
  ink: '#e8ecf5',
  'ink-muted': '#a3acbf',
  'ink-subtle': '#8f98ad',
  primary: '#7aa2ff',
  'primary-hover': '#9bb8ff',
  'primary-soft': '#16224a',
  'primary-strong': '#bfd1ff',
  'on-primary': '#0b1020',
  'on-solid': '#0b1020',
  danger: '#fca5a5',
  'danger-soft': '#3b1416',
  'danger-strong': '#fecaca',
  warning: '#fcd34d',
  'warning-soft': '#3a2a0b',
  'warning-strong': '#fde68a',
  success: '#6ee7b7',
  'success-soft': '#0c3326',
  'success-strong': '#a7f3d0',
  info: '#67e8f9',
  'info-soft': '#0b2e36',
  'info-strong': '#a5f3fc',
  accent: '#c4b5fd',
  'accent-soft': '#24163f',
  'accent-strong': '#ddd6fe',
  saffron: '#fbbf24',
  'saffron-soft': '#3a2a0b',
  'saffron-strong': '#fde68a',
  'on-saffron': '#1f1300',
  neutral: '#94a3b8',
  'neutral-soft': '#1a2233',
  'neutral-strong': '#cbd5e1',
  chrome: '#0d1526',
  'chrome-hover': '#16213a',
  'chrome-border': '#1e2a44',
  'chrome-ink': '#a3acbf',
};

/**
 * The brand gradient (primary blue into sky) and the saffron "civic action" gradient, as colour
 * stops for a 135-degree linear gradient. Text never sits on the sky end without a shadow or a
 * dark overlay: white on the sky stop is below 3:1.
 */
export const brandGradient: Readonly<Record<ColorScheme, readonly string[]>> = {
  light: ['#1d4ed8', '#2563eb', '#0ea5e9'],
  dark: ['#1e3a8a', '#1d4ed8', '#0369a1'],
};

export const saffronGradient: Readonly<Record<ColorScheme, readonly string[]>> = {
  light: ['#fbbf24', '#f59e0b'],
  dark: ['#fcd34d', '#fbbf24'],
};

export const colorsByScheme: Readonly<Record<ColorScheme, ColorPalette>> = {
  light: lightColors,
  dark: darkColors,
};

/**
 * Chart series colours, in the order series take them; a seventh series folds into "Other".
 * Checked with the dataviz palette validator on our surfaces (2026-12-04): every adjacent pair
 * clears the colour-blind and normal-vision floors in both modes. In light mode four sit under
 * 3:1 against white, so every chart keeps its legend or direct labels.
 */
export const CHART_SERIES_COUNT = 6;

export const lightChartColors: readonly string[] = [
  '#257de0',
  '#f47230',
  '#00b894',
  '#f2a600',
  '#ee7fac',
  '#008a17',
];

export const darkChartColors: readonly string[] = [
  '#338ced',
  '#e76624',
  '#00a888',
  '#d28e05',
  '#e24d8b',
  '#0aac23',
];

/** The colour families a status, priority or badge can take. */
export type Tone = 'primary' | 'danger' | 'warning' | 'success' | 'info' | 'accent' | 'neutral';

/**
 * One mapping from issue status to tone, for both apps. `@civic/domain` holds the labels.
 * Escalated and blocked are flags in the backend, not statuses, but both apps show them as pills.
 */
export const ISSUE_STATUS_TONES: Readonly<Record<string, Tone>> = {
  open: 'danger',
  assigned: 'info',
  in_progress: 'warning',
  resolved: 'success',
  closed: 'neutral',
  escalated: 'accent',
  blocked: 'danger',
  rejected: 'neutral',
};
