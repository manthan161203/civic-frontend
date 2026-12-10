'use client';

import { Command } from 'cmdk';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

import { useAuthStore } from '../../store/authStore';
import NavIcon from './NavIcon';
import { buildVisibleNavGroups } from './navigation.utils';

export const COMMAND_PALETTE_SHORTCUT_KEY = 'k';
export const ISSUE_SEARCH_PATH = '/dashboard/issues';

/** The palette opens with Ctrl+K (Cmd+K on a Mac) or this event, which the header button sends. */
export const OPEN_COMMAND_PALETTE_EVENT = 'civic:open-command-palette';

export function buildIssueSearchHref(query: string): string {
  return `${ISSUE_SEARCH_PATH}?search=${encodeURIComponent(query.trim())}`;
}

/**
 * Jump to any page the signed-in admin may open, or search issues, from the keyboard. The page
 * list is the sidebar's, so it shows exactly the pages `canVisit` allows.
 */
export default function CommandPalette() {
  const router = useRouter();
  const role = useAuthStore((state) => state.user?.role);
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const groups = useMemo(() => buildVisibleNavGroups(role ? { role } : null), [role]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === COMMAND_PALETTE_SHORTCUT_KEY) {
        event.preventDefault();
        setIsOpen((open) => !open);
      }
    };
    const onOpenRequest = () => setIsOpen(true);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpenRequest);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpenRequest);
    };
  }, []);

  const go = (href: string) => {
    setIsOpen(false);
    setQuery('');
    router.push(href);
  };

  return (
    <Command.Dialog
      open={isOpen}
      onOpenChange={setIsOpen}
      label="Go to a page or search issues"
      overlayClassName="fixed inset-0 z-50 bg-ink/40"
      contentClassName="fixed left-1/2 top-[15vh] z-50 w-[min(560px,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden rounded-card border border-border bg-surface-raised shadow-elevation-3"
    >
      <Command.Input
        value={query}
        onValueChange={setQuery}
        placeholder="Go to a page, or search issues…"
        className="w-full border-b border-border bg-transparent px-4 py-3 text-body text-ink outline-none placeholder:text-ink-subtle"
      />
      <Command.List className="max-h-[50vh] overflow-y-auto p-2">
        <Command.Empty className="px-3 py-6 text-center text-label text-ink-muted">
          No page matches. Press Enter to search issues.
        </Command.Empty>
        {query.trim() && (
          <Command.Group heading="Search" className={GROUP_CLASS}>
            <Command.Item
              value={`search issues ${query}`}
              onSelect={() => go(buildIssueSearchHref(query))}
              className={ITEM_CLASS}
            >
              <NavIcon name="issues" />
              Search issues for “{query.trim()}”
            </Command.Item>
          </Command.Group>
        )}
        {groups.map((group) => (
          <Command.Group key={group.id} heading={group.label} className={GROUP_CLASS}>
            {group.items.map((item) => (
              <Command.Item
                key={item.href}
                value={`${group.label} ${item.label}`}
                onSelect={() => go(item.href)}
                className={ITEM_CLASS}
              >
                <NavIcon name={item.icon} />
                {item.label}
              </Command.Item>
            ))}
          </Command.Group>
        ))}
      </Command.List>
    </Command.Dialog>
  );
}

const GROUP_CLASS =
  '[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:text-caption [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-ink-subtle';

const ITEM_CLASS =
  'flex cursor-pointer items-center gap-3 rounded-control px-3 py-2 text-label text-ink data-[selected=true]:bg-primary-soft data-[selected=true]:text-primary-strong';
