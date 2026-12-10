'use client';

/**
 * A surface: white (or the dark surface), 20px corners, a hairline border and a soft shadow.
 *
 * @typedef {object} CardProps
 * @property {React.ReactNode} children
 * @property {string} [title]
 * @property {React.ReactNode} [subtitle]
 * @property {React.ReactNode} [actions] right-aligned in the header
 * @property {'none'|'sm'|'md'|'lg'} [padding='md']
 * @property {boolean} [flush=false] no padding at all — for a DataTable body
 * @property {boolean} [divided=true] a rule under the header; off for charts and feeds
 * @property {string} [className]
 */

const PADDING = {
  none: '',
  sm: 'p-3',
  md: 'p-5',
  lg: 'p-6',
};

/** @param {CardProps} props */
export default function Card({
  children,
  title,
  subtitle,
  actions,
  padding = 'md',
  flush = false,
  divided = true,
  className = '',
}) {
  const hasHeader = Boolean(title || subtitle || actions);
  const bodyPadding = flush ? '' : PADDING[padding];

  return (
    <section
      className={`overflow-hidden rounded-card border border-border bg-surface shadow-elevation-1 ${className}`}
    >
      {hasHeader && (
        <header
          className={`flex items-start justify-between gap-4 px-5 pt-4 ${
            divided ? 'border-b border-divider pb-3' : 'pb-0'
          }`}
        >
          <div className="min-w-0">
            {title && <h2 className="truncate text-base font-bold text-ink">{title}</h2>}
            {subtitle && <p className="mt-0.5 text-caption text-ink-subtle">{subtitle}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}

      <div className={bodyPadding}>{children}</div>
    </section>
  );
}

/** Kept here too so existing `import { StatCard } from '@/components/ui/Card'` keeps working. */
export { default as StatCard } from './StatCard';
