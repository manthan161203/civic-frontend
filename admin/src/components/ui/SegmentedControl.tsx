'use client';

import { useRef, type KeyboardEvent, type ReactNode } from 'react';

export interface SegmentOption<TValue extends string> {
  value: TValue;
  label: string;
  icon?: ReactNode;
}

export interface SegmentedControlProps<TValue extends string> {
  options: readonly SegmentOption<TValue>[];
  value: TValue;
  onChange: (value: TValue) => void;
  /** Accessible name of the group. */
  label: string;
  size?: 'sm' | 'md';
  className?: string;
}

const SIZES = {
  sm: 'h-7 px-3 text-caption',
  md: 'h-8 px-3.5 text-label',
} as const;

/**
 * A row of mutually exclusive choices in one pill (Light / Dark, Cards / Map, an audience).
 * It is a radio group: one tab stop, arrow keys move the choice. For switching between panels
 * of content use Tabs instead, which carries the tab and tabpanel roles.
 */
export default function SegmentedControl<TValue extends string>({
  options,
  value,
  onChange,
  label,
  size = 'md',
  className = '',
}: SegmentedControlProps<TValue>) {
  const buttons = useRef<Map<TValue, HTMLButtonElement>>(new Map());

  const move = (delta: number) => {
    const index = options.findIndex((option) => option.value === value);
    const next = options[(index + delta + options.length) % options.length];
    if (!next) return;
    onChange(next.value);
    buttons.current.get(next.value)?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      move(1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      move(-1);
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={`inline-flex items-center gap-1 rounded-full border border-border bg-surface-alt p-1 ${className}`}
    >
      {options.map((option) => {
        const isChosen = option.value === value;
        return (
          <button
            key={option.value}
            ref={(element) => {
              if (element) buttons.current.set(option.value, element);
              else buttons.current.delete(option.value);
            }}
            type="button"
            role="radio"
            aria-checked={isChosen}
            tabIndex={isChosen ? 0 : -1}
            onClick={() => onChange(option.value)}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-semibold transition-colors duration-[var(--duration-short-2)] ${SIZES[size]} ${
              isChosen
                ? 'bg-surface text-ink shadow-elevation-1'
                : 'text-ink-subtle hover:text-ink'
            }`}
          >
            {option.icon}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
