/**
 * Light and dark themes: the stored choice, the light default, and the boot script that applies
 * it before the first paint.
 */

import {
  THEME_BOOT_SCRIPT,
  THEME_STORAGE_KEY,
  readThemePreference,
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

describe('the stored preference', () => {
  it('defaults to light, and ignores a value it does not know', () => {
    expect(readThemePreference()).toBe('light');
    window.localStorage.setItem(THEME_STORAGE_KEY, 'sepia');
    expect(readThemePreference()).toBe('light');
    window.localStorage.setItem(THEME_STORAGE_KEY, 'system');
    expect(readThemePreference()).toBe('light');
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
    new Function(THEME_BOOT_SCRIPT)();
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('opens light on a dark system when nothing is stored', () => {
    mockSystemScheme(true);
    new Function(THEME_BOOT_SCRIPT)();
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('keeps a stored light choice on a dark system', () => {
    mockSystemScheme(true);
    window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
    new Function(THEME_BOOT_SCRIPT)();
    expect(document.documentElement.dataset.theme).toBe('light');
  });
});
