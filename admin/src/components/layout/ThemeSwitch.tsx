'use client';

import { useEffect, useSyncExternalStore } from 'react';

import {
  DARK_SCHEME_QUERY,
  THEME_PREFERENCES,
  applyThemePreference,
  readThemePreference,
  saveThemePreference,
  type ThemePreference,
} from '../../lib/theme';

const LABELS: Record<ThemePreference, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
};

const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

/** Three radio buttons in the sidebar footer: follow the system, or always light or dark. */
export default function ThemeSwitch() {
  // 'system' on the server and in hydration; the stored choice applies right after.
  const preference = useSyncExternalStore(subscribe, readThemePreference, () => 'system' as const);

  // In "system" mode, follow the operating system when it switches while the page is open.
  useEffect(() => {
    const media = window.matchMedia?.(DARK_SCHEME_QUERY);
    const followSystem = () => {
      if (readThemePreference() === 'system') {
        applyThemePreference('system');
      }
    };
    media?.addEventListener?.('change', followSystem);
    return () => media?.removeEventListener?.('change', followSystem);
  }, []);

  const choose = (next: ThemePreference) => {
    saveThemePreference(next);
    listeners.forEach((listener) => listener());
  };

  return (
    <div role="radiogroup" aria-label="Theme" className="mb-3 flex rounded-control bg-chrome-hover p-0.5">
      {THEME_PREFERENCES.map((option) => {
        const isChosen = option === preference;
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={isChosen}
            onClick={() => choose(option)}
            className={`flex-1 rounded-control px-2 py-1 text-xs font-medium transition-colors duration-[var(--duration-short-2)] ${
              isChosen ? 'bg-chrome text-white' : 'text-chrome-ink hover:text-white'
            }`}
          >
            {LABELS[option]}
          </button>
        );
      })}
    </div>
  );
}
