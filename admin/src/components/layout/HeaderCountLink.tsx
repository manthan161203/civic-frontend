'use client';

import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';

import { formatBadgeCount } from '@/features/notifications/notifications.utils';
import Tooltip from '../ui/Tooltip';

interface HeaderCountLinkProps {
  href: string;
  /** The accessible name and the tooltip, already including the count. */
  label: string;
  icon: LucideIcon;
  count: number;
}

/** A top-bar icon that opens a page and shows how many unread things wait there. */
export default function HeaderCountLink({ href, label, icon: IconComponent, count }: HeaderCountLinkProps) {
  return (
    <Tooltip label={label} side="bottom">
      <Link
        href={href}
        aria-label={label}
        className="relative flex size-10 shrink-0 items-center justify-center rounded-control border border-border bg-surface text-ink transition-colors hover:border-border-strong/60 hover:bg-surface-alt"
      >
        <IconComponent size={18} strokeWidth={1.75} aria-hidden="true" />
        {count > 0 && (
          <span
            aria-hidden="true"
            className="tabular absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold text-on-solid ring-2 ring-surface"
          >
            {formatBadgeCount(count)}
          </span>
        )}
      </Link>
    </Tooltip>
  );
}
