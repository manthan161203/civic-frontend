'use client';

import { useEffect, useState } from 'react';

import { SKELETON_DELAY_MS } from '@civic/ui-tokens';

/**
 * Loading placeholders shaped like the content that is coming.
 *
 * The console had four competing idioms for "loading": the literal text
 * `Loading…` (9 screens), a bordered spinner div (7), hand-rolled
 * `animate-pulse` blocks (9), and the real skeleton components (1). A skeleton
 * beats a spinner here because these screens are dense — reserving the layout
 * stops the page reflowing when data lands, and it tells the user what shape of
 * thing to expect.
 *
 * The shimmer respects `prefers-reduced-motion` via the global rule in
 * globals.css. A skeleton appears only after SKELETON_DELAY_MS, so a fast load
 * shows no flash; until then it holds its space, empty.
 */

/** False until ``delayMs`` has passed since mount. */
export function useDelayedVisibility(delayMs = SKELETON_DELAY_MS) {
  const [isVisible, setIsVisible] = useState(delayMs <= 0);
  useEffect(() => {
    if (delayMs <= 0) return undefined;
    const timer = setTimeout(() => setIsVisible(true), delayMs);
    return () => clearTimeout(timer);
  }, [delayMs]);
  return isVisible;
}

/**
 * @typedef {object} SkeletonProps
 * @property {number|string} [width='100%']
 * @property {number|string} [height=16]
 * @property {'control'|'card'|'full'} [rounded='control']
 * @property {string} [className]
 * @property {number} [delayMs] how long to stay empty first; 0 shows it at once
 */

/** @param {SkeletonProps} props */
export default function Skeleton({
  width = '100%',
  height = 16,
  rounded = 'control',
  className = '',
  delayMs = SKELETON_DELAY_MS,
}) {
  const isVisible = useDelayedVisibility(delayMs);
  const radius = {
    control: 'rounded-control',
    card: 'rounded-card',
    full: 'rounded-full',
  }[rounded];

  return (
    <span
      aria-hidden="true"
      data-visible={isVisible}
      className={`block ${isVisible ? 'bg-divider' : ''} ${radius} ${className}`}
      style={{
        width,
        height,
        ...(isVisible ? SHIMMER_STYLE : {}),
      }}
    />
  );
}

const SHIMMER_STYLE = {
  // A moving highlight rather than a pulse: at 32px row height a pulsing block reads as
  // flicker, while a sweep reads as progress. The highlight is the surface colour, so it
  // stays subtle in dark mode too.
  backgroundImage:
    'linear-gradient(90deg, transparent 0%, color-mix(in srgb, var(--color-surface) 75%, transparent) 50%, transparent 100%)',
  backgroundSize: '800px 100%',
  backgroundRepeat: 'no-repeat',
  animation: 'civic-shimmer 1.2s linear infinite',
};

/**
 * A block of text lines, the last one short so it reads as a paragraph rather
 * than a stack of bars.
 *
 * @param {{ lines?: number, className?: string }} props
 */
export function SkeletonText({ lines = 3, className = '' }) {
  return (
    <div className={`space-y-2 ${className}`} aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} height={12} width={i === lines - 1 ? '60%' : '100%'} />
      ))}
    </div>
  );
}

/**
 * Placeholder for a stat card — the shape the dashboard and SLA screens use.
 *
 * @param {{ count?: number }} props
 */
export function SkeletonCards({ count = 4 }) {
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="rounded-card border border-border bg-surface p-5 shadow-elevation-1">
          <Skeleton width="55%" height={12} />
          <Skeleton width="35%" height={30} className="mt-3" />
        </div>
      ))}
    </div>
  );
}

/**
 * A wrapper that announces loading once, politely, for screen readers.
 *
 * The individual skeleton bars are `aria-hidden` — a dozen "loading" elements
 * announced separately is noise, and announcing nothing at all leaves a
 * non-sighted user with silence while the page fetches.
 *
 * @param {{ children: React.ReactNode, label?: string }} props
 */
export function SkeletonRegion({ children, label = 'Loading' }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
