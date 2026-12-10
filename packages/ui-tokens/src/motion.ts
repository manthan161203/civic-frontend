/**
 * Motion for the Civic Seva 2.0 design (docs/DESIGN-SYSTEM.md, sections 3 and 4), from Material 3's
 * motion tokens (androidx MotionTokens.kt and StandardMotionTokens.kt, 2026-11-24).
 */

/** Milliseconds. */
export const duration = {
  short1: 50,
  short2: 100,
  short3: 150,
  short4: 200,
  medium1: 250,
  medium2: 300,
  medium3: 350,
  medium4: 400,
  long1: 450,
  long2: 500,
  long3: 550,
  long4: 600,
} as const;

export type EasingName =
  | 'emphasized'
  | 'emphasizedDecelerate'
  | 'emphasizedAccelerate'
  | 'standard'
  | 'standardDecelerate'
  | 'standardAccelerate'
  | 'linear';

export type CubicBezier = readonly [number, number, number, number];

export const easing: Readonly<Record<EasingName, CubicBezier>> = {
  /** The default. */
  emphasized: [0.2, 0, 0, 1],
  /** Things entering. */
  emphasizedDecelerate: [0.05, 0.7, 0.1, 1],
  /** Things leaving. */
  emphasizedAccelerate: [0.3, 0, 0.8, 0.15],
  standard: [0.2, 0, 0, 1],
  standardDecelerate: [0, 0, 0, 1],
  standardAccelerate: [0.3, 0, 1, 1],
  linear: [0, 0, 1, 1],
};

export function cubicBezierCss([x1, y1, x2, y2]: CubicBezier): string {
  return `cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})`;
}

export type SpringName =
  | 'spatialFast'
  | 'spatialDefault'
  | 'spatialSlow'
  | 'effectsFast'
  | 'effectsDefault';

export interface Spring {
  readonly stiffness: number;
  /** Material's form: 1 is critically damped, below 1 bounces. */
  readonly dampingRatio: number;
  /** The form Motion and Reanimated take: 2 × ratio × √(stiffness × mass). */
  readonly damping: number;
  readonly mass: number;
}

const SPRING_MASS = 1;

function buildSpring(stiffness: number, dampingRatio: number): Spring {
  const damping = Math.round(2 * dampingRatio * Math.sqrt(stiffness * SPRING_MASS) * 10) / 10;
  return { stiffness, dampingRatio, damping, mass: SPRING_MASS };
}

export const spring: Readonly<Record<SpringName, Spring>> = {
  /** Small moves: pills, icons. */
  spatialFast: buildSpring(1400, 0.9),
  /** Sheets, cards, list reordering. */
  spatialDefault: buildSpring(700, 0.9),
  /** Full-screen moves. */
  spatialSlow: buildSpring(300, 0.9),
  /** Press scale, opacity. */
  effectsFast: buildSpring(3800, 1),
  /** Colour and opacity changes. */
  effectsDefault: buildSpring(1600, 1),
};

/** An exit takes this share of its enter time. */
export const EXIT_DURATION_RATIO = 0.7;
/** List items enter this far apart, and only the first few are staggered. */
export const LIST_STAGGER_MS = 30;
export const LIST_STAGGER_MAX_ITEMS = 6;
/** Skeletons appear only after this, so fast loads show no flash. */
export const SKELETON_DELAY_MS = 150;
export const SKELETON_SHIMMER_MS = 1200;
/** How far content rises as it enters. */
export const ENTER_OFFSET_PX = 8;
/** Under reduced motion, movement becomes an opacity change of at most this long. */
export const REDUCED_MOTION_FADE_MS = 100;
/** The scale of a pressed control on mobile. */
export const PRESSED_SCALE = 0.97;
