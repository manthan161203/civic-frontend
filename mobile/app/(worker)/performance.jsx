import { useState, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { rewardsApi } from '../../src/features/rewards/rewards.api';
import WorkerLeaderboardRow from '../../src/features/workers/components/WorkerLeaderboardRow';
import PointsActivityRow from '../../src/features/workers/components/PointsActivityRow';
import { useAuthStore } from '../../src/store/authStore';
import { StatsSkeleton } from '../../src/components/Skeleton';
import ErrorState from '../../src/components/ErrorState';
import ScreenHeader from '../../src/components/ui/ScreenHeader';
import Card from '../../src/components/ui/Card';
import Pill from '../../src/components/ui/Pill';
import ProgressRing from '../../src/components/ui/ProgressRing';
import StatCard from '../../src/components/ui/StatCard';
import ListRow from '../../src/components/ui/ListRow';
import Button from '../../src/components/ui/Button';
import IconTile from '../../src/components/ui/IconTile';
import EmptyState from '../../src/components/ui/EmptyState';
import { logger } from '../../src/utils/logger';
import { useTheme } from '../../src/theme';
import { useT } from '@/i18n';

// ── Level system ──────────────────────────────────────────────────────────────
const LEVEL_THRESHOLDS = [0, 100, 250, 500, 1000];
const LEVEL_TONES = {
  Newcomer: 'neutral',
  Rookie: 'primary',
  Skilled: 'success',
  Advanced: 'accent',
  Expert: 'saffron',
};

// The backend's level names (rewards_service._LEVELS), shown in the reader's language; a name
// this version does not know is shown as the server sent it.
const LEVEL_NAME_KEYS = {
  Newcomer: 'worker.levels.newcomer',
  Active: 'worker.levels.active',
  Contributor: 'worker.levels.contributor',
  Champion: 'worker.levels.champion',
  Hero: 'worker.levels.hero',
  Legend: 'worker.levels.legend',
};

function getLevelStart(level) {
  return LEVEL_THRESHOLDS[level - 1] ?? 0;
}

function getLevelProgress(total_points, level, next_level_points) {
  if (!next_level_points) return 1; // max level
  const start = getLevelStart(level);
  const range = next_level_points - start;
  if (range <= 0) return 1;
  return Math.min((total_points - start) / range, 1);
}

export default function PerformanceScreen() {
  const router = useRouter();
  const t = useT();
  const theme = useTheme();
  const { user } = useAuthStore();
  const [rewards, setRewards] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const [rRes, lRes] = await Promise.all([
        rewardsApi.getMine(),
        rewardsApi.listLeaderboard('worker', { page: 1, size: 20 }),
      ]);
      setRewards(rRes);
      setLeaderboard(lRes.items);
    } catch (err) {
      setLoadError(err);
      // Was `console.warn` only, so a failed load rendered as an empty
      // list — indistinguishable from having nothing to show, and with
      // no way to try again.
      logger.error('Failed to load performance data', err);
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

  const header = <ScreenHeader title={t('nav.workerTabs.stats')} subtitle={t('worker.stats.subtitle')} />;

  // A skeleton, not a full-screen spinner: replacing the whole screen
  // wipes the header and any list already rendered, so a refresh looked
  // like a navigation event.
  if (loading) {
    return (
      <View style={styles.container}>
        {header}
        <StatsSkeleton />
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

  const { colors } = theme;
  const levelName = rewards?.level_name ?? 'Newcomer';
  const tone = LEVEL_TONES[levelName] ?? 'neutral';
  const levelLabel = LEVEL_NAME_KEYS[levelName] ? t(LEVEL_NAME_KEYS[levelName]) : levelName;
  const ringColor = tone === 'saffron' ? colors.saffron : tone === 'neutral' ? colors['ink-subtle'] : colors[tone];
  const progress = rewards
    ? getLevelProgress(rewards.total_points, rewards.level, rewards.next_level_points)
    : 0;

  // Find my position in leaderboard
  const myIndex = leaderboard.findIndex((w) => w.user_id === user?.id);
  // Show top 3 + me if I'm not in top 3
  const displayRows = myIndex > 2
    ? [...leaderboard.slice(0, 3), leaderboard[myIndex]]
    : leaderboard.slice(0, 5);

  return (
    <View style={styles.container}>
      {header}
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        contentContainerStyle={styles.content}
      >
        {/* ── Level ─────────────────────────────────────── */}
        <Card>
          <View style={styles.hero}>
            <ProgressRing progress={progress} size={104} strokeWidth={10} color={ringColor}>
              <Text style={[theme.type.label, theme.fonts.extrabold, { color: colors.ink }]}>
                {t('worker.stats.levelShort', { level: rewards?.level ?? 1 })}
              </Text>
              <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>{levelLabel}</Text>
            </ProgressRing>
            <View style={styles.heroRight}>
              <Pill label={levelLabel} tone={tone} />
              <Text style={[theme.type.display, styles.tabular, { color: colors.ink }]}>{rewards?.total_points ?? 0}</Text>
              <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>{t('worker.stats.totalPoints')}</Text>
              {rewards?.next_level_points ? (
                <View
                  style={[styles.xpBar, { backgroundColor: colors['neutral-soft'], borderRadius: theme.radius.full }]}
                  accessible
                  accessibilityLabel={t('worker.stats.levelProgressAccessibility', { percent: Math.round(progress * 100) })}
                >
                  <View
                    style={[
                      styles.xpFill,
                      { width: `${Math.round(progress * 100)}%`, backgroundColor: ringColor, borderRadius: theme.radius.full },
                    ]}
                  />
                </View>
              ) : null}
              <Text style={[theme.type.caption, { color: colors['ink-muted'] }]}>
                {rewards?.next_level_points
                  ? t('worker.stats.pointsToNextLevel', { points: rewards.next_level_points - rewards.total_points })
                  : t('worker.stats.maxLevel')}
              </Text>
            </View>
          </View>
        </Card>

        {/* ── Stats row ──────────────────────────────────── */}
        <View style={styles.statsRow}>
          <StatCard value={rewards?.rank ? `#${rewards.rank}` : null} label={t('worker.stats.rank')} tone="saffron" icon="trophy" />
          <StatCard value={rewards?.badges?.length ?? 0} label={t('worker.shared.badges')} tone="primary" icon="award" />
          <StatCard value={rewards?.total_points ?? 0} label={t('worker.shared.points')} tone="success" icon="star" />
        </View>

        {/* ── Rewards and shifts ─────────────────────────── */}
        <Card padding={0} style={styles.section}>
          <ListRow
            icon="gift"
            iconTone="saffron"
            title={t('nav.screens.rewards')}
            subtitle={t('worker.stats.rewardsSubtitle')}
            onPress={() => router.push('/(worker)/rewards')}
          />
          <ListRow
            hasDivider
            icon="calendar"
            iconTone="primary"
            title={t('worker.stats.shiftsTitle')}
            subtitle={t('worker.stats.shiftsSubtitle')}
            onPress={() => router.push('/(worker)/shifts')}
          />
        </Card>

        {/* ── Badges ─────────────────────────────────────── */}
        {rewards?.badges?.length > 0 && (
          <View style={styles.section}>
            <Text style={[theme.type.heading, theme.fonts.bold, styles.sectionTitle, { color: colors.ink }]}>
              {t('worker.shared.earnedBadges')}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.badges}>
              {rewards.badges.map((badge) => (
                <Card key={badge.key} padding={10} style={styles.badge}>
                  <View style={styles.badgeInner} accessible accessibilityLabel={t('worker.shared.badgeAccessibility', { name: badge.name })}>
                    <IconTile icon="award" tone="saffron" size={44} />
                    <Text style={[theme.type.caption, theme.fonts.semibold, styles.centred, { color: colors.ink }]} numberOfLines={2}>
                      {badge.name}
                    </Text>
                  </View>
                </Card>
              ))}
            </ScrollView>
          </View>
        )}

        {/* ── Leaderboard ─────────────────────────────────── */}
        <Card padding={0} style={styles.section}>
          <View style={styles.cardHeader}>
            <Text style={[theme.type.heading, theme.fonts.bold, styles.flex, { color: colors.ink }]}>{t('worker.stats.leaderboardTitle')}</Text>
            <Button variant="ghost" size="sm" onPress={() => router.push('/(worker)/leaderboard')} accessibilityLabel={t('worker.stats.seeLeaderboardAccessibility')}>
              {t('worker.shared.seeAll')}
            </Button>
          </View>
          {displayRows.length === 0 ? (
            <EmptyState icon="trophy" title={t('worker.shared.noPointsTitle')} message={t('worker.shared.noPointsMessage')} isCompact />
          ) : (
            displayRows.map((item, index) => (
              <WorkerLeaderboardRow
                key={String(item.user_id)}
                entry={item}
                rank={leaderboard.findIndex((w) => w.user_id === item.user_id) + 1}
                isMe={item.user_id === user?.id}
                hasDivider={index > 0}
              />
            ))
          )}
        </Card>

        {/* ── Recent Activity ─────────────────────────────── */}
        {rewards?.recent_transactions?.length > 0 && (
          <Card padding={0} style={styles.section}>
            <Text style={[theme.type.heading, theme.fonts.bold, styles.cardHeaderText, { color: colors.ink }]}>
              {t('worker.stats.recentActivity')}
            </Text>
            {rewards.recent_transactions.slice(0, 8).map((tx, index) => (
              <PointsActivityRow key={tx.id} transaction={tx} hasDivider={index > 0} />
            ))}
          </Card>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 32 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  heroRight: { flex: 1, gap: 4 },
  tabular: { fontVariant: ['tabular-nums'] },
  xpBar: { height: 8, overflow: 'hidden', marginTop: 6 },
  xpFill: { height: 8 },
  statsRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  section: { marginTop: 16 },
  sectionTitle: { marginBottom: 10 },
  badges: { gap: 10, paddingRight: 4 },
  badge: { width: 96 },
  badgeInner: { alignItems: 'center', gap: 6 },
  centred: { textAlign: 'center' },
  cardHeader: { flexDirection: 'row', alignItems: 'center', paddingLeft: 14, paddingRight: 6, paddingTop: 8, paddingBottom: 4 },
  cardHeaderText: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 4 },
});
