'use client';
/**
 * Analytics Dashboard Component
 * Displays comprehensive analytics and metrics for civic issues.
 * Features:
 * - Multi-day (7/14/30/90) analytics filtering
 * - Charts: Daily trends, issue type, status, priority distribution
 * - Top wards ranking
 * - PDF export functionality
 */
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getErrorMessage } from '@civic/api-client';
import { qk } from '@/api/queryKeys';
import { insightsApi } from '@/features/insights/insights.api';
import { useLocationTree } from '@/features/locations/locations.queries';
import { logger } from '../../../src/lib/logger';
import { useAuthStore } from '../../../src/store/authStore';
import AdminScopeHeader from '../../../src/components/AdminScopeHeader';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { FileDown } from 'lucide-react';
import { formatDate, getIssuePriorityLabel, getIssueStatusLabel, getIssueTypeLabel } from '@civic/domain';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useUiStore } from '@/store/uiStore';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import EmptyState from '@/components/ui/EmptyState';
import PageHeader from '@/components/ui/PageHeader';
import SegmentedControl from '@/components/ui/SegmentedControl';
import StatCard from '@/components/ui/StatCard';
import { ErrorPanel } from '@/components/ui/AsyncBoundary';
import { SkeletonCards, SkeletonRegion } from '@/components/ui/Skeleton';
import Skeleton from '@/components/ui/Skeleton';
import {
  CHART_AXIS_PROPS,
  CHART_BAR_RADIUS,
  CHART_BAR_RADIUS_HORIZONTAL,
  CHART_GRID_PROPS,
  CHART_LEGEND_PROPS,
  CHART_TOOLTIP_PROPS,
  areaGradientId,
  issueTypeColor,
  priorityColor,
  seriesColor,
  statusColor,
} from '@/lib/chartColors';

const COMPONENT_NAME = 'AnalyticsPage';
const RANGE_OPTIONS = [7, 14, 30, 90].map((dayCount) => ({ value: String(dayCount), label: `${dayCount} days` }));
const DAILY_GRADIENT_ID = areaGradientId('analytics-daily');

function ChartEmpty({ height }) {
  return (
    <div className="flex items-center justify-center" style={{ height }}>
      <EmptyState size="sm" icon="analytics" title="No reports in this period" />
    </div>
  );
}

export default function AnalyticsPage() {
  const { user } = useAuthStore();
  const [days, setDays] = useState(30);
  const [exporting, setExporting] = useState(false);

  const { tree: locationTree } = useLocationTree();

  const analyticsQuery = useQuery({
    queryKey: qk.dashboard.analytics(days),
    queryFn: () => insightsApi.getAnalytics(Number(days)),
  });
  const data = analyticsQuery.data ?? null;
  const loading = analyticsQuery.isPending;
  const error = analyticsQuery.error ? getErrorMessage(analyticsQuery.error, 'Failed to load analytics data') : null;

  /**
   * Generate and download PDF analytics report
   * Includes summary stats, issues by type/priority, top wards
   */
  const handleExportPDF = async () => {
    if (!data) {
      logger.warn(COMPONENT_NAME, 'PDF export attempted with no data available');
      return;
    }
    
    setExporting(true);
    try {
      logger.info(COMPONENT_NAME, `Generating PDF report for ${days}-day period`);
      
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      let yPosition = 10;

      // Title
      doc.setFontSize(20);
      doc.text('Civic Seva Issues Analytics Report', pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 10;

      // Metadata
      doc.setFontSize(10);
      doc.setTextColor(100);
      const now = new Date();
      doc.text(`Generated: ${now.toLocaleString()}`, pageWidth / 2, yPosition, { align: 'center' });
      doc.text(`Period: Last ${days} days`, pageWidth / 2, yPosition + 5, { align: 'center' });
      yPosition += 15;

      // Summary statistics
      doc.setTextColor(0);
      doc.setFontSize(12);
      doc.text('Summary Statistics', 10, yPosition);
      yPosition += 8;

      /*
       * `GET /admin/analytics` returns period aggregates:
       *   { period_days, total_in_period, daily_counts, by_type, by_status,
       *     by_priority, top_wards }
       *
       * This block used to read `total_issues`, `open_issues`,
       * `resolved_issues` and `escalated_issues` — the shape of
       * `GET /admin/dashboard`, a different endpoint. None of those keys exist
       * here, so every row exported as 0 and the resolution-rate line, gated on
       * two undefined values, never rendered at all.
       */
      const byStatus = data.by_status || {};
      const totalInPeriod = data.total_in_period || 0;
      const resolved = (byStatus.resolved || 0) + (byStatus.closed || 0);
      const open = byStatus.open || 0;
      const inProgress = (byStatus.in_progress || 0) + (byStatus.assigned || 0);

      const summaryData = [
        ['Metric', 'Value'],
        ['Total Issues', totalInPeriod],
        ['Open Issues', open],
        ['In Progress', inProgress],
        ['Resolved Issues', resolved],
      ];

      if (totalInPeriod > 0) {
        const resolutionRate = ((resolved / totalInPeriod) * 100).toFixed(1);
        summaryData.push(['Resolution Rate', `${resolutionRate}%`]);
      }

      autoTable(doc, {
        head: [summaryData[0]],
        body: summaryData.slice(1),
        startY: yPosition,
        margin: { left: 10, right: 10 },
      });
      yPosition = doc.lastAutoTable?.finalY || yPosition;

      // Issues by type
      if (data.by_type && Object.keys(data.by_type).length > 0) {
        yPosition += 10;
        doc.setFontSize(12);
        doc.text('Issues by Type', 10, yPosition);
        yPosition += 5;

        const typeData = Object.entries(data.by_type).map(([type, count]) => [
          type.replace(/_/g, ' ').charAt(0).toUpperCase() + type.replace(/_/g, ' ').slice(1),
          count,
        ]);

        autoTable(doc, {
          head: [['Type', 'Count']],
          body: typeData,
          startY: yPosition,
          margin: { left: 10, right: 10 },
        });
      }

      // Issues by priority
      if (data.by_priority && Object.keys(data.by_priority).length > 0) {
        yPosition = doc.lastAutoTable?.finalY + 10 || yPosition + 10;
        doc.setFontSize(12);
        doc.text('Issues by Priority', 10, yPosition);
        yPosition += 5;

        const priorityData = Object.entries(data.by_priority).map(([priority, count]) => [
          priority.charAt(0).toUpperCase() + priority.slice(1),
          count,
        ]);

        autoTable(doc, {
          head: [['Priority', 'Count']],
          body: priorityData,
          startY: yPosition,
          margin: { left: 10, right: 10 },
        });
      }

      // Top wards
      if (data.top_wards && data.top_wards.length > 0) {
        yPosition = doc.lastAutoTable?.finalY + 10 || yPosition + 10;
        doc.setFontSize(12);
        doc.text('Top Wards by Issue Count', 10, yPosition);
        yPosition += 5;

        const wardData = data.top_wards.slice(0, 10).map((ward, idx) => [
          idx + 1,
          ward.key || 'Unknown',
          ward.count,
        ]);

        autoTable(doc, {
          head: [['Rank', 'Ward', 'Count']],
          body: wardData,
          startY: yPosition,
          margin: { left: 10, right: 10 },
        });
      }

      const filename = `civic-analytics-${days}d-${now.toISOString().split('T')[0]}.pdf`;
      doc.save(filename);
      logger.info(COMPONENT_NAME, `PDF report exported successfully: ${filename}`);
    } catch (error) {
      logger.error(COMPONENT_NAME, 'Failed to export PDF report', error);
      useUiStore.getState().addToast('Could not generate the PDF export.', 'error');
    } finally {
      setExporting(false);
    }
  };

  // Convert data for charts
  const daily = data?.daily_counts
    ? Object.entries(data.daily_counts).map(([date, count]) => ({
        date,
        label: formatDate(date, 'en-IN', { day: '2-digit', month: 'short' }),
        count,
      }))
    : [];
  const byType = data?.by_type
    ? Object.entries(data.by_type).map(([key, value]) => ({ key, name: getIssueTypeLabel(key), value }))
    : [];
  const byStatus = data?.by_status
    ? Object.entries(data.by_status).map(([key, value]) => ({ key, name: getIssueStatusLabel(key), value }))
    : [];
  const byPriority = data?.by_priority
    ? Object.entries(data.by_priority).map(([key, value]) => ({ key, name: getIssuePriorityLabel(key), value }))
    : [];
  const statusCounts = data?.by_status || {};
  const openCount = statusCounts.open || 0;
  const inProgressCount = (statusCounts.in_progress || 0) + (statusCounts.assigned || 0);
  const resolvedCount = (statusCounts.resolved || 0) + (statusCounts.closed || 0);
  const topWards = data?.top_wards?.slice(0, 8) ?? [];

  const header = (
    <PageHeader
      title="Analytics"
      subtitle="What is reported, where, and how far it has got."
      actions={
        <>
          <SegmentedControl
            label="Period"
            options={RANGE_OPTIONS}
            value={String(days)}
            onChange={(value) => setDays(Number(value))}
          />
          <Button
            variant="secondary"
            onClick={handleExportPDF}
            disabled={!data}
            isLoading={exporting}
            loadingText="Exporting…"
            leadingIcon={<FileDown size={16} strokeWidth={2} aria-hidden="true" />}
          >
            Export PDF
          </Button>
        </>
      }
    />
  );

  // Error state
  if (error) {
    return (
      <div className="space-y-5">
        {header}
        <ErrorPanel error={analyticsQuery.error} onRetry={() => analyticsQuery.refetch()} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {header}

      {/* Admin Scope Header */}
      {user && <AdminScopeHeader user={user} locationTree={locationTree} />}

      {loading ? (
        <SkeletonRegion label="Loading analytics">
          <div className="space-y-4">
            <SkeletonCards count={4} />
            <div className="rounded-card border border-border bg-surface p-5 shadow-elevation-1">
              <Skeleton height={14} width="12rem" />
              <Skeleton height={240} className="mt-5" rounded="card" />
            </div>
          </div>
        </SkeletonRegion>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label={`Reported, last ${days} days`}
              value={(data?.total_in_period ?? 0).toLocaleString()}
              sparkline={daily.map((day) => day.count)}
            />
            <StatCard label="Still open" value={openCount.toLocaleString()} tone="danger" icon="alertCircle" />
            <StatCard label="Assigned or in progress" value={inProgressCount.toLocaleString()} tone="primary" icon="activity" />
            <StatCard label="Resolved or closed" value={resolvedCount.toLocaleString()} tone="success" icon="checkCircle" />
          </div>

          <Card title="Reported per day" subtitle={`Last ${days} days`} divided={false}>
            {daily.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <AreaChart data={daily} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    <linearGradient id={DAILY_GRADIENT_ID} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={seriesColor(0)} stopOpacity={0.22} />
                      <stop offset="100%" stopColor={seriesColor(0)} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid {...CHART_GRID_PROPS} />
                  <XAxis dataKey="label" {...CHART_AXIS_PROPS} minTickGap={16} />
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
              <ChartEmpty height={260} />
            )}
          </Card>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card title="By issue type" divided={false}>
              {byType.length > 0 ? (
                <ResponsiveContainer width="100%" height={Math.max(220, byType.length * 34)}>
                  <BarChart data={byType} layout="vertical" margin={{ top: 4, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid {...CHART_GRID_PROPS} vertical horizontal={false} />
                    <XAxis type="number" allowDecimals={false} {...CHART_AXIS_PROPS} />
                    <YAxis dataKey="name" type="category" {...CHART_AXIS_PROPS} width={110} />
                    <Tooltip {...CHART_TOOLTIP_PROPS} />
                    <Bar dataKey="value" name="Issues" radius={CHART_BAR_RADIUS_HORIZONTAL} maxBarSize={22}>
                      {byType.map((entry) => (
                        <Cell key={entry.key} fill={issueTypeColor(entry.key)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <ChartEmpty height={220} />
              )}
            </Card>

            <Card title="By status" divided={false}>
              {byStatus.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie
                      data={byStatus}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="45%"
                      outerRadius={88}
                      innerRadius={58}
                      paddingAngle={3}
                      cornerRadius={6}
                      stroke="var(--color-surface)"
                      strokeWidth={2}
                    >
                      {byStatus.map((entry) => (
                        <Cell key={entry.key} fill={statusColor(entry.key)} />
                      ))}
                    </Pie>
                    <Tooltip {...CHART_TOOLTIP_PROPS} />
                    <Legend verticalAlign="bottom" {...CHART_LEGEND_PROPS} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <ChartEmpty height={260} />
              )}
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card title="By priority" divided={false}>
              {byPriority.length > 0 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={byPriority} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid {...CHART_GRID_PROPS} />
                    <XAxis dataKey="name" {...CHART_AXIS_PROPS} />
                    <YAxis allowDecimals={false} {...CHART_AXIS_PROPS} />
                    <Tooltip {...CHART_TOOLTIP_PROPS} />
                    <Bar dataKey="value" name="Issues" radius={CHART_BAR_RADIUS} maxBarSize={48}>
                      {byPriority.map((entry) => (
                        <Cell key={entry.key} fill={priorityColor(entry.key)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <ChartEmpty height={220} />
              )}
            </Card>

            <Card title="Busiest wards" subtitle="Most reports in this period" divided={false}>
              {topWards.length > 0 ? (
                <ol className="space-y-3">
                  {topWards.map((ward, index) => (
                    <li key={ward.key || index} className="flex items-center gap-3">
                      <span className="tabular w-5 text-caption font-bold text-ink-subtle">{index + 1}</span>
                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex justify-between gap-3 text-sm">
                          <span className="truncate font-semibold text-ink">{ward.key || 'Unknown'}</span>
                          <span className="tabular font-bold text-ink">{ward.count}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-surface-alt">
                          <div
                            className="h-full rounded-full bg-gradient-brand"
                            style={{ width: `${(ward.count / (topWards[0].count || 1)) * 100}%` }}
                          />
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <EmptyState size="sm" icon="locations" title="No ward data for this period" />
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
