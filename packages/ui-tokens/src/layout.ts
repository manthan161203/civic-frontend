/**
 * Space, radius, elevation and size for the Civic Clear design (docs/DESIGN-SYSTEM.md, section 3).
 */

/** The 4-point spacing scale. Screens use these steps and nothing in between. */
export const space = {
  0: 0,
  0.5: 2,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
} as const;

export const SCREEN_GUTTER_MOBILE = 16;
export const SCREEN_GUTTER_ADMIN = 24;

export const radius = {
  /** Tags. */
  xs: 4,
  /** Inputs, and buttons in admin. */
  sm: 6,
  md: 8,
  /** Cards, and buttons on mobile. */
  lg: 12,
  /** Sheets. */
  xl: 16,
  /** Pills and avatars. */
  full: 9999,
} as const;

export type ElevationLevel = 0 | 1 | 2 | 3;

export interface Elevation {
  /** CSS `box-shadow`; dark mode uses a lighter surface instead of a shadow. */
  readonly boxShadow: string;
  readonly offsetY: number;
  readonly blurRadius: number;
  readonly opacity: number;
  /** Android `elevation`. */
  readonly androidElevation: number;
}

const SHADOW_INK_RGB = '17 24 39';

function buildElevation(offsetY: number, blurRadius: number, opacity: number, androidElevation: number): Elevation {
  const boxShadow =
    opacity === 0 ? 'none' : `0 ${offsetY}px ${blurRadius}px rgb(${SHADOW_INK_RGB} / ${Math.round(opacity * 100)}%)`;
  return { boxShadow, offsetY, blurRadius, opacity, androidElevation };
}

export const elevation: Readonly<Record<ElevationLevel, Elevation>> = {
  /** Flat, with a border. */
  0: buildElevation(0, 0, 0, 0),
  /** Cards. */
  1: buildElevation(1, 2, 0.06, 1),
  /** Menus and popovers. */
  2: buildElevation(8, 24, 0.12, 6),
  /** Dialogs and sheets. */
  3: buildElevation(16, 48, 0.18, 12),
};

/** The smallest tap or click target, per app. WCAG 2.2 asks for 24 at least. */
export const touchTarget = { mobile: 48, admin: 40 } as const;

/** Vertical padding of an admin table row. */
export const tableRowPadding = { compact: 6, comfortable: 10 } as const;
