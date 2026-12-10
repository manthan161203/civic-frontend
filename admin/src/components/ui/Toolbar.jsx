'use client';

import { useEffect, useState } from 'react';
import Icon from './Icon';

/**
 * The filter row above a table.
 *
 * Thin on purpose — the layout is six utility classes and does not need
 * abstracting. What it buys is a consistent height and gap across screens, and
 * a place for the selection bar to live so bulk actions appear in the same
 * position every time rather than being appended to whatever the filter row
 * happened to end with.
 *
 * @param {{ children: React.ReactNode, className?: string }} props
 */
export default function Toolbar({ children, className = '' }) {
  return (
    <div className={`flex flex-wrap items-center gap-2.5 ${className}`}>{children}</div>
  );
}

/** Pushes everything after it to the right. */
Toolbar.Spacer = function ToolbarSpacer() {
  return <div className="flex-1" />;
};

/**
 * The bulk-action strip, shown only when rows are selected: a dark bar, so it reads as a
 * mode the table is in rather than another filter. Put `size="sm" variant="secondary"`
 * Buttons inside it.
 *
 * @param {{ count: number, children: React.ReactNode, onClear?: () => void }} props
 */
Toolbar.Selection = function ToolbarSelection({ count, children, onClear }) {
  if (!count) return null;
  return (
    <div
      role="region"
      aria-label="Selected rows"
      className="flex w-full flex-wrap items-center gap-3 rounded-2xl bg-ink px-4 py-2.5 text-canvas shadow-elevation-2"
    >
      <span className="tabular text-label">{count} selected</span>
      <span aria-hidden="true" className="h-4 w-px bg-canvas/30" />
      {children}
      {onClear && (
        <button
          type="button"
          onClick={onClear}
          className="ml-auto rounded-full px-2 py-1 text-label text-canvas/80 hover:text-canvas"
        >
          Clear
        </button>
      )}
    </div>
  );
};

/**
 * A search box that reports its value immediately but is debounced by the
 * caller via `useDebouncedValue`.
 *
 * Controlled locally so typing stays responsive — binding the input straight
 * to a debounced value makes the field lag behind the keyboard.
 *
 * @param {{ value: string, onChange: (v: string) => void, placeholder?: string,
 *           width?: string, label?: string }} props
 */
export function SearchInput({
  value,
  onChange,
  placeholder = 'Search…',
  width = 'w-56',
  label = 'Search',
}) {
  const [local, setLocal] = useState(value);

  // Follow external resets (a "Reset filters" button) without fighting the
  // user's typing.
  useEffect(() => {
    setLocal(value);
  }, [value]);

  return (
    <div className={`relative ${width}`}>
      <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-subtle">
        <Icon name="search" size={16} />
      </span>

      <input
        type="search"
        aria-label={label}
        value={local}
        placeholder={placeholder}
        onChange={(e) => {
          setLocal(e.target.value);
          onChange(e.target.value);
        }}
        className="h-10 w-full rounded-control border border-border bg-surface pl-10 pr-3
                   text-sm text-ink outline-none shadow-elevation-1 transition-[border-color,box-shadow]
                   placeholder:text-ink-subtle focus:border-primary focus:ring-4 focus:ring-primary-soft
                   focus-visible:outline-none"
      />
    </div>
  );
}

/**
 * A compact select for filter bars.
 *
 * `options` accepts plain strings — most filters in this console are lists of
 * enum values — or `{value, label}` pairs when the label differs.
 *
 * @param {{ value: string, onChange: (v: string) => void,
 *           options: (string | {value: string, label: string})[],
 *           placeholder?: string, label?: string, className?: string }} props
 */
export function FilterSelect({
  value,
  onChange,
  options,
  placeholder = 'All',
  label,
  className = '',
}) {
  return (
    <select
      aria-label={label ?? placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`h-10 rounded-control border bg-surface px-3 text-sm font-semibold outline-none shadow-elevation-1
                  transition-[border-color,box-shadow] focus:border-primary focus:ring-4 focus:ring-primary-soft
                  focus-visible:outline-none ${
                    value ? 'border-primary/40 bg-primary-soft text-primary' : 'border-border text-ink'
                  } ${className}`}
    >
      <option value="">{placeholder}</option>
      {options.map((option) => {
        const v = typeof option === 'string' ? option : option.value;
        const l = typeof option === 'string' ? option : option.label;
        return (
          <option key={v} value={v}>
            {l}
          </option>
        );
      })}
    </select>
  );
}
