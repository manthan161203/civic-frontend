'use client';

import { Moon, Sun } from 'lucide-react';
import { useSyncExternalStore } from 'react';

import {
  DEFAULT_THEME,
  readThemePreference,
  saveThemePreference,
  type ThemePreference,
} from '../../lib/theme';
import SegmentedControl, { type SegmentOption } from '../ui/SegmentedControl';

const OPTIONS: readonly SegmentOption<ThemePreference>[] = [
  { value: 'light', label: 'Light', icon: <Sun size={14} strokeWidth={2} aria-hidden="true" /> },
  { value: 'dark', label: 'Dark', icon: <Moon size={14} strokeWidth={2} aria-hidden="true" /> },
];

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

/** Light or dark, in the top bar. The console opens light until the reader picks dark. */
export default function ThemeSwitch() {
  // Light on the server and in hydration; a stored dark choice applies right after (the boot
  // script has already painted it, so nothing flashes).
  const preference = useSyncExternalStore(subscribe, readThemePreference, () => DEFAULT_THEME);

  const choose = (next: ThemePreference) => {
    saveThemePreference(next);
    listeners.forEach((listener) => listener());
  };

  return <SegmentedControl label="Theme" size="sm" options={OPTIONS} value={preference} onChange={choose} />;
}
