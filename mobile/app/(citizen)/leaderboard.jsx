/**
 * Leaderboards and the badge catalogue, opened from Rewards and Profile: the citizen and worker
 * leaderboards, the badges anyone can earn, and the signed-in citizen's own points, rank and
 * badges at the top.
 */

import { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { rewardsApi } from '../../src/features/rewards/rewards.api';
import { useAuthStore } from '../../src/store/authStore';
import { ListSkeleton } from '../../src/components/Skeleton';
import ErrorState from '../../src/components/ErrorState';
import Avatar from '../../src/components/ui/Avatar';
import EmptyState from '../../src/components/ui/EmptyState';
import Icon from '../../src/components/ui/Icon';
import IconTile from '../../src/components/ui/IconTile';
import Pill from '../../src/components/ui/Pill';
import ScreenHeader from '../../src/components/ui/ScreenHeader';
import SegmentedControl from '../../src/components/ui/SegmentedControl';
import StatCard from '../../src/components/ui/StatCard';
import { logger } from '../../src/utils/logger';
import { useTheme } from '../../src/theme';

const TAB = { CITIZENS: 'citizens', WORKERS: 'workers', BADGES: 'badges' };
const SEGMENTS = [
  { key: TAB.CITIZENS, label: 'Citizens' },
  { key: TAB.WORKERS, label: 'Workers' },
  { key: TAB.BADGES, label: 'Badges' },
];

/** Badge tiers as tones; the tier is always written out as well. */
const TIER_TONES = {
  bronze: 'warning',
  silver: 'neutral',
  gold: 'saffron',
  platinum: 'info',
};

function RankCell({ rank, isMe }) {
  const theme = useTheme();
  const { colors } = theme;
  if (rank <= 3) {
    return (
      <View style={styles.rankCell}>
        <IconTile icon="medal" tone={rank === 1 ? 'saffron' : rank === 2 ? 'neutral' : 'warning'} size={34} />
      </View>
    );
  }
  return (
    <View style={styles.rankCell}>
      <Text style={[theme.type.label, theme.fonts.extrabold, { color: isMe ? colors.primary : colors['ink-muted'] }]}>
        {rank}
      </Text>
    </View>
  );
}

function CitizenRow({ item, index, myId }) {
  const theme = useTheme();
  const { colors } = theme;
  const isMe = item.user_id === myId;
  return (
    <View
      style={[styles.row, { backgroundColor: isMe ? colors['primary-soft'] : colors.surface, borderBottomColor: colors.divider }]}
      accessible
      accessibilityLabel={`Rank ${index + 1}, ${item.name || 'User'}${isMe ? ', you' : ''}, ${item.total_points ?? 0} points`}
    >
      <RankCell rank={index + 1} isMe={isMe} />
      <Avatar name={item.name || 'User'} size={40} tone={isMe ? 'brand' : 'neutral'} />
      <View style={styles.rowInfo}>
        <Text style={[theme.type.label, theme.fonts.semibold, { color: isMe ? colors.primary : colors.ink }]} numberOfLines={1}>
          {item.name || 'User'} {isMe ? '(You)' : ''}
        </Text>
        <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>
          {item.badge_count ?? 0} badges · Lv.{item.level ?? 1} {item.level_name || ''}
        </Text>
      </View>
      <View style={styles.pointsCell}>
        <Text style={[theme.type.heading, theme.fonts.extrabold, { color: isMe ? colors.primary : colors.ink }]}>
          {item.total_points ?? 0}
        </Text>
        <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>pts</Text>
      </View>
    </View>
  );
}

function WorkerRow({ item, index }) {
  const theme = useTheme();
  const { colors } = theme;
  const details = [
    `${item.tasks_completed ?? 0} tasks`,
    item.avg_rating ? `${item.avg_rating.toFixed(1)} stars` : null,
    item.ward || null,
  ].filter(Boolean);
  return (
    <View
      style={[styles.row, { backgroundColor: colors.surface, borderBottomColor: colors.divider }]}
      accessible
      accessibilityLabel={`Rank ${index + 1}, ${item.name || 'Worker'}, ${details.join(', ')}, ${item.total_points ?? 0} points`}
    >
      <RankCell rank={index + 1} />
      <Avatar name={item.name || 'Worker'} size={40} />
      <View style={styles.rowInfo}>
        <Text style={[theme.type.label, theme.fonts.semibold, { color: colors.ink }]} numberOfLines={1}>
          {item.name || 'Worker'}
        </Text>
        <View style={styles.subRow}>
          <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>{item.tasks_completed ?? 0} tasks</Text>
          {!!item.avg_rating && (
            <>
              <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}> · </Text>
              <Icon name="star" size={12} color={colors.saffron} fill={colors.saffron} />
              <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}> {item.avg_rating.toFixed(1)}</Text>
            </>
          )}
          {!!item.ward && <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]} numberOfLines={1}> · {item.ward}</Text>}
        </View>
      </View>
      <View style={styles.pointsCell}>
        <Text style={[theme.type.heading, theme.fonts.extrabold, { color: colors.ink }]}>{item.total_points ?? 0}</Text>
        <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>pts</Text>
      </View>
    </View>
  );
}

function BadgeCard({ badge }) {
  const theme = useTheme();
  const { colors } = theme;
  const tier = badge.tier?.toLowerCase() || 'bronze';
  const tone = TIER_TONES[tier] || 'neutral';
  return (
    <View
      style={[styles.badgeCard, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: theme.radius.lg }]}
      accessible
      accessibilityLabel={`${badge.name}${badge.tier ? `, ${badge.tier}` : ''}${badge.description ? `. ${badge.description}` : ''}`}
    >
      <IconTile icon="award" tone={tone} size={52} />
      <Text style={[theme.type.label, theme.fonts.bold, styles.centred, { color: colors.ink }]} numberOfLines={2}>
        {badge.name}
      </Text>
      {badge.tier ? <Pill label={badge.tier.toUpperCase()} tone={tone} /> : null}
      {badge.description && (
        <Text style={[theme.type.caption, styles.centred, { color: colors['ink-muted'] }]} numberOfLines={2}>
          {badge.description}
        </Text>
      )}
      {badge.points_required != null && (
        <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>{badge.points_required} pts required</Text>
      )}
    </View>
  );
}

export default function LeaderboardScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { colors } = theme;
  const { user } = useAuthStore();
  const [tab, setTab] = useState(TAB.CITIZENS);
  const [citizens, setCitizens] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [badges, setBadges] = useState([]);
  const [myRewards, setMyRewards] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const [cRes, wRes, bRes, mRes] = await Promise.all([
        rewardsApi.listLeaderboard('citizen', { page: 1, size: 50 }),
        rewardsApi.listLeaderboard('worker', { page: 1, size: 50 }),
        rewardsApi.listBadges(),
        rewardsApi.getMine(),
      ]);
      setCitizens(cRes.items);
      setWorkers(wRes.items);
      setBadges(bRes);
      setMyRewards(mRes);
    } catch (err) {
      setLoadError(err);
      // Was `console.warn` only, so a failed load rendered as an empty
      // list — indistinguishable from having nothing to show, and with
      // no way to try again.
      logger.error('Failed to load leaderboard data', err);
    }
  }, []);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const header = (
    <ScreenHeader title="Leaderboard & Badges" onBack={() => router.navigate('/(citizen)/performance')} />
  );

  // A skeleton, not a full-screen spinner: replacing the whole screen
  // wipes the header and any list already rendered, so a refresh looked
  // like a navigation event.
  if (loading || loadError) {
    return (
      <View style={[styles.container, { backgroundColor: colors.canvas }]}>
        {header}
        {loading ? <ListSkeleton /> : <ErrorState error={loadError} onRetry={load} />}
      </View>
    );
  }

  const refreshControl = <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />;

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      {header}

      {/* My Stats */}
      {myRewards && (
        <View style={styles.myStats}>
          <StatCard value={myRewards.total_points ?? 0} label="My points" tone="saffron" />
          <StatCard value={myRewards.rank ? `#${myRewards.rank}` : null} label="My rank" tone="primary" />
          <StatCard value={myRewards.badges?.length ?? 0} label="My badges" />
        </View>
      )}

      <SegmentedControl
        segments={SEGMENTS}
        value={tab}
        onChange={setTab}
        style={styles.segments}
        accessibilityLabel="Leaderboard view"
      />

      {/* Content */}
      {tab === TAB.CITIZENS && (
        <FlatList
          data={citizens}
          keyExtractor={(item) => String(item.user_id)}
          renderItem={({ item, index }) => (
            <CitizenRow item={item} index={index} myId={user?.id} />
          )}
          refreshControl={refreshControl}
          ListEmptyComponent={<EmptyState icon="trophy" title="No points yet" message="Report an issue to start." isCompact />}
          contentContainerStyle={styles.listContent}
        />
      )}

      {tab === TAB.WORKERS && (
        <FlatList
          data={workers}
          keyExtractor={(item) => String(item.user_id)}
          renderItem={({ item, index }) => <WorkerRow item={item} index={index} />}
          refreshControl={refreshControl}
          ListEmptyComponent={<EmptyState icon="trophy" title="No worker points yet" isCompact />}
          contentContainerStyle={styles.listContent}
        />
      )}

      {tab === TAB.BADGES && (
        <FlatList
          data={badges}
          keyExtractor={(item, index) => item.id ? String(item.id) : `badge-${index}-${item.name || ''}`}
          numColumns={2}
          renderItem={({ item }) => <BadgeCard badge={item} />}
          refreshControl={refreshControl}
          ListEmptyComponent={<EmptyState icon="award" title="No badges yet" isCompact />}
          contentContainerStyle={styles.badgeContent}
          columnWrapperStyle={styles.badgeColumns}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  myStats: { flexDirection: 'row', gap: 10, paddingHorizontal: 16 },
  segments: { marginHorizontal: 16, marginVertical: 12 },
  listContent: { paddingBottom: 24 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 10,
    paddingHorizontal: 16, paddingVertical: 10, minHeight: 64,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rankCell: { width: 36, alignItems: 'center' },
  rowInfo: { flex: 1, minWidth: 0, gap: 2 },
  subRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  pointsCell: { alignItems: 'flex-end' },
  centred: { textAlign: 'center' },
  badgeContent: { paddingHorizontal: 16, paddingBottom: 24 },
  badgeColumns: { gap: 12, marginBottom: 12 },
  badgeCard: { flex: 1, padding: 14, alignItems: 'center', gap: 6, borderWidth: StyleSheet.hairlineWidth },
});
