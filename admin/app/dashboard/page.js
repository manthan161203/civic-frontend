'use client';
import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  CircleAlert, CircleCheck, Clock, FileText, Megaphone, Activity, HardHat, ListTodo,
} from 'lucide-react';
import { formatDate, getIssueStatusLabel, getIssueTypeLabel } from '@civic/domain';
import { qk } from '@/api/queryKeys';
import { CivicMap, MapMarker } from '@/components/map/CivicMap';
import { adminIssuesApi } from '@/features/adminIssues/adminIssues.api';
import { insightsApi } from '@/features/insights/insights.api';
import { mapApi } from '@/features/map/map.api';
import { useAuthStore } from '@/store/authStore';
import { DashboardSkeleton } from '@/components/ui/SkeletonLoaders';
import { logger } from '@/lib/logger';
import { elapsed } from '@/lib/relativeTime';
import {
  CHART_AXIS_PROPS,
  CHART_BAR_RADIUS,
  CHART_GRID_PROPS,
  CHART_LEGEND_PROPS,
  CHART_TOOLTIP_PROPS,
  areaGradientId,
  issueTypeColor,
  seriesColor,
  statusColor,
} from '@/lib/chartColors';
import { toApiError } from '@civic/api-client';
import { ErrorPanel } from '@/components/ui/AsyncBoundary';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import EmptyState from '@/components/ui/EmptyState';
import PageHeader from '@/components/ui/PageHeader';
import StatCard from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/Badge';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, PieChart, Pie, Cell, Legend,
} from 'recharts';

const REFRESH_INTERVAL_MS = 60_000;
const WEEK_DAYS = 7;
const LATEST_PARAMS = { page: 1, size: 6 };
const DAILY_GRADIENT_ID = areaGradientId('dashboard-daily');

/** "Good morning" before noon, "Good afternoon" until five, then "Good evening". */
function greetingFor(date) {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/** Hours under a day stay hours; longer reads as days, which is how SLA targets are spoken. */
function formatResolutionTime(hours) {
  if (hours == null) return '—';
  return hours < 24 ? `${hours.toFixed(1)} h` : `${(hours / 24).toFixed(1)} d`;
}

function ChartEmpty({ height, label }) {
  return (
    <div className="flex items-center justify-center" style={{ height }}>
      <EmptyState size="sm" icon="activity" title={label} />
    </div>
  );
}

function DashboardMap({ points }) {
  return (
    <Card title="Issue heatmap" subtitle="Where reports are coming from" divided={false}>
      {!points || points.length === 0 ? (
        <ChartEmpty height={280} label="No issue locations to show" />
      ) : (
        <div className="overflow-hidden rounded-control border border-divider" style={{ height: 340 }}>
          <CivicMap
            defaultCenter={{ lat: 22.2587, lng: 71.1924 }}
            defaultZoom={7}
          >
            {points.map((p, i) => {
              const color = issueTypeColor(p.issue_type);
              const scale = p.weight === 3 ? 1.3 : p.weight === 2 ? 1.0 : 0.8;
              return (
                <MapMarker key={`hp-${i}`} position={{ lat: p.lat, lng: p.lng }}>
                  <div
                    style={{
                      width: 12 * scale, height: 12 * scale, borderRadius: '50%',
                      backgroundColor: color, border: '2px solid var(--color-surface)',
                      boxShadow: 'var(--shadow-elevation-1)',
                    }}
                  />
                </MapMarker>
              );
            })}
          </CivicMap>
        </div>
      )}
    </Card>
  );
}

function LatestReports({ query }) {
  const issues = query.data?.items ?? [];
  return (
    <Card
      title="Latest reports"
      subtitle="Newest issues in your area"
      divided={false}
      actions={
        <span className="inline-flex items-center gap-1.5 text-caption font-bold text-success">
          <span aria-hidden="true" className="size-2 rounded-full bg-success" />
          Every minute
        </span>
      }
    >
      {query.isPending ? (
        <ul className="space-y-3" aria-hidden="true">
          {Array.from({ length: 5 }, (_, i) => (
            <li key={i} className="flex items-center gap-3">
              <span className="size-9 rounded-control bg-divider" />
              <span className="h-3 flex-1 rounded-full bg-divider" />
            </li>
          ))}
        </ul>
      ) : query.error ? (
        <ErrorPanel error={query.error} onRetry={() => query.refetch()} compact />
      ) : issues.length === 0 ? (
        <EmptyState size="sm" icon="inbox" title="No reports yet" description="New issues will appear here." />
      ) : (
        <ul className="space-y-3.5">
          {issues.map((issue) => (
            <li key={issue.id} className="flex items-start gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary">
                <ListTodo size={18} strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">
                  {issue.custom_issue_type_label || getIssueTypeLabel(issue.issue_type)}
                  {issue.ward ? ` · ${issue.ward}` : ''}
                </p>
                <p className="text-caption font-normal text-ink-subtle">
                  {elapsed(issue.created_at) === 'just now' ? 'just now' : `${elapsed(issue.created_at)} ago`}
                </p>
              </div>
              <StatusBadge kind="issueStatus" value={issue.status} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  // Stats and the weekly analytics refresh every minute; the heatmap is a secondary panel
  // whose failure must not take the dashboard down.
  const statsQuery = useQuery({
    queryKey: qk.dashboard.stats(),
    queryFn: insightsApi.getDashboard,
    refetchInterval: REFRESH_INTERVAL_MS,
  });
  const weeklyQuery = useQuery({
    queryKey: qk.dashboard.analytics(WEEK_DAYS),
    queryFn: () => insightsApi.getAnalytics(WEEK_DAYS),
    refetchInterval: REFRESH_INTERVAL_MS,
  });
  const heatmapQuery = useQuery({ queryKey: qk.dashboard.heatmap(), queryFn: () => mapApi.getHeatmap() });
  // The newest reports in the admin's area, for the activity panel. The list endpoint returns
  // newest first, so the first page is the feed; it refreshes with the stats.
  const latestQuery = useQuery({
    queryKey: qk.issues.list(LATEST_PARAMS),
    queryFn: ({ signal }) => adminIssuesApi.list(LATEST_PARAMS, { signal }),
    refetchInterval: REFRESH_INTERVAL_MS,
  });
  const userName = useAuthStore((state) => state.user?.name);

  const stats = statsQuery.data ?? null;
  const analytics = weeklyQuery.data ?? null;
  const loading = statsQuery.isPending || weeklyQuery.isPending;
  const failure = statsQuery.error ?? weeklyQuery.error;
  const loadError = failure ? toApiError(failure) : null;
  const heatmapPoints = useMemo(
    () => (heatmapQuery.data?.points ?? []).filter((point) => point.lat && point.lng),
    [heatmapQuery.data],
  );
  const reload = () => {
    statsQuery.refetch();
    weeklyQuery.refetch();
  };

  // Was `catch {}`: on a 60-second poll the dashboard silently froze on whatever figures it
  // last fetched. The failure is logged here and labelled on screen below.
  useEffect(() => {
    if (failure) logger.error('Dashboard', 'Failed to load dashboard', failure);
  }, [failure]);
  useEffect(() => {
    if (heatmapQuery.error) logger.warn('Dashboard', 'Heatmap points failed to load', heatmapQuery.error);
  }, [heatmapQuery.error]);
  useEffect(() => {
    if (latestQuery.error) logger.warn('Dashboard', 'Latest reports failed to load', latestQuery.error);
  }, [latestQuery.error]);

  if (loading) {
    return <DashboardSkeleton />;
  }

  /*
   * A failed refresh used to be invisible.
   *
   * This screen polls every 60 seconds and swallowed every failure, so an
   * operator could sit reading hour-old counts with nothing on screen saying
   * the figures had stopped updating. Stale numbers presented as live ones are
   * worse than no numbers.
   *
   * The last good data is still shown underneath — losing the whole dashboard
   * over one failed poll would be an over-correction — but it is now labelled.
   */
  const staleBanner = loadError ? (
    <div>
      <ErrorPanel
        error={loadError}
        compact
        onRetry={reload}
      />
    </div>
  ) : null;

  const dailyData = analytics?.daily_counts
    ? Object.entries(analytics.daily_counts).map(([date, count]) => ({
        date,
        label: formatDate(date, 'en-IN', { day: '2-digit', month: 'short' }),
        count,
      }))
    : [];
  const typeData = analytics?.by_type
    ? Object.entries(analytics.by_type).map(([key, value]) => ({ key, name: getIssueTypeLabel(key), value }))
    : [];
  const statusData = analytics?.by_status
    ? Object.entries(analytics.by_status).map(([key, value]) => ({ key, name: getIssueStatusLabel(key), value }))
    : [];
  const topWards = analytics?.top_wards?.slice(0, 6) ?? [];
  const busiestCount = topWards[0]?.count || 1;

  const now = new Date();

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={formatDate(now.toISOString(), 'en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
        title={`${greetingFor(now)}${userName ? `, ${userName}` : ''}`}
        actions={
          <>
            <Button variant="secondary" onClick={() => router.push('/dashboard/issues')}>
              Open issues list
            </Button>
            <Button
              onClick={() => router.push('/dashboard/announcements')}
              leadingIcon={<Megaphone size={16} strokeWidth={2} aria-hidden="true" />}
            >
              New announcement
            </Button>
          </>
        }
      />

      {staleBanner}

      {/* Bento: four headline figures, then the week's chart beside the newest reports. */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Open issues"
          value={stats?.total_open ?? '—'}
          hint="Waiting for a worker"
          tone="danger"
          icon={<CircleAlert size={18} strokeWidth={1.75} aria-hidden="true" />}
        />
        <StatCard
          label="In progress"
          value={stats?.total_in_progress ?? '—'}
          hint="Assigned or being worked on"
          tone="primary"
          icon={<Activity size={18} strokeWidth={1.75} aria-hidden="true" />}
        />
        <StatCard
          label="Resolved today"
          value={stats?.total_resolved_today ?? '—'}
          hint="Since midnight"
          tone="success"
          icon={<CircleCheck size={18} strokeWidth={1.75} aria-hidden="true" />}
        />
        <StatCard
          label={`Reported, last ${WEEK_DAYS} days`}
          value={analytics?.total_in_period ?? '—'}
          sparkline={dailyData.map((day) => day.count)}
          hint="New reports per day"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card
          title="Reported per day"
          subtitle={`Last ${WEEK_DAYS} days`}
          divided={false}
          className="xl:col-span-2"
        >
          {dailyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={dailyData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id={DAILY_GRADIENT_ID} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={seriesColor(0)} stopOpacity={0.22} />
                    <stop offset="100%" stopColor={seriesColor(0)} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid {...CHART_GRID_PROPS} />
                <XAxis dataKey="label" {...CHART_AXIS_PROPS} />
                <YAxis allowDecimals={false} {...CHART_AXIS_PROPS} />
                <Tooltip {...CHART_TOOLTIP_PROPS} />
                <Area
                  type="monotone"
                  dataKey="count"
                  name="Reported"
                  stroke={seriesColor(0)}
                  strokeWidth={3}
                  fill={`url(#${DAILY_GRADIENT_ID})`}
                  activeDot={{ r: 5, strokeWidth: 2, stroke: 'var(--color-surface)' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <ChartEmpty height={240} label="No reports in this period" />
          )}
        </Card>

        <LatestReports query={latestQuery} />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card title="Busiest wards" subtitle={`Most reports, last ${WEEK_DAYS} days`} divided={false} flush className="xl:col-span-2">
          {topWards.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-sm">
                <thead>
                  <tr className="text-left text-[12px] font-bold uppercase tracking-wide text-ink-subtle">
                    <th scope="col" className="px-5 py-2.5">Ward</th>
                    <th scope="col" className="px-5 py-2.5">Share of the busiest</th>
                    <th scope="col" className="px-5 py-2.5 text-right">Reports</th>
                  </tr>
                </thead>
                <tbody>
                  {topWards.map((ward) => (
                    <tr key={ward.key} className="border-t border-divider">
                      <td className="px-5 py-3 font-semibold text-ink">{ward.key}</td>
                      <td className="px-5 py-3">
                        <span className="block h-2 w-full max-w-[220px] overflow-hidden rounded-full bg-surface-alt">
                          <span
                            className="block h-full rounded-full bg-gradient-brand"
                            style={{ width: `${(ward.count / busiestCount) * 100}%` }}
                          />
                        </span>
                      </td>
                      <td className="tabular px-5 py-3 text-right font-bold text-ink">{ward.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState size="sm" icon="locations" title="No ward data for this period" />
          )}
        </Card>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 xl:grid-cols-1">
          <StatCard
            label="Average time to fix"
            value={formatResolutionTime(stats?.avg_resolution_hours)}
            icon={<Clock size={18} strokeWidth={1.75} aria-hidden="true" />}
            tone="warning"
          />
          <StatCard
            label="Workers online"
            value={stats?.total_workers_online ?? '—'}
            icon={<HardHat size={18} strokeWidth={1.75} aria-hidden="true" />}
            tone="success"
          />
          <StatCard
            label="All issues"
            value={stats?.total_issues ?? '—'}
            hint="Since the start"
            icon={<FileText size={18} strokeWidth={1.75} aria-hidden="true" />}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="Issues by type" subtitle={`Last ${WEEK_DAYS} days`} divided={false}>
          {typeData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={typeData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid {...CHART_GRID_PROPS} />
                <XAxis dataKey="name" {...CHART_AXIS_PROPS} tick={{ ...CHART_AXIS_PROPS.tick, fontSize: 11 }} />
                <YAxis allowDecimals={false} {...CHART_AXIS_PROPS} />
                <Tooltip {...CHART_TOOLTIP_PROPS} />
                <Bar dataKey="value" name="Issues" radius={CHART_BAR_RADIUS} maxBarSize={36}>
                  {typeData.map((entry) => <Cell key={entry.key} fill={issueTypeColor(entry.key)} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <ChartEmpty height={240} label="No reports in this period" />
          )}
        </Card>

        <Card title="Issues by status" subtitle={`Last ${WEEK_DAYS} days`} divided={false}>
          {statusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={statusData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="45%"
                  outerRadius={84}
                  innerRadius={56}
                  paddingAngle={3}
                  cornerRadius={6}
                  stroke="var(--color-surface)"
                  strokeWidth={2}
                >
                  {statusData.map((entry) => <Cell key={entry.key} fill={statusColor(entry.key)} />)}
                </Pie>
                <Tooltip {...CHART_TOOLTIP_PROPS} />
                <Legend verticalAlign="bottom" {...CHART_LEGEND_PROPS} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <ChartEmpty height={260} label="No reports in this period" />
          )}
        </Card>
      </div>

      <DashboardMap points={heatmapPoints} />
    </div>
  );
}
