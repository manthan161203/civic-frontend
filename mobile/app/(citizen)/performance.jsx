/**
 * The citizen's Rewards tab: their points and level on the saffron card, their reports and
 * fixes, the badges they have earned, where they stand on the citizen leaderboard, and what
 * earned them points lately. Every figure comes from /rewards/me, the leaderboard or the issue
 * counts; a block without data is left out.
 */

import { useState, useCallback } from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { rewardsApi } from '../../src/features/rewards/rewards.api';
import { issuesApi } from '../../src/features/issues/issues.api';
import { useAuthStore } from '../../src/store/authStore';
import { StatsSkeleton } from '../../src/components/Skeleton';
import ErrorState from '../../src/components/ErrorState';
import Avatar from '../../src/components/ui/Avatar';
import BrandGradient from '../../src/components/ui/BrandGradient';
import Button from '../../src/components/ui/Button';
import Card from '../../src/components/ui/Card';
import IconTile from '../../src/components/ui/IconTile';
import ScreenHeader from '../../src/components/ui/ScreenHeader';
import StatCard from '../../src/components/ui/StatCard';
import { logger } from '../../src/utils/logger';
import { useTheme, withAlpha } from '../../src/theme';

// ── Level system ──────────────────────────────────────────────────────────────
const LEVEL_THRESHOLDS = [0, 100, 250, 500, 1000];

function getLevelStart(level) {
  return LEVEL_THRESHOLDS[level - 1] ?? 0;
}

function getLevelProgress(total_points, level, next_level_points) {
  if (!next_level_points) return 1;
  const start = getLevelStart(level);
  const range = next_level_points - start;
  if (range <= 0) return 1;
  return Math.min((total_points - start) / range, 1);
}

// ── Transaction row ───────────────────────────────────────────────────────────
// One entry per reward event the backend records (POINT_VALUES and RESOLUTION_REVERSED_EVENT
// in civic-backend app/services/rewards_service.py), so no row falls back to a raw key.
const EVENT_META = {
  report_issue:        { icon: 'file-text',    tone: 'primary', label: 'Reported an issue' },
  first_report:        { icon: 'gift',         tone: 'accent',  label: 'First report bonus' },
  issue_resolved:      { icon: 'check-circle', tone: 'success', label: 'Your report was fixed' },
  vote_received:       { icon: 'thumbs-up',    tone: 'saffron', label: 'Upvote on your report' },
  rate_issue:          { icon: 'star',         tone: 'saffron', label: 'Rated a fix' },
  aadhar_verified:     { icon: 'shield-check', tone: 'success', label: 'Aadhaar verified' },
  resolve_issue:       { icon: 'check-circle', tone: 'success', label: 'Fixed an issue' },
  first_resolution:    { icon: 'gift',         tone: 'accent',  label: 'First fix bonus' },
  five_star_rating:    { icon: 'star',         tone: 'saffron', label: 'Five-star rating' },
  fast_resolve:        { icon: 'zap',          tone: 'info',    label: 'Fast fix bonus' },
  weekly_streak:       { icon: 'flame',        tone: 'danger',  label: 'Weekly streak' },
  resolution_reversed: { icon: 'undo',         tone: 'neutral', label: 'Fix reopened, points taken back' },
};

function formatBadgeCount(count) {
  return `${count} ${count === 1 ? 'badge' : 'badges'}`;
}

function formatEarnedAt(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const diff = Math.floor((Date.now() - d.getTime()) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7) return `${diff}d ago`;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function TxRow({ tx, hasDivider }) {
  const theme = useTheme();
  const { colors } = theme;
  const meta = EVENT_META[tx.event_type] || { icon: 'circle', tone: 'neutral', label: tx.event_type?.replace(/_/g, ' ') };
  const isPos = tx.points >= 0;
  // Use mapped label if note looks like a raw system string (contains underscores or starts with "+N for")
  const looksRaw = !tx.note || /^[+\-]?\d+ for /.test(tx.note) || tx.note.includes('_');
  const displayLabel = looksRaw ? meta.label : tx.note;
  return (
    <View
      style={[styles.txRow, hasDivider && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider }]}
      accessible
      accessibilityLabel={`${displayLabel}, ${formatEarnedAt(tx.earned_at)}, ${isPos ? 'plus' : 'minus'} ${Math.abs(tx.points)} points`}
    >
      <IconTile icon={meta.icon} tone={meta.tone} size={38} />
      <View style={styles.flex}>
        <Text style={[theme.type.label, theme.fonts.semibold, { color: colors.ink }]}>{displayLabel}</Text>
        <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>{formatEarnedAt(tx.earned_at)}</Text>
      </View>
      <Text style={[theme.type.label, theme.fonts.extrabold, { color: isPos ? colors.success : colors.danger }]}>
        {isPos ? '+' : ''}{tx.points} pts
      </Text>
    </View>
  );
}

// ── Leaderboard row ───────────────────────────────────────────────────────────
function LbRow({ item, index, isMe, hasDivider }) {
  const theme = useTheme();
  const { colors } = theme;
  const rank = index + 1;
  const rankColor = isMe ? colors.primary : rank === 1 ? colors['saffron-strong'] : colors['ink-muted'];
  return (
    <View
      style={[
        styles.lbRow,
        hasDivider && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
        isMe && { backgroundColor: colors['primary-soft'] },
      ]}
      accessible
      accessibilityLabel={`Rank ${rank}, ${item.name || 'Citizen'}${isMe ? ', you' : ''}, ${item.total_points ?? 0} points`}
    >
      <Text style={[theme.type.label, theme.fonts.extrabold, styles.lbRank, { color: rankColor }]}>{rank}</Text>
      <Avatar name={item.name || 'Citizen'} size={36} tone={isMe ? 'brand' : rank === 1 ? 'saffron' : 'neutral'} />
      <View style={styles.flex}>
        <Text style={[theme.type.label, theme.fonts.semibold, { color: isMe ? colors.primary : colors.ink }]} numberOfLines={1}>
          {isMe ? `You · ${item.name || 'Citizen'}` : item.name || 'Citizen'}
        </Text>
        <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>
          {formatBadgeCount(item.badge_count ?? 0)} · Lv.{item.level ?? 1} {item.level_name || ''}
        </Text>
      </View>
      <Text style={[theme.type.label, theme.fonts.extrabold, { color: isMe ? colors.primary : colors.ink }]}>
        {item.total_points ?? 0}
      </Text>
    </View>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────────
export default function CitizenPerformanceScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { colors } = theme;
  const { user } = useAuthStore();
  const [rewards, setRewards] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [issueStats, setIssueStats] = useState({ total: 0, resolved: 0, open: 0 });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const [rRes, lRes, allRes, resolvedRes, closedRes] = await Promise.all([
        rewardsApi.getMine(),
        rewardsApi.listLeaderboard('citizen', { page: 1, size: 20 }),
        issuesApi.list({ page: 1, size: 1 }),
        issuesApi.list({ page: 1, size: 1, status: 'resolved' }),
        issuesApi.list({ page: 1, size: 1, status: 'closed' }),
      ]);
      setRewards(rRes);
      setLeaderboard(lRes.items);
      const total = allRes.total;
      const resolved = resolvedRes.total;
      const closed = closedRes.total;
      setIssueStats({ total, resolved: resolved + closed, open: total - resolved - closed });
    } catch (err) {
      setLoadError(err);
      // Was `console.warn` only, so a failed load rendered as an empty
      // list — indistinguishable from having nothing to show, and with
      // no way to try again.
      logger.error('Failed to load performance stats', err);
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

  const header = <ScreenHeader title="Rewards" />;

  // A skeleton, not a full-screen spinner: replacing the whole screen
  // wipes the header and any list already rendered, so a refresh looked
  // like a navigation event.
  if (loading || loadError) {
    return (
      <View style={[styles.container, { backgroundColor: colors.canvas }]}>
        {header}
        {loading ? <StatsSkeleton /> : <ErrorState error={loadError} onRetry={load} />}
      </View>
    );
  }

  const progress = rewards
    ? getLevelProgress(rewards.total_points, rewards.level, rewards.next_level_points)
    : 0;
  const pointsToNext = rewards?.next_level_points ? rewards.next_level_points - rewards.total_points : null;
  const badges = rewards?.badges ?? [];

  const myIndex = leaderboard.findIndex((c) => c.user_id === user?.id);
  const displayRows = myIndex > 2
    ? [...leaderboard.slice(0, 3), leaderboard[myIndex]]
    : leaderboard.slice(0, 5);
  const onSaffron = colors['on-saffron'];

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      {header}
      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        contentContainerStyle={styles.content}
      >
        {/* ── Points hero ─────────────────────────────────── */}
        {rewards && (
          <BrandGradient
            tone="saffron"
            style={[styles.hero, theme.elevation[2], { borderRadius: theme.radius.xl + 2 }]}
          >
            <View
              style={styles.heroTop}
              accessible
              accessibilityLabel={`${rewards.total_points ?? 0} civic points, level ${rewards.level ?? 1}${rewards.level_name ? `, ${rewards.level_name}` : ''}`}
            >
              <View style={styles.flex}>
                <Text style={[theme.type.label, { color: onSaffron }]}>Your civic points</Text>
                <Text style={[theme.type.display, theme.fonts.extrabold, styles.heroPoints, { color: onSaffron }]}>
                  {rewards.total_points ?? 0}
                </Text>
              </View>
              {rewards.level_name ? (
                <View
                  style={[
                    styles.levelPill,
                    {
                      backgroundColor: withAlpha(colors.surface, 0.45),
                      borderColor: withAlpha(colors.surface, 0.7),
                      borderRadius: theme.radius.full,
                    },
                  ]}
                >
                  <Text style={[theme.type.caption, theme.fonts.bold, { color: onSaffron }]}>
                    Lv.{rewards.level ?? 1} · {rewards.level_name}
                  </Text>
                </View>
              ) : null}
            </View>
            {pointsToNext !== null ? (
              <>
                <View
                  style={[styles.bar, { backgroundColor: withAlpha(onSaffron, 0.15), borderRadius: theme.radius.full }]}
                  accessibilityRole="progressbar"
                  accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
                >
                  <View
                    style={[
                      styles.barFill,
                      { width: `${Math.round(progress * 100)}%`, backgroundColor: colors.surface, borderRadius: theme.radius.full },
                    ]}
                  />
                </View>
                <Text style={[theme.type.caption, theme.fonts.semibold, { color: onSaffron }]}>
                  {pointsToNext} points to the next level
                </Text>
              </>
            ) : (
              <Text style={[theme.type.caption, theme.fonts.semibold, { color: onSaffron }]}>Top level reached</Text>
            )}
          </BrandGradient>
        )}

        {/* ── Stats row ───────────────────────────────────── */}
        <View style={styles.statsRow}>
          <StatCard value={issueStats.total} label="Reports" />
          <StatCard value={issueStats.resolved} label="Got fixed" tone="success" />
          <StatCard value={rewards?.rank ? `#${rewards.rank}` : null} label="Your rank" tone="saffron" />
        </View>

        {/* ── Earned Badges ───────────────────────────────── */}
        {badges.length > 0 && (
          <View>
            <View style={styles.sectionRow}>
              <Text style={[theme.type.heading, theme.fonts.bold, { color: colors.ink }]} accessibilityRole="header">
                Badges
              </Text>
              <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>{badges.length} earned</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.badgeRow}>
              {badges.map((badge) => (
                <View
                  key={badge.key}
                  style={[styles.badge, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: theme.radius.md + 2 }]}
                  accessible
                  accessibilityLabel={`Badge: ${badge.name}`}
                >
                  <IconTile icon="award" tone="saffron" size={44} />
                  <Text style={[theme.type.caption, theme.fonts.semibold, styles.badgeName, { color: colors.ink }]} numberOfLines={2}>
                    {badge.name}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* ── Citizen Leaderboard ─────────────────────────── */}
        <Card padding={0}>
          <View style={styles.cardHeader}>
            <Text style={[theme.type.heading, theme.fonts.bold, styles.flex, { color: colors.ink }]} accessibilityRole="header">
              Citizen leaderboard
            </Text>
            <Button size="sm" variant="ghost" trailingIcon="chevron-right" onPress={() => router.push('/(citizen)/leaderboard')}>
              See all
            </Button>
          </View>
          {displayRows.length === 0 ? (
            <Text style={[theme.type.body, styles.emptyText, { color: colors['ink-subtle'] }]}>No leaderboard data yet</Text>
          ) : (
            displayRows.map((item) => {
              const actualIndex = leaderboard.findIndex((c) => c.user_id === item.user_id);
              return (
                <LbRow
                  key={String(item.user_id)}
                  item={item}
                  index={actualIndex}
                  isMe={item.user_id === user?.id}
                  hasDivider
                />
              );
            })
          )}
        </Card>

        {/* ── Recent Activity ─────────────────────────────── */}
        {rewards?.recent_transactions?.length > 0 && (
          <Card padding={0}>
            <View style={styles.cardHeader}>
              <Text style={[theme.type.heading, theme.fonts.bold, { color: colors.ink }]} accessibilityRole="header">
                Recent activity
              </Text>
            </View>
            {rewards.recent_transactions.slice(0, 8).map((tx) => (
              <TxRow key={tx.id} tx={tx} hasDivider />
            ))}
          </Card>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingHorizontal: 16, paddingBottom: 24, gap: 14 },
  flex: { flex: 1, minWidth: 0 },

  hero: { padding: 20, gap: 10, overflow: 'hidden' },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  heroPoints: { letterSpacing: -1 },
  levelPill: { paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1 },
  bar: { height: 10, overflow: 'hidden', marginTop: 4 },
  barFill: { height: 10 },

  statsRow: { flexDirection: 'row', gap: 10 },

  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, paddingHorizontal: 4 },
  badgeRow: { gap: 10, paddingRight: 4 },
  badge: { width: 96, alignItems: 'center', gap: 6, padding: 12, borderWidth: StyleSheet.hairlineWidth },
  badgeName: { textAlign: 'center' },

  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 8, minHeight: 52 },
  emptyText: { textAlign: 'center', paddingVertical: 16 },
  lbRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10, minHeight: 56 },
  lbRank: { width: 24, textAlign: 'center' },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10, minHeight: 56 },
});
