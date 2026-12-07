'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';

import { getRoleLabel } from '@civic/domain';

import { insightsApi } from '@/features/insights/insights.api';
import { logger } from '../../lib/logger';
import { useAuthStore } from '../../store/authStore';
import NavIcon from './NavIcon';
import ThemeSwitch from './ThemeSwitch';
import { buildVisibleNavGroups, findActiveHref, findGroup } from './navigation.utils';
import { useCollapsedGroups } from './useCollapsedGroups';

interface AdminScope {
  district_name?: string | null;
  taluka_name?: string | null;
  ward_name?: string | null;
}

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [scope, setScope] = useState<AdminScope | null>(null);
  const { collapsedGroupIds, setGroupCollapsed } = useCollapsedGroups();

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

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  return (
    <aside className="flex h-full w-60 flex-col border-r border-chrome-border bg-chrome">
      <div className="border-b border-chrome-border px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary">
            <span className="text-base font-black leading-none text-on-primary">C</span>
          </div>
          <div>
            <div className="text-sm font-bold leading-tight tracking-wide text-white">Civic</div>
            <div className="text-xs text-chrome-ink">Admin Panel</div>
          </div>
        </div>
      </div>

      <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-4">
          {groups.map((group) => {
            const isExpanded = !collapsedGroupIds.has(group.id);
            const listId = `nav-group-${group.id}`;
            return (
              <li key={group.id}>
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  aria-controls={listId}
                  onClick={() => setGroupCollapsed(group.id, isExpanded)}
                  className="flex w-full items-center justify-between rounded-control px-3 py-1 text-caption font-semibold uppercase tracking-wider text-chrome-ink transition-colors duration-[var(--duration-short-2)] hover:text-white"
                >
                  {group.label}
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-hidden="true"
                    className={`size-3 transition-transform duration-[var(--duration-short-4)] ease-emphasized ${
                      isExpanded ? 'rotate-90' : ''
                    }`}
                  >
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
                <ul id={listId} hidden={!isExpanded} className="mt-1 space-y-0.5">
                  {group.items.map((item) => {
                    const isActive = item.href === activeHref;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={isActive ? 'page' : undefined}
                          className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-[var(--duration-short-2)] ${
                            isActive
                              ? 'bg-primary text-on-primary shadow-sm'
                              : 'text-chrome-ink hover:bg-chrome-hover hover:text-white'
                          }`}
                        >
                          <NavIcon name={item.icon} />
                          <span className="truncate">{item.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-chrome-border px-4 py-4">
        <Link
          href="/dashboard/profile"
          className="group mb-3 flex items-center gap-3 rounded-control px-1 py-1 transition-colors hover:bg-chrome-hover"
        >
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-hover">
            <span className="text-sm font-bold text-on-primary">
              {user?.name?.charAt(0)?.toUpperCase() || 'A'}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold text-white">
              {user?.name || 'Admin'}
            </div>
            <div className="truncate text-xs text-chrome-ink">{getRoleLabel(role)}</div>
            {scope?.district_name && (
              <div className="mt-0.5 flex items-center gap-1 truncate text-xs text-chrome-ink">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                  className="size-2.5 shrink-0"
                >
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                {[scope.district_name, scope.taluka_name, scope.ward_name].filter(Boolean).join(' / ')}
              </div>
            )}
          </div>
        </Link>
        <ThemeSwitch />
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-control px-2 py-1.5 text-xs text-chrome-ink transition-colors hover:bg-chrome-hover hover:text-danger"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            aria-hidden="true"
            className="size-3.5 shrink-0"
          >
            <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          Sign out
        </button>
      </div>
    </aside>
  );
}
