import { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Switch, RefreshControl,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getImageUrl, getIssueTypeLabel, getRoleLabel } from '@civic/domain';
import { workersApi } from '../../src/features/workers/workers.api';
import WorkerLocationNotice from '../../src/features/workers/components/WorkerLocationNotice';
import {
  formatTaskAge,
  hasTaskCoordinates,
  openTaskDirections,
} from '../../src/features/workers/workerTask.utils';
import { useAuthStore } from '../../src/store/authStore';
import { useNotificationStore } from '../../src/store/notificationStore';
import ErrorState from '../../src/components/ErrorState';
import { ListSkeleton } from '../../src/components/Skeleton';
import Avatar from '../../src/components/ui/Avatar';
import Button from '../../src/components/ui/Button';
import Card from '../../src/components/ui/Card';
import EmptyState from '../../src/components/ui/EmptyState';
import IconButton from '../../src/components/ui/IconButton';
import ListRow from '../../src/components/ui/ListRow';
import Pill, { PriorityPill, StatusPill, getPriorityTone } from '../../src/components/ui/Pill';
import ProgressRing from '../../src/components/ui/ProgressRing';
import StatCard from '../../src/components/ui/StatCard';
import AppImage from '../../src/components/AppImage';
import { BASE_URL } from '../../src/api/client';
import { logger } from '../../src/utils/logger';
import { useTheme } from '../../src/theme';
import { notify, notifyError } from '../../src/lib/notify';
import { useLanguage, useT } from '@/i18n';

const UP_NEXT_COUNT = 3;


export default function WorkerDashboard() {
  const language = useLanguage();
  const t = useT();
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { user, updateUser } = useAuthStore();
  const { unreadCount } = useNotificationStore();
  const [stats, setStats] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [isOnline, setIsOnline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [toggling, setToggling] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const [statsRes, tasksRes] = await Promise.all([
        workersApi.getStats(),
        workersApi.listTasks(),
      ]);
      setStats(statsRes);
      setTasks(tasksRes);
      setIsOnline(user?.is_online ?? false);
    } catch (err) {
      setLoadError(err);
      // Was `console.warn` only, so a failed load rendered as an empty
      // list — indistinguishable from having nothing to show, and with
      // no way to try again.
      logger.error('Failed to load worker dashboard', err);
    }
  }, [user?.is_online]);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  // The position is sent by the worker layout while on duty (src/features/workers/workerLocation.ts).

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const toggleOnline = async (val) => {
    setToggling(true);
    try {
      await workersApi.setOnline(val);
      setIsOnline(val);
      updateUser({ is_online: val });
      notify.success(t(val ? 'worker.today.wentOnline' : 'worker.today.wentOffline'));
    } catch (err) {
      /*
       * This one mattered more than most. The switch is how a worker says "I am
       * available"; when the call failed the app kept the old value and said
       * nothing, so someone who thought they had clocked on was invisible to
       * dispatch for the rest of their shift.
       */
      logger.error('Failed to set worker status', err);
      notifyError(err, t(val ? 'worker.today.goOnlineFailed' : 'worker.today.goOfflineFailed'));
    }
    setToggling(false);
  };

  const { colors } = theme;
  // The profile carries the ward's name; the taluka and district come only as ids.
  const area = user?.ward ?? null;

  const header = (
    <View
      style={[
        styles.header,
        { paddingTop: insets.top + 12, backgroundColor: colors.surface, borderBottomColor: colors.divider },
      ]}
    >
      <View style={styles.headerRow}>
        <Avatar name={user?.name} size={46} />
        <View style={styles.headerText}>
          <View style={styles.nameRow}>
            <Text
              style={[theme.type.heading, theme.fonts.extrabold, styles.name, { color: colors.ink }]}
              numberOfLines={2}
              accessibilityRole="header"
            >
              {user?.name || t('worker.today.nameFallback')}
            </Text>
            <Pill label={getRoleLabel('worker', language)} tone="success" />
          </View>
          {area ? (
            <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]} numberOfLines={1}>
              {area}
            </Text>
          ) : null}
        </View>
        <IconButton
          icon="bell"
          accessibilityLabel={t('worker.today.notificationsAccessibility')}
          badgeCount={unreadCount}
          variant="soft"
          onPress={() => router.push('/(worker)/notifications')}
        />
      </View>

      {/* Duty status: the switch is how a worker says "I am available". */}
      <View
        style={[
          styles.dutyRow,
          {
            backgroundColor: isOnline ? colors['success-soft'] : colors['neutral-soft'],
            borderRadius: theme.radius.full,
          },
        ]}
      >
        <View style={[styles.dutyDot, { backgroundColor: isOnline ? colors.success : colors['ink-subtle'] }]} />
        <Text
          style={[theme.type.label, theme.fonts.bold, styles.flex, { color: isOnline ? colors['success-strong'] : colors['ink-muted'] }]}
        >
          {t(isOnline ? 'worker.today.onDuty' : 'worker.today.offDuty')}
        </Text>
        <Switch
          value={isOnline}
          onValueChange={toggleOnline}
          disabled={toggling}
          accessibilityLabel={t('worker.today.dutySwitchAccessibility')}
          trackColor={{ false: colors['border-strong'], true: colors.success }}
          thumbColor={colors.surface}
          ios_backgroundColor={colors['border-strong']}
        />
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.container}>
        {header}
        <ListSkeleton />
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

  const doneToday = stats?.tasks_completed_today ?? 0;
  const pending = stats?.tasks_pending ?? 0;
  const dayTotal = doneToday + pending;
  const nextTask = tasks[0] ?? null;
  const upNext = tasks.slice(1, 1 + UP_NEXT_COUNT);
  const nextPhoto = nextTask ? getImageUrl(nextTask.before_photos?.[0], BASE_URL) : null;

  return (
    <View style={styles.container}>
      {header}
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        <WorkerLocationNotice />
        {stats ? (
          <Card style={styles.progressCard}>
            <View
              style={styles.progressRow}
              accessible
              accessibilityLabel={t('worker.today.progressAccessibility', { done: doneToday, left: pending })}
            >
              <ProgressRing
                progress={dayTotal > 0 ? doneToday / dayTotal : 0}
                size={60}
                strokeWidth={7}
                color={colors.primary}
              >
                <Text style={[theme.type.label, theme.fonts.extrabold, { color: colors.ink }]}>
                  {`${doneToday}/${dayTotal}`}
                </Text>
              </ProgressRing>
              <View style={styles.flex}>
                <Text style={[theme.type.body, theme.fonts.bold, { color: colors.ink }]}>{t('worker.today.progressTitle')}</Text>
                <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>
                  {pending > 0 ? t('worker.today.leftToDo', { count: pending }) : t('worker.today.nothingLeft')}
                </Text>
              </View>
            </View>
            <View style={styles.stats}>
              <StatCard value={stats.tasks_assigned_today} label={t('worker.today.assignedToday')} tone="primary" />
              <StatCard value={stats.tasks_completed_today} label={t('worker.today.resolvedToday')} tone="success" />
              <StatCard
                value={stats.avg_rating ? stats.avg_rating.toFixed(1) : null}
                label={t('worker.today.averageRating')}
                tone="saffron"
              />
            </View>
          </Card>
        ) : null}

        <View style={styles.sectionHeader}>
          <Text style={[theme.type.caption, theme.fonts.bold, styles.eyebrow, { color: colors['ink-subtle'] }]}>
            {t('worker.today.nextTaskHeading')}
          </Text>
          <Button variant="ghost" size="sm" onPress={() => router.push('/(worker)/tasks')} accessibilityLabel={t('worker.today.seeAllTasksAccessibility')}>
            {t('worker.shared.seeAll')}
          </Button>
        </View>

        {nextTask ? (
          <Card padding={0} elevation="raised">
            {nextPhoto ? (
              <AppImage source={{ uri: nextPhoto }} style={styles.nextPhoto} accessibilityIgnoresInvertColors />
            ) : null}
            <View style={styles.nextBody}>
              <View style={styles.pills}>
                {nextTask.priority ? <PriorityPill priority={nextTask.priority} /> : null}
                {nextTask.is_blocked ? <Pill label={t('worker.shared.blocked')} tone="danger" /> : <StatusPill status={nextTask.status} />}
              </View>
              <Text style={[theme.type.heading, theme.fonts.bold, { color: colors.ink }]} numberOfLines={2}>
                {nextTask.description || getIssueTypeLabel(nextTask.issue_type, language)}
              </Text>
              <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]} numberOfLines={2}>
                {[nextTask.address || t('worker.shared.locationUnknown'), formatTaskAge(nextTask.created_at)].filter(Boolean).join(' · ')}
              </Text>
              <View style={styles.nextActions}>
                {hasTaskCoordinates(nextTask) ? (
                  <Button
                    variant="secondary"
                    icon="navigation"
                    style={styles.flex}
                    onPress={() => openTaskDirections(nextTask)}
                    accessibilityLabel={t('worker.today.navigateAccessibility')}
                  >
                    {t('worker.shared.navigate')}
                  </Button>
                ) : null}
                <Button style={styles.grow} onPress={() => router.push(`/task/${nextTask.id}`)} trailingIcon="arrow-right">
                  {t('worker.today.openTask')}
                </Button>
              </View>
            </View>
          </Card>
        ) : (
          <Card>
            <EmptyState
              icon="check-circle"
              title={t('worker.today.emptyTitle')}
              message={t(isOnline ? 'worker.today.emptyOnDuty' : 'worker.today.emptyOffDuty')}
              isCompact
            />
          </Card>
        )}

        {upNext.length > 0 ? (
          <>
            <Text
              style={[theme.type.caption, theme.fonts.bold, styles.eyebrow, styles.upNextTitle, { color: colors['ink-subtle'] }]}
            >
              {t('worker.today.upNextHeading')}
            </Text>
            <Card padding={0}>
              {upNext.map((task, index) => (
                <ListRow
                  key={task.id ?? String(index)}
                  hasDivider={index > 0}
                  leading={
                    <View style={[styles.dot, { backgroundColor: colors[getPriorityTone(task.priority)] }]} />
                  }
                  title={task.description || getIssueTypeLabel(task.issue_type, language)}
                  subtitle={[getIssueTypeLabel(task.issue_type, language), task.address || t('worker.shared.locationUnknown')].join(' · ')}
                  onPress={() => router.push(`/task/${task.id}`)}
                />
              ))}
            </Card>
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  grow: { flex: 1.3 },
  header: { paddingHorizontal: 20, paddingBottom: 16, gap: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerText: { flex: 1, gap: 2, minWidth: 0 },
  // A long name wraps to a second line rather than being cut ("ZZ Test Work...").
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { flexShrink: 1, letterSpacing: -0.3 },
  dutyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingLeft: 16, paddingRight: 8 },
  dutyDot: { width: 10, height: 10, borderRadius: 5 },
  content: { padding: 16, paddingBottom: 24 },
  progressCard: { gap: 14 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  stats: { flexDirection: 'row', gap: 8 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 20, marginBottom: 6 },
  eyebrow: { letterSpacing: 0.5 },
  upNextTitle: { marginTop: 20, marginBottom: 8 },
  nextPhoto: { width: '100%', height: 120 },
  nextBody: { padding: 14, gap: 6 },
  pills: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  nextActions: { flexDirection: 'row', gap: 8, marginTop: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
});
