'use client';

import Icon from './Icon';

/**
 * The "nothing here" panel, with a way forward.
 *
 * Roughly ten hand-written variants existed — a 40px grey glyph over
 * `text-gray-400 text-sm` — and none of them offered an action. An empty table
 * that says "No issues found" and nothing else leaves the user to work out
 * whether that is good news, a filter they forgot, or a failed request.
 *
 * That last case is why this is separate from the error state: `AsyncBoundary`
 * only renders this once it knows the request succeeded.
 */

/**
 * @typedef {object} EmptyStateProps
 * @property {string} title
 * @property {string} [description] what to do next, not a restatement of the title
 * @property {string|import('lucide-react').LucideIcon} [icon] a name from Icon, or a lucide component
 * @property {React.ReactNode} [action] usually a Button
 * @property {'sm'|'md'} [size='md'] `sm` fits inside a table body
 * @property {boolean} [bordered=false] a dashed outline, for an empty panel standing on its own
 * @property {string} [className]
 */

/** @param {EmptyStateProps} props */
export default function EmptyState({
  title,
  description,
  icon = 'infoCircle',
  action,
  size = 'md',
  bordered = false,
  className = '',
}) {
  const compact = size === 'sm';

  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? 'px-4 py-10' : 'px-6 py-14'
      } ${bordered ? 'rounded-card border border-dashed border-border-strong/40 bg-surface' : ''} ${className}`}
    >
      <span
        className={`mb-3 flex items-center justify-center bg-surface-alt text-ink-subtle ${
          compact ? 'size-11 rounded-control' : 'size-14 rounded-[18px]'
        }`}
      >
        {typeof icon === 'string' ? (
          <Icon name={icon} size={compact ? 20 : 24} />
        ) : (
          <Icon icon={icon} size={compact ? 20 : 24} />
        )}
      </span>

      <p className={`font-bold text-ink ${compact ? 'text-sm' : 'text-base'}`}>
        {title}
      </p>

      {description && (
        <p className="mt-1.5 max-w-sm text-sm text-ink-subtle">{description}</p>
      )}

      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
