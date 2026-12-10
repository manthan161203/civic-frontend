import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { workersApi } from '../../src/features/workers/workers.api';
import { rewardsApi } from '../../src/features/rewards/rewards.api';
import { profileApi } from '../../src/features/profile/profile.api';
import WorkerLeaderboardRow from '../../src/features/workers/components/WorkerLeaderboardRow';
import ScreenHeader from '../../src/components/ui/ScreenHeader';
import BrandGradient from '../../src/components/ui/BrandGradient';
import SegmentedControl from '../../src/components/ui/SegmentedControl';
import StatCard from '../../src/components/ui/StatCard';
import Card from '../../src/components/ui/Card';
import IconTile from '../../src/components/ui/IconTile';
import EmptyState from '../../src/components/ui/EmptyState';
import { logger } from '../../src/utils/logger';
import { useTheme, withAlpha } from '../../src/theme';

/** An icon for each badge the backend awards workers; anything new gets the medal. */
const BADGE_ICONS = {
  super_active: 'star',
  issue_solver: 'trophy',
  team_player: 'users',
  prompt_responder: 'zap',
  perfect_attendance: 'calendar',
};

const PERIODS = [
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
  { key: 'alltime', label: 'All time' },
];

const LEADERBOARD_TITLES = {
  weekly: 'Weekly leaderboard',
  monthly: 'Monthly leaderboard',
  alltime: 'All-time leaderboard',
};

const PILL_ALPHA = 0.35;

// The period tabs, as the number of days of points counted; all time when undefined.
const PERIOD_DAYS = { weekly: 7, monthly: 30, alltime: undefined };

export default function RewardsPage() {
  const router = useRouter();
  const theme = useTheme();
  const [profile, setProfile] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [timePeriod, setTimePeriod] = useState('weekly'); // 'weekly', 'monthly', 'alltime'

  useEffect(() => {
    loadData();
  }, [timePeriod]);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [meRes, leaderRes, statsRes] = await Promise.all([
        profileApi.getMyProfile(),
        rewardsApi.listLeaderboard('worker', { page: 1, size: 50, days: PERIOD_DAYS[timePeriod] }),
        workersApi.getStats(),
      ]);

      setProfile(meRes || {});
      // `is_me` was added by the legacy path; the v1 rows carry `user_id`.
      setLeaderboard(leaderRes.items.map((entry) => ({ ...entry, is_me: entry.user_id === meRes?.id })));
      setStats(statsRes);
    } catch (err) {
      logger.error('WorkerRewards', 'Failed to load rewards', err);
      setError('Failed to load rewards data: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const { colors } = theme;
  // Work figures, not points: tasks done today, tasks still open, and the citizens' average rating
  // (hidden by StatCard until someone has rated a fix).
  const workStats = [
    { label: 'Done today', value: stats?.tasks_completed_today ?? 0, tone: 'success', icon: 'check-circle' },
    { label: 'Open tasks', value: stats?.tasks_pending ?? 0, tone: 'ink', icon: 'clock' },
    {
      label: 'Citizen rating',
      value: stats?.avg_rating ? `${stats.avg_rating.toFixed(1)} / 5` : null,
      tone: 'ink',
      icon: 'star',
    },
  ];

  // Find current user in leaderboard
  const userLeaderboardEntry = leaderboard.find((u) => u.is_me) || {};
  const userPoints = userLeaderboardEntry.total_points || 0;
  const userRank = userLeaderboardEntry.rank || '--';

  return (
    <View style={styles.container}>
      <ScreenHeader title="Rewards" subtitle="Your points and where you stand" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <SegmentedControl
          segments={PERIODS}
          value={timePeriod}
          onChange={setTimePeriod}
          accessibilityLabel="Points period"
        />

        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[theme.type.body, { color: colors['ink-muted'] }]}>Loading rewards...</Text>
          </View>
        ) : (
          <>
            {/* Points card */}
            <BrandGradient
              tone="saffron"
              style={[styles.pointsCard, { borderRadius: theme.radius.xl }]}
            >
              <View
                style={styles.pointsRow}
                accessible
                accessibilityLabel={`Your points: ${userPoints}. Rank ${userRank}.`}
              >
                <View style={styles.flex}>
                  <Text style={[theme.type.label, { color: colors['on-saffron'] }]}>Your points</Text>
                  <Text style={[theme.type.display, styles.tabular, { color: colors['on-saffron'] }]}>{userPoints}</Text>
                </View>
                <View
                  style={[
                    styles.rankPill,
                    { backgroundColor: withAlpha(colors.surface, PILL_ALPHA), borderRadius: theme.radius.full },
                  ]}
                >
                  <Text style={[theme.type.label, theme.fonts.bold, { color: colors['on-saffron'] }]}>{`Rank #${userRank}`}</Text>
                </View>
              </View>
            </BrandGradient>

            {/* Work figures, kept apart from points */}
            <Text style={[theme.type.heading, theme.fonts.bold, styles.sectionTitle, { color: colors.ink }]}>Your work</Text>
            <View style={styles.breakdown}>
              {workStats.map((item) => (
                <StatCard key={item.label} value={item.value} label={item.label} tone={item.tone} icon={item.icon} />
              ))}
            </View>

            {/* Badges */}
            {profile?.badges && profile.badges.length > 0 && (
              <>
                <Text style={[theme.type.heading, theme.fonts.bold, styles.sectionTitle, { color: colors.ink }]}>
                  Earned badges
                </Text>
                <View style={styles.badges}>
                  {profile.badges.map((badge, idx) => {
                    const name = badge.replace(/_/g, ' ');
                    return (
                      <Card key={idx} padding={10} style={styles.badge}>
                        <View style={styles.badgeInner} accessible accessibilityLabel={`Badge: ${name}`}>
                          <IconTile icon={BADGE_ICONS[badge] || 'medal'} tone="saffron" size={44} />
                          <Text
                            style={[theme.type.caption, theme.fonts.semibold, styles.badgeLabel, { color: colors.ink }]}
                            numberOfLines={2}
                          >
                            {name}
                          </Text>
                        </View>
                      </Card>
                    );
                  })}
                </View>
              </>
            )}

            {/* Leaderboard */}
            <Card padding={0} style={styles.leaderboard}>
              <Text style={[theme.type.heading, theme.fonts.bold, styles.cardTitle, { color: colors.ink }]}>
                {LEADERBOARD_TITLES[timePeriod]}
              </Text>
              {leaderboard.length === 0 ? (
                <EmptyState icon="trophy" title="No points yet" message="Resolve a task to start." isCompact />
              ) : (
                leaderboard.slice(0, 10).map((entry, idx) => (
                  <WorkerLeaderboardRow
                    key={entry.user_id || `${idx}`}
                    entry={entry}
                    rank={idx + 1}
                    isMe={entry.is_me}
                    hasDivider={idx > 0}
                  />
                ))
              )}
            </Card>

            {/* A ternary, not `error && …`: an empty error string rendered as a bare text node in a View. */}
            {error ? (
              <View
                style={[styles.errorBox, { backgroundColor: colors['danger-soft'], borderRadius: theme.radius.md }]}
                accessibilityRole="alert"
              >
                <Text style={[theme.type.body, { color: colors['danger-strong'] }]}>{error}</Text>
              </View>
            ) : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 32, gap: 12 },
  loading: { alignItems: 'center', gap: 12, paddingVertical: 48 },
  pointsCard: { padding: 20, overflow: 'hidden' },
  pointsRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  tabular: { fontVariant: ['tabular-nums'] },
  rankPill: { paddingHorizontal: 12, paddingVertical: 6 },
  sectionTitle: { marginTop: 8 },
  breakdown: { flexDirection: 'row', gap: 10 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  badge: { width: 104 },
  badgeInner: { alignItems: 'center', gap: 6 },
  badgeLabel: { textAlign: 'center', textTransform: 'capitalize' },
  leaderboard: { marginTop: 8 },
  cardTitle: { paddingHorizontal: 14, paddingTop: 14, paddingBottom: 6 },
  errorBox: { padding: 12 },
});
