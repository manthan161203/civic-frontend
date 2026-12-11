/**
 * Space, radius, elevation and size for the Civic Seva 2.0 design (docs/DESIGN-SYSTEM.md, section 3).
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

/**
 * The mobile app's web build on a wide window: the citizen and worker screens sit in a centred
 * column this wide, once the window is wider than the breakpoint, instead of stretching.
 */
export const mobileWebColumn = { maxWidth: 720, breakpoint: 768 } as const;

export const radius = {
  /** Tags. */
  xs: 6,
  /** Inputs and other controls. */
  sm: 12,
  md: 16,
  /** Cards. */
  lg: 20,
  /** Sheets and dialogs. */
  xl: 24,
  /** Pills, buttons, chips and avatars. */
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

const SHADOW_INK_RGB = '15 23 42';

function buildElevation(offsetY: number, blurRadius: number, opacity: number, androidElevation: number): Elevation {
  const boxShadow =
    opacity === 0 ? 'none' : `0 ${offsetY}px ${blurRadius}px rgb(${SHADOW_INK_RGB} / ${Math.round(opacity * 100)}%)`;
  return { boxShadow, offsetY, blurRadius, opacity, androidElevation };
}

export const elevation: Readonly<Record<ElevationLevel, Elevation>> = {
  /** Flat, with a border. */
  0: buildElevation(0, 0, 0, 0),
  /** Cards. */
  1: buildElevation(2, 8, 0.06, 2),
  /** Menus, popovers and raised cards. */
  2: buildElevation(12, 28, 0.1, 6),
  /** Dialogs and sheets. */
  3: buildElevation(24, 60, 0.16, 12),
};

/** The smallest tap or click target, per app. WCAG 2.2 asks for 24 at least. */
export const touchTarget = { mobile: 48, admin: 40 } as const;

/** Vertical padding of an admin table row. */
export const tableRowPadding = { compact: 6, comfortable: 10 } as const;
