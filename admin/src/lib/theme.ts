/**
 * Light or dark theme for the admin console.
 *
 * The console opens light; a reader who picks dark keeps it, per browser. The choice is applied
 * as `data-theme` on <html>, and admin/app/tokens.css swaps every colour under
 * `[data-theme="dark"]`. THEME_BOOT_SCRIPT runs in <head> before the first paint, so a reader who
 * chose dark never sees a white flash.
 */

export type ThemePreference = 'light' | 'dark';
/** What the page shows; with no system mode it is always the stored preference. */
export type ResolvedTheme = ThemePreference;

export const THEME_PREFERENCES: readonly ThemePreference[] = ['light', 'dark'];
export const DEFAULT_THEME: ThemePreference = 'light';
export const THEME_STORAGE_KEY = 'civic.theme';

export const THEME_BOOT_SCRIPT = `(function(){try{var p=localStorage.getItem('${THEME_STORAGE_KEY}');document.documentElement.dataset.theme=p==='dark'?'dark':'light';}catch(e){document.documentElement.dataset.theme='light';}})();`;

export function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === 'string' && (THEME_PREFERENCES as readonly string[]).includes(value);
}

/** The stored choice; anything else (nothing stored, or the old "system" value) is light. */
export function readThemePreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(stored) ? stored : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

/** Sets `data-theme` on <html> for ``preference``. */
export function applyThemePreference(preference: ThemePreference): void {
  document.documentElement.dataset.theme = preference;
}

/** Remembers ``preference`` (when storage allows) and applies it. */
export function saveThemePreference(preference: ThemePreference): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    // Storage is optional; the theme still applies for this page.
  }
  applyThemePreference(preference);
}
