'use client';

import { MapPinCheck } from 'lucide-react';

import { BRAND_NAME } from '@/components/layout/navigation.constants';

const SIZES = {
  md: { tile: 'size-9 rounded-[11px]', glyph: 18, text: 'text-base' },
  lg: { tile: 'size-10 rounded-control', glyph: 20, text: 'text-[1.2rem]' },
};

/**
 * The brand mark for screens outside the dashboard shell (sign-in, password change): the
 * gradient pin tile the sidebar uses, the product name and an "Admin" pill.
 *
 * @param {{ size?: 'md'|'lg', showAdminPill?: boolean }} props
 */
export default function CivicLogo({ size = 'lg', showAdminPill = true }) {
  const scale = SIZES[size] ?? SIZES.lg;
  return (
    <div className="flex items-center gap-2.5">
      <span
        aria-hidden="true"
        className={`flex shrink-0 items-center justify-center bg-gradient-brand text-on-brand shadow-elevation-1 ${scale.tile}`}
      >
        <MapPinCheck size={scale.glyph} strokeWidth={2.25} />
      </span>
      <span className={`font-extrabold tracking-tight text-ink ${scale.text}`}>{BRAND_NAME}</span>
      {showAdminPill && (
        <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-caption font-bold text-primary">Admin</span>
      )}
    </div>
  );
}
