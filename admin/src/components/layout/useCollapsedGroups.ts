import { useCallback, useMemo, useSyncExternalStore } from 'react';

import { COLLAPSED_GROUPS_STORAGE_KEY } from './navigation.constants';

const EMPTY_LIST = '[]';
const listeners = new Set<() => void>();
// Used when the browser refuses storage (private windows, blocked site data), so collapsing
// still works for the session.
let memoryValue = EMPTY_LIST;

function readStoredValue(): string {
  try {
    return window.localStorage.getItem(COLLAPSED_GROUPS_STORAGE_KEY) ?? memoryValue;
  } catch {
    return memoryValue;
  }
}

function writeStoredValue(value: string): void {
  memoryValue = value;
  try {
    window.localStorage.setItem(COLLAPSED_GROUPS_STORAGE_KEY, value);
  } catch {
    // Storage is optional; the in-memory value above keeps this session working.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

function parseGroupIds(value: string): string[] {
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Which sidebar groups are collapsed, remembered per browser. Every group starts expanded; the
 * server render and the first client render agree on that, then the stored choice applies.
 */
export function useCollapsedGroups(): {
  collapsedGroupIds: ReadonlySet<string>;
  setGroupCollapsed: (groupId: string, isCollapsed: boolean) => void;
} {
  const storedValue = useSyncExternalStore(subscribe, readStoredValue, () => EMPTY_LIST);
  const collapsedGroupIds = useMemo(() => new Set(parseGroupIds(storedValue)), [storedValue]);

  const setGroupCollapsed = useCallback((groupId: string, isCollapsed: boolean) => {
    const next = new Set(parseGroupIds(readStoredValue()));
    if (isCollapsed) {
      next.add(groupId);
    } else {
      next.delete(groupId);
    }
    writeStoredValue(JSON.stringify([...next]));
  }, []);

  return { collapsedGroupIds, setGroupCollapsed };
}
