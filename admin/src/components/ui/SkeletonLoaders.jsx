'use client';

import Skeleton from './Skeleton';

/**
 * The dashboard's loading shape.
 *
 * ── What this used to be ─────────────────────────────────────────────────────
 *
 * A blue-tinted skeleton with its own `@keyframes shimmer` in an inline
 * `<style>` block. Three problems, in rising order of seriousness:
 *
 *  - **Blue.** A skeleton stands in for content that has not arrived. Tinting it
 *    with the brand colour makes it read as content — several small blue cards
 *    where the real screen has white ones — so the moment data lands the whole
 *    page changes colour.
 *  - **The inline `<style>`.** Rendered once per mount, and the same trick
 *    elsewhere put sixty duplicate `<style>` elements on the issues table.
 *    `civic-shimmer` lives in globals.css now.
 *  - **No reduced-motion handling.** globals.css stops the shared animation for
 *    anyone who has asked for that; a component-local keyframe ignores it.
 *
 * `CardSkeleton`, `ListSkeleton` and `FormSkeleton` used to live here too. Their
 * only consumer was `/dashboard/loading-preview`, a dev gallery that was still
 * routed in production builds; it and they are gone.
 *
 * ── Why it stays a bespoke component ─────────────────────────────────────────
 *
 * `SkeletonCards` covers a plain grid. This screen is a grid *and* two charts
 * *and* a table, and a skeleton is only worth having if it is the same shape and
 * height as what replaces it — otherwise the page jumps when data lands, which
 * is the thing skeletons exist to prevent.
 */
export function DashboardSkeleton() {
  const panel = 'rounded-card border border-border bg-surface p-5 shadow-elevation-1';
  return (
    <div className="space-y-5" role="status" aria-label="Loading dashboard">
      <div className="space-y-2">
        <Skeleton height={14} width="10rem" />
        <Skeleton height={30} width="18rem" />
      </div>

      {/* Stat tiles — matches the four headline StatCards on the real screen. */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className={panel}>
            <Skeleton height={12} width="55%" />
            <Skeleton height={32} width="40%" className="mt-3" />
            <Skeleton height={10} width="65%" className="mt-3" />
          </div>
        ))}
      </div>

      {/* The week's chart beside the latest reports. Fixed height so the row does not resize. */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className={`${panel} xl:col-span-2`}>
          <Skeleton height={14} width="10rem" />
          <div className="mt-5 flex h-[240px] items-end gap-3">
            {/* Deterministic heights, not random: a skeleton that reshuffles
                on every render reads as content still arriving. */}
            {[45, 70, 30, 85, 55, 65, 40].map((h, j) => (
              <Skeleton key={j} height={`${h}%`} className="flex-1" rounded="card" />
            ))}
          </div>
        </div>
        <div className={panel}>
          <Skeleton height={14} width="8rem" />
          <div className="mt-5 space-y-4">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton width={36} height={36} />
                <div className="flex-1 space-y-1.5">
                  <Skeleton height={12} width={`${50 + ((i * 13) % 35)}%`} />
                  <Skeleton height={10} width="35%" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
