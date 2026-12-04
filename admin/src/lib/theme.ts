/**
 * Light, dark or system theme for the admin console.
 *
 * The choice is stored per browser and applied as `data-theme` on <html>; admin/app/tokens.css
 * swaps every colour under `[data-theme="dark"]`. THEME_BOOT_SCRIPT runs in <head> before the
 * first paint, so a dark-mode reader never sees a white flash.
 */

export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_PREFERENCES: readonly ThemePreference[] = ['system', 'light', 'dark'];
export const THEME_STORAGE_KEY = 'civic.theme';
export const DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)';

export const THEME_BOOT_SCRIPT = `(function(){try{var p=localStorage.getItem('${THEME_STORAGE_KEY}');var d=p==='dark'||(p!=='light'&&window.matchMedia('${DARK_SCHEME_QUERY}').matches);document.documentElement.dataset.theme=d?'dark':'light';}catch(e){}})();`;

export function isThemePreference(value: unknown): value is ThemePreference {
  return typeof value === 'string' && (THEME_PREFERENCES as readonly string[]).includes(value);
}

export function readThemePreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(stored) ? stored : 'system';
  } catch {
    return 'system';
  }
}

export function resolveTheme(preference: ThemePreference, prefersDark: boolean): ResolvedTheme {
  if (preference === 'system') {
    return prefersDark ? 'dark' : 'light';
  }
  return preference;
}

export function systemPrefersDark(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(DARK_SCHEME_QUERY).matches;
}

/** Sets `data-theme` on <html> for ``preference``. */
export function applyThemePreference(preference: ThemePreference): void {
  document.documentElement.dataset.theme = resolveTheme(preference, systemPrefersDark());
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
