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

// ── Level system ──────────────────────────────────────────────────────────────
const LEVEL_THRESHOLDS = [0, 100, 250, 500, 1000];
const LEVEL_TONES = {
  Newcomer: 'neutral',
  Rookie: 'primary',
  Skilled: 'success',
  Advanced: 'accent',
  Expert: 'saffron',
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

  const header = <ScreenHeader title="Stats" subtitle="Your points, level and standing" />;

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
                {`Lv.${rewards?.level ?? 1}`}
              </Text>
              <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>{levelName}</Text>
            </ProgressRing>
            <View style={styles.heroRight}>
              <Pill label={levelName} tone={tone} />
              <Text style={[theme.type.display, styles.tabular, { color: colors.ink }]}>{rewards?.total_points ?? 0}</Text>
              <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>total points</Text>
              {rewards?.next_level_points ? (
                <View
                  style={[styles.xpBar, { backgroundColor: colors['neutral-soft'], borderRadius: theme.radius.full }]}
                  accessible
                  accessibilityLabel={`${Math.round(progress * 100)} percent of the way to the next level`}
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
                  ? `${rewards.next_level_points - rewards.total_points} pts to next level`
                  : 'Max level reached'}
              </Text>
            </View>
          </View>
        </Card>

        {/* ── Stats row ──────────────────────────────────── */}
        <View style={styles.statsRow}>
          <StatCard value={rewards?.rank ? `#${rewards.rank}` : null} label="Rank" tone="saffron" icon="trophy" />
          <StatCard value={rewards?.badges?.length ?? 0} label="Badges" tone="primary" icon="award" />
          <StatCard value={rewards?.total_points ?? 0} label="Points" tone="success" icon="star" />
        </View>

        {/* ── Rewards and shifts ─────────────────────────── */}
        <Card padding={0} style={styles.section}>
          <ListRow
            icon="gift"
            iconTone="saffron"
            title="Rewards"
            subtitle="Points by week or month, badges and rankings"
            onPress={() => router.push('/(worker)/rewards')}
          />
          <ListRow
            hasDivider
            icon="calendar"
            iconTone="primary"
            title="My shift schedule"
            subtitle="Manage your weekly availability"
            onPress={() => router.push('/(worker)/shifts')}
          />
        </Card>

        {/* ── Badges ─────────────────────────────────────── */}
        {rewards?.badges?.length > 0 && (
          <View style={styles.section}>
            <Text style={[theme.type.heading, theme.fonts.bold, styles.sectionTitle, { color: colors.ink }]}>
              Earned badges
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.badges}>
              {rewards.badges.map((badge) => (
                <Card key={badge.key} padding={10} style={styles.badge}>
                  <View style={styles.badgeInner} accessible accessibilityLabel={`Badge: ${badge.name}`}>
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
            <Text style={[theme.type.heading, theme.fonts.bold, styles.flex, { color: colors.ink }]}>Worker leaderboard</Text>
            <Button variant="ghost" size="sm" onPress={() => router.push('/(worker)/leaderboard')} accessibilityLabel="See the full leaderboard">
              See all
            </Button>
          </View>
          {displayRows.length === 0 ? (
            <EmptyState icon="trophy" title="No points yet" message="Resolve a task to start." isCompact />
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
              Recent activity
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
