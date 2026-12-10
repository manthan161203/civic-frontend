'use client';
import { useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { qk } from '@/api/queryKeys';
import { CivicMap, MapMarker } from '@/components/map/CivicMap';
import { insightsApi } from '@/features/insights/insights.api';
import { mapApi } from '@/features/map/map.api';
import { DashboardSkeleton } from '../../src/components/ui/SkeletonLoaders';
import { logger } from '../../src/lib/logger';
import {
  CHART_GRID_COLOR,
  issueTypeColor,
  seriesColor,
  statusColor,
} from '../../src/lib/chartColors';
import { toApiError } from '@civic/api-client';
import { ErrorPanel } from '../../src/components/ui/AsyncBoundary';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend,
} from 'recharts';


const STAT_ICONS = {
  open: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{width:22,height:22}}>
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="8" x2="12" y2="12" />
      <line x1="12" y1="16" x2="12.01" y2="16" strokeWidth={3} strokeLinecap="round" />
    </svg>
  ),
  inProgress: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{width:22,height:22}}>
      <polyline points="23 4 23 10 17 10" />
      <polyline points="1 20 1 14 7 14" />
      <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15" />
    </svg>
  ),
  resolved: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{width:22,height:22}}>
      <path d="M22 11.08V12a10 10 0 11-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  ),
  total: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{width:22,height:22}}>
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <polyline points="10 9 9 9 8 9" />
    </svg>
  ),
  workers: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{width:22,height:22}}>
      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 00-3-3.87" />
      <path d="M16 3.13a4 4 0 010 7.75" />
    </svg>
  ),
  time: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} style={{width:22,height:22}}>
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  ),
};

function StatCard({ label, value, sub, colorClass, icon }) {
  return (
    <div className="bg-surface rounded-xl p-5 shadow-sm border border-divider flex items-start gap-4">
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 ${colorClass}`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-2xl font-black text-ink leading-tight">{value ?? '—'}</div>
        <div className="text-sm font-semibold text-ink-muted mt-0.5">{label}</div>
        {sub && <div className="text-xs text-ink-subtle mt-0.5">{sub}</div>}
      </div>
    </div>
  );
}

function DashboardMap({ points }) {
  if (!points || points.length === 0) {
    return (
      <div className="bg-surface rounded-card border border-divider p-5">
        <h2 className="text-sm font-bold text-ink-muted mb-3">Issue Heatmap</h2>
        <div className="h-[280px] flex items-center justify-center text-ink-subtle text-sm">No issue locations to display</div>
      </div>
    );
  }

  return (
    <div className="bg-surface rounded-card border border-divider p-5">
      <h2 className="text-sm font-bold text-ink-muted mb-3">Issue Heatmap</h2>
      <div className="rounded-xl overflow-hidden border border-divider" style={{ height: 320 }}>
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
                    backgroundColor: color, border: '1.5px solid var(--color-surface)',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.25)',
                  }}
                />
              </MapMarker>
            );
          })}
        </CivicMap>
      </div>
    </div>
  );
}

const REFRESH_INTERVAL_MS = 60_000;
const WEEK_DAYS = 7;

export default function DashboardPage() {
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
    <div className="mb-4">
      <ErrorPanel
        error={loadError}
        compact
        onRetry={reload}
      />
    </div>
  ) : null;

  const dailyData = analytics?.daily_counts
    ? Object.entries(analytics.daily_counts).map(([date, count]) => ({ date, count }))
    : [];
  const typeData = analytics?.by_type
    ? Object.entries(analytics.by_type).map(([name, value]) => ({ name: name.replace(/_/g, ' '), value }))
    : [];
  const statusData = analytics?.by_status
    ? Object.entries(analytics.by_status).map(([name, value]) => ({ name, value }))
    : [];

  return (
    <div className="space-y-6">
      {staleBanner}
      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard label="Open Issues" value={stats?.total_open} sub="Awaiting assignment"
          colorClass="bg-danger-soft text-danger" icon={STAT_ICONS.open} />
        <StatCard label="In Progress" value={stats?.total_in_progress} sub="Workers assigned"
          colorClass="bg-primary-soft text-primary" icon={STAT_ICONS.inProgress} />
        <StatCard label="Resolved Today" value={stats?.total_resolved_today} sub="Closed today"
          colorClass="bg-success-soft text-success" icon={STAT_ICONS.resolved} />
        <StatCard label="Total Issues" value={stats?.total_issues} sub="All time"
          colorClass="bg-accent-soft text-accent" icon={STAT_ICONS.total} />
        <StatCard label="Workers Online" value={stats?.total_workers_online} sub="Currently active"
          colorClass="bg-success-soft text-success" icon={STAT_ICONS.workers} />
        <StatCard
          label="Avg Resolution"
          value={stats?.avg_resolution_hours != null ? `${stats.avg_resolution_hours.toFixed(1)}h` : '—'}
          sub="Average time to resolve"
          colorClass="bg-warning-soft text-warning"
          icon={STAT_ICONS.time}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-surface rounded-card border border-divider p-5">
          <h2 className="text-sm font-bold text-ink-muted mb-4">Issues — Last 7 Days</h2>
          {dailyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={dailyData}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_COLOR} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke={seriesColor(0)} strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-ink-subtle text-sm">No trend data</div>
          )}
        </div>

        <div className="bg-surface rounded-card border border-divider p-5">
          <h2 className="text-sm font-bold text-ink-muted mb-4">Issues by Type</h2>
          {typeData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={typeData}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID_COLOR} />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" fill={seriesColor(0)} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-ink-subtle text-sm">No data</div>
          )}
        </div>
      </div>

      {/* Status Pie + Top Wards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-surface rounded-card border border-divider p-5">
          <h2 className="text-sm font-bold text-ink-muted mb-4">Issues by Status</h2>
          {statusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="45%" outerRadius={70} innerRadius={35} paddingAngle={3} label={({ name, percent }) => `${(percent * 100).toFixed(0)}%`} labelLine={true}>
                  {statusData.map((entry) => <Cell key={entry.name} fill={statusColor(entry.name)} />)}
                </Pie>
                <Tooltip />
                <Legend verticalAlign="bottom" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12, paddingTop: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[280px] flex items-center justify-center text-ink-subtle text-sm">No data</div>
          )}
        </div>

        <div className="bg-surface rounded-card border border-divider p-5">
          <h2 className="text-sm font-bold text-ink-muted mb-4">Top Wards by Issue Count</h2>
          {analytics?.top_wards?.length > 0 ? (
            <div className="space-y-2.5">
              {analytics.top_wards.slice(0, 6).map((w, i) => (
                <div key={i} className="flex items-center gap-3">
                  <span className="text-xs text-ink-subtle w-4 font-bold">{i + 1}</span>
                  <div className="flex-1">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium text-ink-muted">{w.key}</span>
                      <span className="text-ink-subtle font-semibold">{w.count}</span>
                    </div>
                    <div className="h-1.5 bg-surface-alt rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all"
                        style={{ width: `${(w.count / analytics.top_wards[0].count) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-ink-subtle text-sm">No ward data</div>
          )}
        </div>
      </div>

      {/* Issue Heatmap */}
      <DashboardMap points={heatmapPoints} />
    </div>
  );
}
