import { useState, useCallback } from 'react';
import {
  View, Text, FlatList, SectionList, StyleSheet,
  RefreshControl, ScrollView,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useUiStore } from '../../src/store/uiStore';
import { getErrorMessage } from '@civic/api-client';
import { getIssuePriorityLabel, getIssueStatusLabel } from '@civic/domain';
import { workersApi } from '../../src/features/workers/workers.api';
import { getPriorityTone } from '../../src/components/ui/Pill';
import WorkerTaskCard from '../../src/features/workers/components/WorkerTaskCard';
import { useTheme } from '../../src/theme';
import { IssueListSkeleton } from '../../src/components/Skeleton';
import ErrorState from '../../src/components/ErrorState';
import ScreenHeader from '../../src/components/ui/ScreenHeader';
import SegmentedControl from '../../src/components/ui/SegmentedControl';
import StatCard from '../../src/components/ui/StatCard';
import { TAB_BAR_CENTRAL_OVERHANG } from '../../src/components/ui/TabBar';
import Chip from '../../src/components/ui/Chip';
import Button from '../../src/components/ui/Button';
import Sheet from '../../src/components/ui/Sheet';
import TextField from '../../src/components/ui/TextField';
import EmptyState from '../../src/components/ui/EmptyState';
import { logger } from '../../src/utils/logger';
import { useLanguage, useT } from '@/i18n';

/*
 * The backend enum is exactly: urgent | high | medium | low.
 *
 * Every map on this screen once led with `critical`, which the API cannot produce: the
 * "Critical" filter chip always returned nothing, there was no chip for `urgent`, and sorting
 * by priority pushed the most urgent work to the bottom. The filters, the sort order and the
 * tones (workerTask.utils.ts) all use the real four.
 */

function SummaryRow({ tasks, history }) {
  // Mirrors the section predicates below, blocked-first, so the totals
  // and the list under them cannot disagree.
  const blocked    = tasks.filter((t) => t.is_blocked).length;
  const assigned   = tasks.filter((t) => !t.is_blocked && t.status === 'assigned').length;
  const inProgress = tasks.filter((t) => !t.is_blocked && t.status === 'in_progress').length;
  const done       = history.filter((t) => ['resolved', 'closed'].includes(t.status)).length;
  const translate = useT();
  const language = useLanguage();

  return (
    <View style={styles.summary}>
      <StatCard value={assigned} label={getIssueStatusLabel('assigned', language)} tone="primary" style={styles.summaryTile} />
      <StatCard value={inProgress} label={getIssueStatusLabel('in_progress', language)} tone="warning" style={styles.summaryTile} />
      <StatCard value={blocked} label={translate('worker.shared.blocked')} tone="danger" style={styles.summaryTile} />
      <StatCard value={done} label={translate('worker.shared.done')} tone="success" style={styles.summaryTile} />
    </View>
  );
}

function SectionHeader({ title, count, tone }) {
  const theme = useTheme();
  return (
    <View style={styles.sectionHeader} accessibilityRole="header">
      <View style={[styles.sectionDot, { backgroundColor: theme.colors[tone] }]} />
      <Text style={[theme.type.label, theme.fonts.bold, styles.flex, { color: theme.colors['ink-muted'] }]}>{title}</Text>
      <View style={[styles.sectionCount, { backgroundColor: theme.colors[`${tone}-soft`], borderRadius: theme.radius.full }]}>
        <Text style={[theme.type.caption, theme.fonts.extrabold, { color: theme.colors[`${tone}-strong`] }]}>{count}</Text>
      </View>
    </View>
  );
}

/*
 * Sections, in the order a worker should deal with them.
 *
 * **Blocked is not a status.** `Issue.status` is a Postgres enum of exactly
 * `open | assigned | in_progress | resolved | closed`; blocking is the separate
 * `is_blocked` boolean, which is why `match` is a predicate here rather than a
 * status string. Matching on `t.status === 'blocked'` — which is what this did
 * — is never true, so the Blocked section never rendered and the counter in the
 * banner was permanently 0. A worker who blocked a task could not see it listed
 * as blocked anywhere in the app, while admins have a whole screen for exactly
 * that state.
 *
 * Blocked comes first and is matched first: a blocked task still carries its
 * underlying status, so without an explicit order it would appear twice.
 */
const ACTIVE_SECTIONS = [
  { key: 'blocked',     tone: 'danger',  match: (t) => t.is_blocked },
  { key: 'in_progress', tone: 'warning', match: (t) => !t.is_blocked && t.status === 'in_progress' },
  { key: 'assigned',    tone: 'info',    match: (t) => !t.is_blocked && t.status === 'assigned' },
];

// Filter labels are read in the current language when drawn: priorities and statuses from
// @civic/domain, "All" from the dictionary.
const PRIORITY_FILTER_KEYS = ['all', 'urgent', 'high', 'medium', 'low'];

const HISTORY_STATUS_FILTER_KEYS = ['all', 'resolved', 'closed'];

const SORT_OPTIONS = [
  { key: 'newest',   labelKey: 'worker.tasks.sortNewest',   icon: 'calendar' },
  { key: 'oldest',   labelKey: 'worker.tasks.sortOldest',   icon: 'history' },
  { key: 'priority', labelKey: 'worker.tasks.sortPriority', icon: 'flag' },
];

const PRIORITY_ORDER = { urgent: 0, high: 1, medium: 2, low: 3 };

function FilterChips({ options, selected, onSelect, hasPriorityDots = false }) {
  const theme = useTheme();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.chipsScroll}
      contentContainerStyle={styles.chips}
    >
      {options.map(({ key, label }) => (
        <Chip
          key={key}
          label={label}
          isSelected={selected === key}
          onPress={() => onSelect(key)}
          dotColor={hasPriorityDots && key !== 'all' ? theme.colors[getPriorityTone(key)] : undefined}
        />
      ))}
    </ScrollView>
  );
}

function SortChips({ sort, onSort }) {
  const theme = useTheme();
  const translate = useT();
  return (
    <View style={styles.sortRow}>
      <Text style={[theme.type.caption, theme.fonts.semibold, { color: theme.colors['ink-subtle'] }]}>
        {translate('worker.tasks.sortLabel')}
      </Text>
      {SORT_OPTIONS.map(({ key, labelKey, icon }) => (
        <Chip
          key={key}
          label={translate(labelKey)}
          icon={icon}
          variant="choice"
          isSelected={sort === key}
          onPress={() => onSort(key)}
          accessibilityLabel={translate('worker.tasks.sortByAccessibility', { option: translate(labelKey) })}
        />
      ))}
    </View>
  );
}

export default function TasksScreen() {
  const router = useRouter();
  const translate = useT();
  const language = useLanguage();
  const theme = useTheme();
  const { addToast } = useUiStore();
  const [tab, setTab]                   = useState('active');
  const [tasks, setTasks]               = useState([]);
  const [history, setHistory]           = useState([]);
  const [loading, setLoading]           = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [refreshing, setRefreshing]     = useState(false);
  const [priorityFilter, setPriority]   = useState('all');
  const [historyStatus, setHistStatus]  = useState('all');
  const [sort, setSort]                 = useState('newest');
  const [rejectModal, setRejectModal]   = useState(null); // task id
  const [rejectReason, setRejectReason] = useState('');
  const [actionLoading, setActionLoading] = useState(null); // task id being acted on

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const [activeRes, histRes] = await Promise.all([
        workersApi.listTasks(),
        workersApi.listTaskHistory({ page: 1, size: 50 }),
      ]);
      setTasks(activeRes);
      setHistory(histRes.items);
    } catch (err) {
      setLoadError(err);
      // Was `console.warn` only, so a failed load rendered as an empty
      // list — indistinguishable from having nothing to show, and with
      // no way to try again.
      logger.error('Failed to load worker tasks', err);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    load().finally(() => setLoading(false));
  }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleAccept = async (taskId) => {
    setActionLoading(taskId);
    try {
      await workersApi.acceptTask(taskId);
      setTasks((prev) => prev.map((t) => t.id === taskId ? { ...t, status: 'in_progress' } : t));
      addToast(translate('worker.tasks.accepted'), 'success');
    } catch (err) {
      const errorMsg = getErrorMessage(err, translate('worker.tasks.acceptFailed'));
      addToast(errorMsg, 'error');
    }
    setActionLoading(null);
  };

  const handleReject = (taskId) => {
    setRejectReason('');
    setRejectModal(taskId);
  };

  const submitReject = async () => {
    if (!rejectReason.trim()) return;
    const taskId = rejectModal;
    setRejectModal(null);
    setActionLoading(taskId);
    try {
      await workersApi.rejectTask(taskId, rejectReason.trim());
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      addToast(translate('worker.tasks.rejected'), 'success');
    } catch (err) {
      const errorMsg = getErrorMessage(err, translate('worker.tasks.rejectFailed'));
      addToast(errorMsg, 'error');
    }
    setActionLoading(null);
  };

  // ── Active tab filtering ──────────────────────────────────────────────────
  const filteredTasks = priorityFilter === 'all'
    ? tasks
    : tasks.filter((t) => t.priority === priorityFilter);

  const sections = ACTIVE_SECTIONS
    .map(({ key, tone, match }) => ({
      key,
      title: key === 'blocked' ? translate('worker.shared.blocked') : getIssueStatusLabel(key, language),
      tone,
      data: filteredTasks.filter(match),
    }))
    .filter((s) => s.data.length > 0);

  // ── History tab filtering + sorting ──────────────────────────────────────
  let filteredHistory = historyStatus === 'all'
    ? history
    : history.filter((t) => t.status === historyStatus);

  filteredHistory = [...filteredHistory].sort((a, b) => {
    if (sort === 'newest')   return new Date(b.created_at) - new Date(a.created_at);
    if (sort === 'oldest')   return new Date(a.created_at) - new Date(b.created_at);
    if (sort === 'priority') return (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9);
    return 0;
  });

  const header = <ScreenHeader title={translate('worker.tasks.title')} subtitle={translate('worker.tasks.subtitle')} />;

  const priorityFilters = PRIORITY_FILTER_KEYS.map((key) => ({
    key,
    label: key === 'all' ? translate('worker.shared.filterAll') : getIssuePriorityLabel(key, language),
  }));
  const historyStatusFilters = HISTORY_STATUS_FILTER_KEYS.map((key) => ({
    key,
    label: key === 'all' ? translate('worker.shared.filterAll') : getIssueStatusLabel(key, language),
  }));

  // A skeleton, not a full-screen spinner: replacing the whole screen
  // wipes the header and any list already rendered, so a refresh looked
  // like a navigation event.
  if (loading) {
    return (
      <View style={styles.container}>
        {header}
        <IssueListSkeleton />
      </View>
    );
  }
  if (loadError) {
    return (
      <View style={styles.container}>
        {header}
        <ErrorState error={loadError} onRetry={load} />
      </View>
    );
  }

  const refreshControl = (
    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} />
  );

  return (
    <View style={styles.container}>
      {header}
      <SummaryRow tasks={tasks} history={history} />

      <SegmentedControl
        style={styles.segments}
        accessibilityLabel={translate('worker.tasks.listsAccessibility')}
        value={tab}
        onChange={setTab}
        segments={[
          { key: 'active', label: translate('worker.tasks.activeTab', { count: tasks.length }) },
          { key: 'history', label: translate('worker.tasks.historyTab', { count: history.length }) },
        ]}
      />

      {tab === 'active' ? (
        <>
          <FilterChips options={priorityFilters} selected={priorityFilter} onSelect={setPriority} hasPriorityDots />
          {sections.length === 0 ? (
            <EmptyState
              icon="clipboard"
              title={
                priorityFilter === 'all'
                  ? translate('worker.tasks.emptyTitle')
                  : translate('worker.tasks.emptyPriorityTitle', {
                      priority: getIssuePriorityLabel(priorityFilter, language).toLowerCase(),
                    })
              }
              message={
                priorityFilter === 'all'
                  ? translate('worker.shared.goOnlineHint')
                  : translate('worker.tasks.emptyPriorityMessage')
              }
            />
          ) : (
            <SectionList
              sections={sections}
              keyExtractor={(item, idx) => item.id ?? String(idx)}
              renderSectionHeader={({ section }) => (
                <SectionHeader title={section.title} count={section.data.length} tone={section.tone} />
              )}
              renderItem={({ item }) => (
                <WorkerTaskCard task={item} onPress={() => router.push(`/task/${item.id}`)}>
                  {item.status === 'assigned' && (
                    <View style={styles.quickActions}>
                      <Button
                        size="sm"
                        icon="check"
                        style={styles.flex}
                        isLoading={actionLoading === item.id}
                        loadingText={translate('worker.tasks.accepting')}
                        onPress={() => handleAccept(item.id)}
                        accessibilityLabel={translate('worker.tasks.acceptAccessibility')}
                      >
                        {translate('worker.shared.accept')}
                      </Button>
                      <Button
                        size="sm"
                        variant="danger-soft"
                        icon="close"
                        style={styles.flex}
                        disabled={actionLoading === item.id}
                        onPress={() => handleReject(item.id)}
                        accessibilityLabel={translate('worker.shared.rejectTask')}
                      >
                        {translate('worker.shared.reject')}
                      </Button>
                    </View>
                  )}
                </WorkerTaskCard>
              )}
              refreshControl={refreshControl}
              contentContainerStyle={styles.list}
              stickySectionHeadersEnabled={false}
              ItemSeparatorComponent={Separator}
            />
          )}
        </>
      ) : (
        <>
          <FilterChips options={historyStatusFilters} selected={historyStatus} onSelect={setHistStatus} />
          <SortChips sort={sort} onSort={setSort} />
          <FlatList
            data={filteredHistory}
            keyExtractor={(item, idx) => item.id ?? String(idx)}
            renderItem={({ item }) => (
              <WorkerTaskCard task={item} onPress={() => router.push(`/task/${item.id}`)} />
            )}
            refreshControl={refreshControl}
            ListEmptyComponent={
              <EmptyState
                icon="check-circle"
                title={translate('worker.tasks.historyEmptyTitle')}
                message={translate('worker.tasks.historyEmptyMessage')}
              />
            }
            contentContainerStyle={styles.list}
            ItemSeparatorComponent={Separator}
          />
        </>
      )}

      {/* Reject reason sheet */}
      <Sheet
        isVisible={!!rejectModal}
        onClose={() => setRejectModal(null)}
        title={translate('worker.shared.rejectTask')}
        subtitle={translate('worker.tasks.rejectSubtitle')}
        footer={
          <Button
            variant="danger"
            isFullWidth
            onPress={submitReject}
            disabled={!rejectReason.trim()}
          >
            {translate('worker.shared.rejectTask')}
          </Button>
        }
      >
        <TextField
          label={translate('worker.shared.rejectReasonLabel')}
          value={rejectReason}
          onChangeText={setRejectReason}
          placeholder={translate('worker.shared.reasonPlaceholder')}
          multiline
          autoFocus
        />
      </Sheet>
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  summary: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 12 },
  // Four tiles share a phone's width, so they keep less padding and the labels keep their words whole.
  summaryTile: { paddingHorizontal: 8 },
  segments: { marginHorizontal: 16, marginBottom: 4 },
  chipsScroll: { flexGrow: 0 },
  chips: { paddingHorizontal: 16, paddingVertical: 10, gap: 8, alignItems: 'center', flexDirection: 'row' },
  sortRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingBottom: 8 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 8 },
  sectionDot: { width: 8, height: 8, borderRadius: 4 },
  sectionCount: { paddingHorizontal: 8, paddingVertical: 2 },
  // Clear of the raised Tasks button, which used to cover the last card's Accept and Reject.
  list: { paddingBottom: 24 + TAB_BAR_CENTRAL_OVERHANG, paddingTop: 4 },
  separator: { height: 10 },
  quickActions: { flexDirection: 'row', gap: 8, marginTop: 8 },
});
