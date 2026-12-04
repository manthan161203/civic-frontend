/**
 * Light, dark and system themes: the stored choice, what it resolves to, and the boot script
 * that applies it before the first paint.
 */

import {
  THEME_BOOT_SCRIPT,
  THEME_STORAGE_KEY,
  readThemePreference,
  resolveTheme,
  saveThemePreference,
} from '@/lib/theme';

function mockSystemScheme(prefersDark) {
  window.matchMedia = jest.fn().mockImplementation((query) => ({
    matches: prefersDark && query.includes('dark'),
    media: query,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  }));
}

beforeEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
  mockSystemScheme(false);
});

describe('resolveTheme', () => {
  it('follows the system only in system mode', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
    expect(resolveTheme('dark', false)).toBe('dark');
  });
});

describe('the stored preference', () => {
  it('defaults to system, and ignores a value it does not know', () => {
    expect(readThemePreference()).toBe('system');
    window.localStorage.setItem(THEME_STORAGE_KEY, 'sepia');
    expect(readThemePreference()).toBe('system');
  });

  it('is saved and applied to the page', () => {
    saveThemePreference('dark');

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});

describe('the boot script', () => {
  it('applies a stored dark choice', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    // eslint-disable-next-line no-new-func -- runs the exact inline script the layout ships
    new Function(THEME_BOOT_SCRIPT)();
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('follows a dark system when nothing is stored', () => {
    mockSystemScheme(true);
    // eslint-disable-next-line no-new-func -- runs the exact inline script the layout ships
    new Function(THEME_BOOT_SCRIPT)();
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('keeps a stored light choice on a dark system', () => {
    mockSystemScheme(true);
    window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
    // eslint-disable-next-line no-new-func -- runs the exact inline script the layout ships
    new Function(THEME_BOOT_SCRIPT)();
    expect(document.documentElement.dataset.theme).toBe('light');
  });
});
