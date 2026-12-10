import { useCallback, useSyncExternalStore } from 'react';

import { SIDEBAR_FOLDED_STORAGE_KEY } from './navigation.constants';

const listeners = new Set<() => void>();
// Used when the browser refuses storage, so folding still works for the session.
let memoryValue = false;

function readIsFolded(): boolean {
  try {
    const stored = window.localStorage.getItem(SIDEBAR_FOLDED_STORAGE_KEY);
    return stored === null ? memoryValue : stored === 'true';
  } catch {
    return memoryValue;
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

/**
 * Whether the sidebar is folded down to its icons, remembered per browser. It starts unfolded;
 * the server render and the first client render agree on that, then the stored choice applies.
 */
export function useSidebarFolded(): { isFolded: boolean; setIsFolded: (isFolded: boolean) => void } {
  const isFolded = useSyncExternalStore(subscribe, readIsFolded, () => false);

  const setIsFolded = useCallback((next: boolean) => {
    memoryValue = next;
    try {
      window.localStorage.setItem(SIDEBAR_FOLDED_STORAGE_KEY, String(next));
    } catch {
      // Storage is optional; the in-memory value above keeps this session working.
    }
    listeners.forEach((listener) => listener());
  }, []);

  return { isFolded, setIsFolded };
}
