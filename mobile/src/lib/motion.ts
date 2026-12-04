/**
 * Motion for the mobile app, from the Civic Clear tokens (docs/DESIGN-SYSTEM.md, section 4),
 * for Reanimated. Durations and curves come from here; no component writes milliseconds.
 *
 * Every preset honours the system's reduce-motion setting (ReduceMotion.System): movement
 * becomes instant there, and components that loop (the skeleton shimmer) check
 * `useReducedMotion()` and hold still.
 */

import { Easing, FadeIn, FadeInDown, FadeOut, ReduceMotion } from 'react-native-reanimated';

import {
  ENTER_OFFSET_PX,
  EXIT_DURATION_RATIO,
  LIST_STAGGER_MAX_ITEMS,
  LIST_STAGGER_MS,
  PRESSED_SCALE,
  duration,
  easing,
  spring,
  type CubicBezier,
  type SpringName,
} from '@civic/ui-tokens';

export { PRESSED_SCALE };

export function bezier([x1, y1, x2, y2]: CubicBezier) {
  return Easing.bezier(x1, y1, x2, y2);
}

/** A token spring in the shape `withSpring` takes. */
export function springConfig(name: SpringName) {
  const { stiffness, damping, mass } = spring[name];
  return { stiffness, damping, mass, reduceMotion: ReduceMotion.System };
}

/** A token timing in the shape `withTiming` takes. */
export function timingConfig(durationMs: number, curve: CubicBezier = easing.emphasized) {
  return { duration: durationMs, easing: bezier(curve), reduceMotion: ReduceMotion.System };
}

/** Content entering: fades in and rises a little. */
export const enterFadeUp = FadeInDown.duration(duration.medium2)
  .easing(bezier(easing.emphasizedDecelerate))
  .withInitialValues({ transform: [{ translateY: ENTER_OFFSET_PX }] })
  .reduceMotion(ReduceMotion.System);

/** Small things entering: toasts, banners, pills. */
export const enterFade = FadeIn.duration(duration.short4)
  .easing(bezier(easing.emphasizedDecelerate))
  .reduceMotion(ReduceMotion.System);

/** Things leaving, in 70% of the enter time. */
export const exitFade = FadeOut.duration(Math.round(duration.short4 * EXIT_DURATION_RATIO))
  .easing(bezier(easing.emphasizedAccelerate))
  .reduceMotion(ReduceMotion.System);

/** The entering animation for list row ``index``: only the first few are staggered. */
export function listItemEntering(index: number) {
  return enterFadeUp.delay(Math.min(index, LIST_STAGGER_MAX_ITEMS) * LIST_STAGGER_MS);
}
