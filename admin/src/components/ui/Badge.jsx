'use client';

import { resolveTone } from './statusTones';

/**
 * @typedef {'neutral'|'primary'|'success'|'warning'|'danger'|'info'|'accent'} Tone
 */

/**
 * Tone → utility classes.
 *
 * Written out rather than interpolated (`bg-${tone}-soft`) because Tailwind
 * scans source text for complete class names; a template literal produces no
 * class at all and the badge renders unstyled.
 *
 * @type {Record<Tone, { soft: string, solid: string, outline: string, dot: string }>}
 */
const TONE_CLASSES = {
  neutral: {
    soft: 'bg-neutral-soft text-neutral-strong',
    solid: 'bg-neutral text-on-primary',
    outline: 'border border-border-strong text-ink-muted',
    dot: 'bg-neutral',
  },
  primary: {
    soft: 'bg-primary-soft text-primary-strong',
    solid: 'bg-primary text-on-primary',
    outline: 'border border-primary text-primary',
    dot: 'bg-primary',
  },
  success: {
    soft: 'bg-success-soft text-success-strong',
    solid: 'bg-success text-on-primary',
    outline: 'border border-success text-success',
    dot: 'bg-success',
  },
  warning: {
    soft: 'bg-warning-soft text-warning-strong',
    solid: 'bg-warning text-on-primary',
    outline: 'border border-warning text-warning',
    dot: 'bg-warning',
  },
  danger: {
    soft: 'bg-danger-soft text-danger-strong',
    solid: 'bg-danger text-on-primary',
    outline: 'border border-danger text-danger',
    dot: 'bg-danger',
  },
  info: {
    soft: 'bg-info-soft text-info-strong',
    solid: 'bg-info text-on-primary',
    outline: 'border border-info text-info',
    dot: 'bg-info',
  },
  accent: {
    soft: 'bg-accent-soft text-accent-strong',
    solid: 'bg-accent text-on-primary',
    outline: 'border border-accent text-accent',
    dot: 'bg-accent',
  },
};

const SIZE_CLASSES = {
  sm: 'px-2 py-0.5 text-[11px]',
  md: 'px-2.5 py-1 text-xs',
};

/**
 * @typedef {object} BadgeProps
 * @property {React.ReactNode} children
 * @property {Tone} [tone='neutral']
 * @property {'soft'|'solid'|'outline'} [appearance='soft']
 * @property {'sm'|'md'} [size='sm']
 * @property {boolean} [dot=false] leading dot, for a status read at a glance
 * @property {string} [className]
 */

/** @param {BadgeProps} props */
export default function Badge({
  children,
  tone = 'neutral',
  appearance = 'soft',
  size = 'sm',
  dot = false,
  className = '',
}) {
  const palette = TONE_CLASSES[tone] ?? TONE_CLASSES.neutral;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold whitespace-nowrap ${
        palette[appearance]
      } ${SIZE_CLASSES[size]} ${className}`}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 shrink-0 rounded-full ${palette.dot}`}
        />
      )}
      {children}
    </span>
  );
}

/**
 * A badge whose tone and label are looked up from the status registry.
 *
 * This is the form nearly every call site wants — it removes both the colour
 * map and the `value?.replace(/_/g, ' ')` dance that surrounded every badge.
 *
 * @param {{ kind: string, value: string|null|undefined, fallback?: string,
 *           appearance?: 'soft'|'solid'|'outline', size?: 'sm'|'md',
 *           dot?: boolean, className?: string }} props
 */
export function StatusBadge({ kind, value, fallback = '—', ...rest }) {
  const { tone, label } = resolveTone(kind, value, fallback);
  return (
    <Badge tone={tone} {...rest}>
      {label}
    </Badge>
  );
}

