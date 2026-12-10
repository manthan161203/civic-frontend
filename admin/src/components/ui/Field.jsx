'use client';

import { useId } from 'react';
import Icon from './Icon';

/**
 * Label, hint, error and required marker around one control.
 *
 * Deliberately free of any `react-hook-form` dependency, so filter bars and the
 * handful of non-RHF forms can use it too.
 *
 * The accessibility wiring is the part worth having in one place: `aria-invalid`
 * plus an `aria-describedby` that points at the error node is what makes a 422
 * useful to a screen reader, and none of the console's twenty-odd forms does it
 * today.
 *
 * @typedef {object} FieldProps
 * @property {string} label
 * @property {string} htmlFor
 * @property {string} [hint]
 * @property {string} [error]
 * @property {boolean} [required]
 * @property {(ids: { describedBy?: string, invalid: boolean }) => React.ReactNode} children
 * @property {string} [className]
 */

/** @param {FieldProps} props */
export default function Field({
  label,
  htmlFor,
  hint,
  error,
  required = false,
  children,
  className = '',
}) {
  const hintId = useId();
  const errorId = useId();

  const describedBy = [hint ? hintId : null, error ? errorId : null]
    .filter(Boolean)
    .join(' ') || undefined;

  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-label text-ink">
        {label}
        {required && (
          <span className="ml-0.5 text-danger" aria-hidden="true">
            *
          </span>
        )}
      </label>

      {children({ describedBy, invalid: Boolean(error) })}

      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-caption font-normal text-ink-subtle">
          {hint}
        </p>
      )}

      {error && (
        <p id={errorId} className="mt-1.5 flex items-start gap-1 text-caption text-danger">
          <span className="mt-px shrink-0">
            <Icon name="alertCircle" size={13} strokeWidth={2} />
          </span>
          {error}
        </p>
      )}
    </div>
  );
}

/** Shared input chrome, so a text box and a select cannot drift apart. */
export const CONTROL_CLASSES =
  'h-11 w-full rounded-control border bg-surface-alt px-3.5 text-sm text-ink outline-none ' +
  'transition-[border-color,box-shadow,background-color] duration-[var(--duration-short-2)] ' +
  'placeholder:text-ink-subtle focus:bg-surface focus-visible:outline-none ' +
  'disabled:cursor-not-allowed disabled:text-ink-subtle disabled:opacity-70';

/**
 * The border and the focus halo: a 4px soft ring in the primary tint (danger when invalid),
 * which stands in for the global outline on form controls.
 *
 * @param {boolean} invalid
 */
export const borderClass = (invalid) =>
  invalid
    ? 'border-danger focus:border-danger focus:ring-4 focus:ring-danger-soft'
    : 'border-border hover:border-border-strong/60 focus:border-primary focus:ring-4 focus:ring-primary-soft';

/**
 * The banner for an error that does not belong to any single field.
 *
 * @param {{ message?: string }} props
 */
export function FormError({ message }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-control border border-danger/30 bg-danger-soft px-3.5 py-2.5"
    >
      <span className="mt-px shrink-0 text-danger">
        <Icon name="alertCircle" size={16} strokeWidth={2} />
      </span>
      <p className="text-sm text-danger-strong">{message}</p>
    </div>
  );
}
