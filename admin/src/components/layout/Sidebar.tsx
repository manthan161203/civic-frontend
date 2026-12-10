'use client';

import { ChevronDown, MapPin, MapPinCheck, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useMemo, useState, type ReactElement } from 'react';

import { getRoleLabel } from '@civic/domain';

import { insightsApi } from '@/features/insights/insights.api';
import { logger } from '../../lib/logger';
import { useAuthStore } from '../../store/authStore';
import Avatar from '../ui/Avatar';
import Icon from '../ui/Icon';
import Tooltip from '../ui/Tooltip';
import { BRAND_NAME } from './navigation.constants';
import { buildVisibleNavGroups, findActiveHref, findGroup } from './navigation.utils';
import { useCollapsedGroups } from './useCollapsedGroups';
import { useSidebarFolded } from './useSidebarFolded';

interface AdminScope {
  district_name?: string | null;
  taluka_name?: string | null;
  ward_name?: string | null;
}

/** A tooltip only when the sidebar is folded to icons; unfolded, the label is already visible. */
function FoldedTooltip({ isFolded, label, children }: { isFolded: boolean; label: string; children: ReactElement }) {
  return isFolded ? (
    <Tooltip label={label} side="right">
      {children}
    </Tooltip>
  ) : (
    children
  );
}

/**
 * The light sidebar: the brand, the grouped pages the signed-in admin may open, and who and
 * where they are. Groups fold open and shut; the whole sidebar folds down to icons.
 */
export default function Sidebar() {
  const pathname = usePathname();
  const { user } = useAuthStore();
  const [scope, setScope] = useState<AdminScope | null>(null);
  const { collapsedGroupIds, setGroupCollapsed } = useCollapsedGroups();
  const { isFolded, setIsFolded } = useSidebarFolded();

  const role = user?.role;
  const groups = useMemo(() => buildVisibleNavGroups(role ? { role } : null), [role]);
  const activeHref = findActiveHref(pathname, groups);
  const activeGroupId = findGroup(activeHref, groups)?.id;

  useEffect(() => {
    if (role && role !== 'admin') {
      insightsApi
        .getScope()
        .then((loadedScope) => setScope(loadedScope as AdminScope))
        .catch((error: unknown) => logger.warn('Sidebar', 'Admin scope failed to load', { error }));
    }
  }, [role]);

  // Opening a page always shows its group, even one the person collapsed earlier.
  useEffect(() => {
    if (activeGroupId && collapsedGroupIds.has(activeGroupId)) {
      setGroupCollapsed(activeGroupId, false);
    }
  }, [activeGroupId, collapsedGroupIds, setGroupCollapsed]);

  const scopeLabel = [scope?.district_name, scope?.taluka_name, scope?.ward_name].filter(Boolean).join(' / ');

  return (
    <aside
      className={`flex h-full shrink-0 flex-col border-r border-chrome-border bg-chrome transition-[width] duration-[var(--duration-medium-1)] ease-emphasized ${
        isFolded ? 'w-[76px]' : 'w-64'
      }`}
    >
      <div className={`flex items-center gap-2.5 px-4 pb-3 pt-5 ${isFolded ? 'flex-col' : ''}`}>
        <Link
          href="/dashboard"
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-control"
          aria-label={isFolded ? `${BRAND_NAME} admin, dashboard` : undefined}
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-[11px] bg-gradient-brand text-on-brand shadow-elevation-1">
            <MapPinCheck size={18} strokeWidth={2.25} aria-hidden="true" />
          </span>
          {!isFolded && (
            <span className="min-w-0">
              <span className="block text-base font-extrabold leading-tight tracking-tight text-ink">
                {BRAND_NAME}
              </span>
              <span className="block truncate text-caption text-ink-subtle">Admin console</span>
            </span>
          )}
        </Link>
        <Tooltip label={isFolded ? 'Expand sidebar' : 'Collapse sidebar'} side="right">
          <button
            type="button"
            onClick={() => setIsFolded(!isFolded)}
            aria-label={isFolded ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-pressed={isFolded}
            className="flex size-8 shrink-0 items-center justify-center rounded-control text-ink-subtle transition-colors hover:bg-chrome-hover hover:text-ink"
          >
            {isFolded ? (
              <PanelLeftOpen size={18} strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <PanelLeftClose size={18} strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </Tooltip>
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto overflow-x-hidden px-3 pb-4 pt-2">
        <ul className="space-y-3">
          {groups.map((group, groupIndex) => {
            // Folded, there are no group headings to open a group with, so every page shows.
            const isExpanded = isFolded || !collapsedGroupIds.has(group.id);
            const listId = `nav-group-${group.id}`;
            return (
              <li key={group.id}>
                {isFolded ? (
                  groupIndex > 0 && <div aria-hidden="true" className="mx-3 mb-2 border-t border-chrome-border" />
                ) : (
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    aria-controls={listId}
                    onClick={() => setGroupCollapsed(group.id, isExpanded)}
                    className="flex w-full items-center justify-between rounded-control px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-ink-subtle transition-colors duration-[var(--duration-short-2)] hover:text-ink"
                  >
                    {group.label}
                    <ChevronDown
                      size={14}
                      strokeWidth={2}
                      aria-hidden="true"
                      className={`transition-transform duration-[var(--duration-short-4)] ease-emphasized ${
                        isExpanded ? '' : '-rotate-90'
                      }`}
                    />
                  </button>
                )}
                <ul id={listId} hidden={!isExpanded} className="mt-0.5 space-y-0.5">
                  {group.items.map((item) => {
                    const isActive = item.href === activeHref;
                    return (
                      <li key={item.href}>
                        <FoldedTooltip isFolded={isFolded} label={item.label}>
                          <Link
                            href={item.href}
                            aria-current={isActive ? 'page' : undefined}
                            className={`flex items-center gap-3 rounded-control py-2 text-sm transition-colors duration-[var(--duration-short-2)] ${
                              isFolded ? 'justify-center px-0' : 'px-3'
                            } ${
                              isActive
                                ? 'bg-primary-soft font-bold text-primary'
                                : 'font-medium text-chrome-ink hover:bg-chrome-hover hover:text-ink'
                            }`}
                          >
                            <Icon name={item.icon} size={18} strokeWidth={isActive ? 2.1 : 1.75} />
                            <span className={isFolded ? 'sr-only' : 'truncate'}>{item.label}</span>
                          </Link>
                        </FoldedTooltip>
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-chrome-border p-3">
        <FoldedTooltip isFolded={isFolded} label="My profile">
          <Link
            href="/dashboard/profile"
            aria-label={isFolded ? 'My profile' : undefined}
            className={`flex items-center gap-2.5 rounded-2xl bg-surface-alt p-2.5 transition-colors hover:bg-primary-soft ${
              isFolded ? 'justify-center' : ''
            }`}
          >
            <Avatar name={user?.name || 'Admin'} tone="saffron" size="sm" />
            {!isFolded && (
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-ink">{user?.name || 'Admin'}</span>
                <span className="block truncate text-caption text-ink-subtle">{getRoleLabel(role)}</span>
                {scopeLabel && (
                  <span className="mt-0.5 flex items-center gap-1 truncate text-caption text-ink-subtle">
                    <MapPin size={11} strokeWidth={2} aria-hidden="true" className="shrink-0" />
                    {scopeLabel}
                  </span>
                )}
              </span>
            )}
          </Link>
        </FoldedTooltip>
      </div>
    </aside>
  );
}
