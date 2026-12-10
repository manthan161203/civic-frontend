'use client';

import Icon from './Icon';
import Tooltip from './Tooltip';

/**
 * An icon-only button.
 *
 * The modal close "✕" appears in around twenty places with five different class
 * strings, and most of them are a bare `<button>` containing a glyph with no
 * accessible name — a screen reader announces "button" and nothing else.
 *
 * `label` is therefore **required**, not optional. Making it a parameter the
 * caller cannot skip is the only reliable way to stop unlabelled icon buttons
 * reappearing.
 *
 * @typedef {object} IconButtonProps
 * @property {string|import('lucide-react').LucideIcon} icon a name from Icon, or a lucide component
 * @property {string} label required — becomes aria-label and the tooltip
 * @property {'sm'|'md'|'lg'} [size='md']
 * @property {'default'|'danger'|'soft'} [tone='default'] soft sits on a tinted square, like a dialog's close
 * @property {(e: React.MouseEvent) => void} [onClick]
 * @property {boolean} [disabled]
 * @property {string} [className]
 */

/** @param {IconButtonProps} props */
export default function IconButton({
  icon,
  label,
  size = 'md',
  tone = 'default',
  onClick,
  disabled = false,
  className = '',
  ...rest
}) {
  if (process.env.NODE_ENV !== 'production' && !label) {
    // Loud in development rather than a silent accessibility hole in production.
    console.error(
      '[IconButton] `label` is required — an icon-only button with no accessible ' +
        'name is announced as just "button".',
    );
  }

  const box = { sm: 'size-8', md: 'size-9', lg: 'size-10' }[size] ?? 'size-9';
  const glyph = size === 'sm' ? 16 : 18;
  const toneClass = {
    danger: 'text-ink-muted hover:bg-danger-soft hover:text-danger',
    soft: 'bg-surface-alt text-ink-muted hover:bg-primary-soft hover:text-primary',
    default: 'text-ink-muted hover:bg-surface-alt hover:text-ink',
  }[tone] ?? 'text-ink-muted hover:bg-surface-alt hover:text-ink';

  const button = (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex shrink-0 items-center justify-center rounded-control
        transition-colors duration-[var(--duration-short-2)] disabled:cursor-not-allowed disabled:opacity-40
        ${box} ${toneClass} ${className}`}
      {...rest}
    >
      {typeof icon === 'string' ? <Icon name={icon} size={glyph} /> : <Icon icon={icon} size={glyph} />}
    </button>
  );

  // The tooltip repeats the accessible name for sighted mouse and keyboard users; the
  // browser's `title` it replaces showed on neither keyboard focus nor touch.
  return label ? <Tooltip label={label}>{button}</Tooltip> : button;
}
