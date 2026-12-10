import { TrendingDown, TrendingUp } from 'lucide-react';
import { useId, type ReactNode } from 'react';

import Icon, { type IconName } from './Icon';

export type StatTone = 'default' | 'primary' | 'danger' | 'warning' | 'success';

export interface StatTrend {
  /** Already formatted, e.g. "8%" or "+3". */
  label: string;
  direction: 'up' | 'down';
  /** Whether this direction is good news; it picks the colour, not the arrow. */
  isGood: boolean;
}

export interface StatCardProps {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  tone?: StatTone;
  /** A name from Icon, or any node. */
  icon?: IconName | ReactNode;
  trend?: StatTrend;
  /** Recent values, oldest first; drawn as a small line under the figure. */
  sparkline?: readonly number[];
  /** Tints the whole card with the tone, for the one figure that needs attention now. */
  isHighlighted?: boolean;
  className?: string;
}

const VALUE_TONE: Record<StatTone, string> = {
  default: 'text-ink',
  primary: 'text-primary',
  danger: 'text-danger',
  warning: 'text-warning',
  success: 'text-success',
};

const ICON_TONE: Record<StatTone, string> = {
  default: 'bg-primary-soft text-primary',
  primary: 'bg-primary-soft text-primary',
  danger: 'bg-danger-soft text-danger',
  warning: 'bg-warning-soft text-warning',
  success: 'bg-success-soft text-success',
};

const HIGHLIGHT_TONE: Record<StatTone, string> = {
  default: 'border-border bg-surface',
  primary: 'border-primary/25 bg-primary-soft',
  danger: 'border-danger/25 bg-danger-soft',
  warning: 'border-warning/25 bg-warning-soft',
  success: 'border-success/25 bg-success-soft',
};

/** The sparkline stroke follows the tone; the default is the primary blue. */
const SPARK_COLOUR: Record<StatTone, string> = {
  default: 'var(--color-primary)',
  primary: 'var(--color-primary)',
  danger: 'var(--color-danger)',
  warning: 'var(--color-warning)',
  success: 'var(--color-success)',
};

const SPARK_WIDTH = 100;
const SPARK_HEIGHT = 32;

/** Points for an SVG path, scaled into the sparkline box with a little headroom. */
export function buildSparklinePath(values: readonly number[]): string {
  if (values.length < 2) return '';
  const lowest = Math.min(...values);
  const highest = Math.max(...values);
  const range = highest - lowest || 1;
  const step = SPARK_WIDTH / (values.length - 1);
  return values
    .map((value, index) => {
      const x = index * step;
      const y = SPARK_HEIGHT - 3 - ((value - lowest) / range) * (SPARK_HEIGHT - 6);
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
}

function Sparkline({ values, colour }: { values: readonly number[]; colour: string }) {
  const gradientId = useId();
  const line = buildSparklinePath(values);
  if (!line) return null;
  const area = `${line} L${SPARK_WIDTH} ${SPARK_HEIGHT} L0 ${SPARK_HEIGHT} Z`;
  return (
    <svg
      viewBox={`0 0 ${SPARK_WIDTH} ${SPARK_HEIGHT}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      className="mt-3 h-8 w-full"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={colour} stopOpacity={0.18} />
          <stop offset="100%" stopColor={colour} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <path d={line} fill="none" stroke={colour} strokeWidth={2} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/**
 * A key figure: label, value, an optional trend and a small sparkline. Used by the dashboard
 * bento, SLA, surveys, AI insights and the worker report. Every number shown comes from the
 * caller's API data; the card never invents a trend.
 */
export default function StatCard({
  label,
  value,
  hint,
  tone = 'default',
  icon,
  trend,
  sparkline,
  isHighlighted = false,
  className = '',
}: StatCardProps) {
  const iconNode =
    typeof icon === 'string' ? <Icon name={icon as IconName} size={18} /> : icon;
  const trendTone = trend ? (trend.isGood ? 'text-success' : 'text-danger') : '';
  const TrendIcon = trend?.direction === 'down' ? TrendingDown : TrendingUp;

  return (
    <div
      className={`rounded-card border p-5 shadow-elevation-1 ${
        isHighlighted ? HIGHLIGHT_TONE[tone] : 'border-border bg-surface'
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className={`text-label ${isHighlighted ? VALUE_TONE[tone] : 'text-ink-subtle'}`}>{label}</p>
        {trend ? (
          <span className={`inline-flex items-center gap-1 text-caption font-semibold ${trendTone}`}>
            <TrendIcon size={14} strokeWidth={2} aria-hidden="true" />
            {trend.label}
          </span>
        ) : (
          iconNode && (
            <span
              className={`flex size-9 shrink-0 items-center justify-center rounded-control ${ICON_TONE[tone]}`}
            >
              {iconNode}
            </span>
          )
        )}
      </div>
      {/* tabular so a row of these does not ripple as the numbers change */}
      <p className={`tabular mt-1 text-[2rem] font-extrabold leading-tight tracking-tight ${VALUE_TONE[tone]}`}>
        {value}
      </p>
      {sparkline && sparkline.length > 1 ? (
        <Sparkline values={sparkline} colour={SPARK_COLOUR[tone]} />
      ) : null}
      {hint && <p className="mt-2 text-caption text-ink-subtle">{hint}</p>}
    </div>
  );
}
