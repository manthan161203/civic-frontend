import { useState, useEffect, useCallback } from 'react';
import { View, FlatList, StyleSheet, RefreshControl } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { rewardsApi } from '../../src/features/rewards/rewards.api';
import WorkerLeaderboardRow from '../../src/features/workers/components/WorkerLeaderboardRow';
import { useAuthStore } from '../../src/store/authStore';
import { ListSkeleton } from '../../src/components/Skeleton';
import ErrorState from '../../src/components/ErrorState';
import ScreenHeader from '../../src/components/ui/ScreenHeader';
import StatCard from '../../src/components/ui/StatCard';
import EmptyState from '../../src/components/ui/EmptyState';
import { logger } from '../../src/utils/logger';
import { useTheme } from '../../src/theme';
import { useT } from '@/i18n';

export default function WorkerLeaderboardScreen() {
  const router = useRouter();
  const t = useT();
  const theme = useTheme();
  const { user } = useAuthStore();
  const [workers, setWorkers] = useState([]);
  const [myRewards, setMyRewards] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const [wRes, mRes] = await Promise.all([
        rewardsApi.listLeaderboard('worker', { page: 1, size: 50 }),
        rewardsApi.getMine(),
      ]);
      setWorkers(wRes.items);
      setMyRewards(mRes);
    } catch (err) {
      setLoadError(err);
      // Was `console.warn` only, so a failed load rendered as an empty
      // list — indistinguishable from having nothing to show, and with
      // no way to try again.
      logger.error('Failed to load leaderboard data', err);
    }
  }, []);

  useEffect(() => { load().finally(() => setLoading(false)); }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const header = (
    <ScreenHeader title={t('worker.leaderboard.title')} subtitle={t('worker.leaderboard.subtitle')} onBack={() => router.back()} />
  );

  // A skeleton, not a full-screen spinner: replacing the whole screen
  // wipes the header and any list already rendered, so a refresh looked
  // like a navigation event.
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

  return (
    <View style={styles.container}>
      {header}
      {myRewards ? (
        <View style={styles.summary}>
          <StatCard value={myRewards.total_points ?? 0} label={t('worker.leaderboard.myPoints')} tone="primary" />
          <StatCard value={myRewards.rank ? `#${myRewards.rank}` : null} label={t('worker.leaderboard.myRank')} tone="saffron" />
          <StatCard value={myRewards.badges?.length ?? 0} label={t('worker.shared.badges')} tone="success" />
          <StatCard value={myRewards.level_name || null} label={t('worker.leaderboard.level')} />
        </View>
      ) : null}

      <FlatList
        data={workers}
        keyExtractor={(item) => String(item.user_id)}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} />
        }
        renderItem={({ item, index }) => (
          <WorkerLeaderboardRow
            entry={item}
            rank={index + 1}
            isMe={item.user_id === user?.id}
            hasDivider={index > 0}
            hasLevel
          />
        )}
        ListEmptyComponent={
          <EmptyState icon="trophy" title={t('worker.shared.noPointsTitle')} message={t('worker.leaderboard.emptyMessage')} />
        }
        style={styles.list}
        // The rows sit in one white card, as on the Stats screen.
        contentContainerStyle={
          workers.length > 0
            ? [
                styles.listCard,
                { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radius.lg },
              ]
            : styles.emptyList
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  summary: { flexDirection: 'row', gap: 8, paddingHorizontal: 16, paddingBottom: 12 },
  list: { paddingHorizontal: 16 },
  listCard: { borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden', marginBottom: 24 },
  emptyList: { flexGrow: 1 },
});
