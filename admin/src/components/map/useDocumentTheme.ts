'use client';

import { useSyncExternalStore } from 'react';

import type { ResolvedTheme } from '@/lib/theme';

function subscribeToDocumentTheme(onThemeChange: () => void): () => void {
  const observer = new MutationObserver(onThemeChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

function readDocumentTheme(): ResolvedTheme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

/**
 * The theme the console is showing, which the boot script and the theme switch keep on <html>.
 * Map libraries take colours as values, not CSS variables, so they read it from here.
 */
export function useDocumentTheme(): ResolvedTheme {
  return useSyncExternalStore(subscribeToDocumentTheme, readDocumentTheme, () => 'light');
}
