'use client';

import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import type { ReactNode } from 'react';

/**
 * Motion for the whole console: only the DOM animation features are loaded (`m.*` components,
 * no `motion.*`, which `strict` enforces), and movement turns off for anyone whose system asks
 * for reduced motion (docs/DESIGN-SYSTEM.md, section 4).
 */
export default function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
