export interface AvatarProps {
  /** The person's name; the initials come from it. */
  name?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  /** brand: the blue gradient; saffron: the warm accent; muted: an unassigned or unknown person. */
  tone?: 'brand' | 'saffron' | 'muted';
  /** A presence dot in the corner. */
  status?: 'online' | 'busy' | 'offline';
  className?: string;
}

const SIZES = {
  xs: 'size-7 rounded-[9px] text-[11px]',
  sm: 'size-8 rounded-[10px] text-xs',
  md: 'size-10 rounded-control text-sm',
  lg: 'size-12 rounded-2xl text-base',
} as const;

const TONES = {
  brand: 'bg-gradient-brand text-on-brand',
  saffron: 'bg-gradient-saffron text-on-saffron',
  muted: 'bg-surface-alt text-ink-subtle border border-border',
} as const;

const STATUS_DOTS = {
  online: 'bg-success',
  busy: 'bg-warning',
  offline: 'bg-neutral',
} as const;

/** Up to two initials: "Asha Patel" gives "AP", "asha" gives "A", nothing gives "?". */
export function getInitials(name: string | null | undefined): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  const first = words[0]?.charAt(0) ?? '';
  const last = words.length > 1 ? (words[words.length - 1]?.charAt(0) ?? '') : '';
  return `${first}${last}`.toUpperCase();
}

/** Initials on a rounded square, the way people appear across the console. */
export default function Avatar({ name, size = 'sm', tone = 'brand', status, className = '' }: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center font-extrabold ${SIZES[size]} ${TONES[tone]} ${className}`}
    >
      {getInitials(name)}
      {status && (
        <span
          className={`absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-surface ${STATUS_DOTS[status]}`}
        />
      )}
    </span>
  );
}
