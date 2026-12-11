import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { workersApi } from '../../src/features/workers/workers.api';
import { rewardsApi } from '../../src/features/rewards/rewards.api';
import { useAuthStore } from '../../src/store/authStore';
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
import { useT } from '@/i18n';

// Dictionary keys, read in the current language when drawn.
const PERIODS = [
  { key: 'weekly', labelKey: 'worker.rewards.periodWeekly' },
  { key: 'monthly', labelKey: 'worker.rewards.periodMonthly' },
  { key: 'alltime', labelKey: 'worker.rewards.periodAllTime' },
];

const LEADERBOARD_TITLE_KEYS = {
  weekly: 'worker.rewards.leaderboardWeekly',
  monthly: 'worker.rewards.leaderboardMonthly',
  alltime: 'worker.rewards.leaderboardAllTime',
};

const PILL_ALPHA = 0.35;

// The period tabs, as the number of days of points counted; all time when undefined.
const PERIOD_DAYS = { weekly: 7, monthly: 30, alltime: undefined };

export default function RewardsPage() {
  const router = useRouter();
  const t = useT();
  const theme = useTheme();
  const { user } = useAuthStore();
  // The badges come from /rewards/me, like the Stats screen; the profile has never carried them.
  const [rewards, setRewards] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [hasLoadFailed, setHasLoadFailed] = useState(false);
  const [timePeriod, setTimePeriod] = useState('weekly'); // 'weekly', 'monthly', 'alltime'

  useEffect(() => {
    loadData();
  }, [timePeriod]);

  const loadData = async () => {
    setLoading(true);
    setHasLoadFailed(false);
    try {
      const [rewardsRes, leaderRes, statsRes] = await Promise.all([
        rewardsApi.getMine(),
        rewardsApi.listLeaderboard('worker', { page: 1, size: 50, days: PERIOD_DAYS[timePeriod] }),
        workersApi.getStats(),
      ]);

      setRewards(rewardsRes);
      // `is_me` was added by the legacy path; the v1 rows carry `user_id`.
      setLeaderboard(leaderRes.items.map((entry) => ({ ...entry, is_me: entry.user_id === user?.id })));
      setStats(statsRes);
    } catch (err) {
      logger.error('WorkerRewards', 'Failed to load rewards', err);
      // A fixed, translated line: the raw error text was English and meant nothing to a worker.
      setHasLoadFailed(true);
    } finally {
      setLoading(false);
    }
  };

  const { colors } = theme;
  // Work figures, not points: tasks done today, tasks still open, and the citizens' average rating
  // (hidden by StatCard until someone has rated a fix).
  const workStats = [
    { key: 'done', label: t('worker.rewards.doneToday'), value: stats?.tasks_completed_today ?? 0, tone: 'success', icon: 'check-circle' },
    { key: 'open', label: t('worker.rewards.openTasks'), value: stats?.tasks_pending ?? 0, tone: 'ink', icon: 'clock' },
    {
      key: 'rating',
      label: t('worker.rewards.citizenRating'),
      value: stats?.avg_rating ? t('worker.rewards.ratingOutOfFive', { rating: stats.avg_rating.toFixed(1) }) : null,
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
      <ScreenHeader title={t('nav.screens.rewards')} subtitle={t('worker.rewards.subtitle')} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <SegmentedControl
          segments={PERIODS.map(({ key, labelKey }) => ({ key, label: t(labelKey) }))}
          value={timePeriod}
          onChange={setTimePeriod}
          accessibilityLabel={t('worker.rewards.periodAccessibility')}
        />

        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[theme.type.body, { color: colors['ink-muted'] }]}>{t('worker.rewards.loading')}</Text>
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
                accessibilityLabel={t('worker.rewards.pointsAccessibility', { points: userPoints, rank: userRank })}
              >
                <View style={styles.flex}>
                  <Text style={[theme.type.label, { color: colors['on-saffron'] }]}>{t('worker.rewards.yourPoints')}</Text>
                  <Text style={[theme.type.display, styles.tabular, { color: colors['on-saffron'] }]}>{userPoints}</Text>
                </View>
                <View
                  style={[
                    styles.rankPill,
                    { backgroundColor: withAlpha(colors.surface, PILL_ALPHA), borderRadius: theme.radius.full },
                  ]}
                >
                  <Text style={[theme.type.label, theme.fonts.bold, { color: colors['on-saffron'] }]}>{t('worker.rewards.rankValue', { rank: userRank })}</Text>
                </View>
              </View>
            </BrandGradient>

            {/* Work figures, kept apart from points */}
            <Text style={[theme.type.heading, theme.fonts.bold, styles.sectionTitle, { color: colors.ink }]}>{t('worker.rewards.yourWork')}</Text>
            <View style={styles.breakdown}>
              {workStats.map((item) => (
                <StatCard key={item.key} value={item.value} label={item.label} tone={item.tone} icon={item.icon} />
              ))}
            </View>

            {/* Badges */}
            {rewards?.badges?.length > 0 && (
              <>
                <Text style={[theme.type.heading, theme.fonts.bold, styles.sectionTitle, { color: colors.ink }]}>
                  {t('worker.shared.earnedBadges')}
                </Text>
                <View style={styles.badges}>
                  {rewards.badges.map((badge) => (
                    <Card key={badge.key} padding={10} style={styles.badge}>
                      <View style={styles.badgeInner} accessible accessibilityLabel={t('worker.shared.badgeAccessibility', { name: badge.name })}>
                        <IconTile icon="award" tone="saffron" size={44} />
                        <Text
                          style={[theme.type.caption, theme.fonts.semibold, styles.badgeLabel, { color: colors.ink }]}
                          numberOfLines={2}
                        >
                          {badge.name}
                        </Text>
                      </View>
                    </Card>
                  ))}
                </View>
              </>
            )}

            {/* Leaderboard */}
            <Card padding={0} style={styles.leaderboard}>
              <Text style={[theme.type.heading, theme.fonts.bold, styles.cardTitle, { color: colors.ink }]}>
                {t(LEADERBOARD_TITLE_KEYS[timePeriod])}
              </Text>
              {leaderboard.length === 0 ? (
                <EmptyState icon="trophy" title={t('worker.shared.noPointsTitle')} message={t('worker.shared.noPointsMessage')} isCompact />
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

            {/* A ternary, not `&&`: a falsy value rendered as a bare text node in a View. */}
            {hasLoadFailed ? (
              <View
                style={[styles.errorBox, { backgroundColor: colors['danger-soft'], borderRadius: theme.radius.md }]}
                accessibilityRole="alert"
              >
                <Text style={[theme.type.body, { color: colors['danger-strong'] }]}>{t('worker.rewards.loadFailed')}</Text>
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
