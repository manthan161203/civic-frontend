/**
 * Colour roles for the Civic Clear design (docs/DESIGN-SYSTEM.md, section 3), light and dark.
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
  canvas: '#f8fafc',
  surface: '#ffffff',
  'surface-raised': '#ffffff',
  'surface-alt': '#f8fafc',
  'surface-tint': '#eff4ff',
  border: '#e5e7eb',
  'border-strong': '#7c8597',
  divider: '#f1f5f9',
  ink: '#111827',
  'ink-muted': '#4b5563',
  'ink-subtle': '#6b7280',
  primary: '#1d4ed8',
  'primary-hover': '#1e40af',
  'primary-soft': '#eff4ff',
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
  'success-soft': '#d1fae5',
  'success-strong': '#064e3b',
  info: '#155e75',
  'info-soft': '#cffafe',
  'info-strong': '#164e63',
  accent: '#5b21b6',
  'accent-soft': '#ede9fe',
  'accent-strong': '#4c1d95',
  neutral: '#475569',
  'neutral-soft': '#f1f5f9',
  'neutral-strong': '#334155',
  chrome: '#0f172a',
  'chrome-hover': '#1e293b',
  'chrome-border': '#1e293b',
  'chrome-ink': '#94a3b8',
};

export const darkColors: ColorPalette = {
  canvas: '#070b14',
  surface: '#0b1020',
  'surface-raised': '#111830',
  'surface-alt': '#0f1528',
  'surface-tint': '#16224a',
  border: '#222a3d',
  'border-strong': '#5b6780',
  divider: '#161d2e',
  ink: '#e8ecf5',
  'ink-muted': '#a3acbf',
  'ink-subtle': '#8a93a8',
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
  neutral: '#94a3b8',
  'neutral-soft': '#1a2233',
  'neutral-strong': '#cbd5e1',
  chrome: '#050811',
  'chrome-hover': '#111830',
  'chrome-border': '#1a2233',
  'chrome-ink': '#a3acbf',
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
