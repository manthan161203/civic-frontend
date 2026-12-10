import { Filter, MapPin } from 'lucide-react';
import { findScopeName } from '@civic/domain';

import { StatusBadge } from './ui/Badge';

/**
 * The banner naming which jurisdiction the screen below is filtered to.
 *
 * ── Two things were wrong here ───────────────────────────────────────────────
 *
 * This file carried its own `ROLE_COLORS` and `ROLE_LABELS` maps — the
 * **thirteenth** such map, missed when `statusTones.js` retired twelve. It
 * disagreed with the shared `adminRole` registry: district and taluka admins
 * were the same amber here and different tones there, so the same person's role
 * was one colour in this banner and another in the table underneath it.
 *
 * And the border colour was **built at runtime**:
 *
 *     border-${roleColor.text.split('-')[1]}-200
 *
 * Tailwind resolves class names by scanning source text, so a name assembled
 * from a string split is never generated. That border has never rendered. The
 * tokenise pass made it more obviously broken rather than less — the token is
 * `border-danger`, so the expression now produces `border-danger-200`, which
 * does not exist either — but it was already dead.
 */
export default function AdminScopeHeader({ user, locationTree }) {
  if (!user) return null;

  const UNKNOWN_UNIT = {
    district_admin: 'Unknown District',
    taluka_admin: 'Unknown Taluka',
    ward_admin: 'Unknown Ward',
  };
  const getLocationName = () => {
    if (!locationTree || !locationTree.length) return 'Loading…';
    if (user.role === 'admin') return 'All Districts';
    return findScopeName(locationTree, user) ?? UNKNOWN_UNIT[user.role] ?? 'No Location';
  };

  // A quiet strip rather than a tinted banner: the role chip carries the one shared role
  // tone (the `adminRole` registry), and the place name is the part worth reading.
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface px-4 py-3 shadow-elevation-1">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary">
          <MapPin size={18} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <StatusBadge kind="adminRole" value={user.role} fallback="Admin" />
          <p className="mt-0.5 truncate text-sm font-bold text-ink">{getLocationName()}</p>
        </div>
      </div>

      {user.role !== 'admin' && (
        <span className="flex items-center gap-1.5 rounded-full bg-surface-alt px-3 py-1.5 text-caption text-ink-muted">
          <Filter size={13} strokeWidth={2} aria-hidden="true" />
          Showing your area only
        </span>
      )}
    </div>
  );
}
