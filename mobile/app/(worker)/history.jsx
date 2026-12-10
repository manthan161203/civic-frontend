import { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, FlatList, StyleSheet, ActivityIndicator, RefreshControl, ScrollView,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { workersApi } from '../../src/features/workers/workers.api';
import WorkerTaskCard from '../../src/features/workers/components/WorkerTaskCard';
import { formatDate } from '@civic/domain';
import { notifyError } from '../../src/lib/notify';
import { logger } from '../../src/utils/logger';
import ErrorState from '../../src/components/ErrorState';
import ScreenHeader from '../../src/components/ui/ScreenHeader';
import Chip from '../../src/components/ui/Chip';
import EmptyState from '../../src/components/ui/EmptyState';
import { useTheme } from '../../src/theme';

/** When a finished task was closed, or last touched. */
function describeFinished(task) {
  const date = task.resolved_at || task.updated_at;
  return date ? formatDate(date) : null;
}

const FILTER_LABELS = {
  all: 'All',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  closed: 'Closed',
};

const FILTERS = ['all', 'assigned', 'in_progress', 'resolved', 'closed'];

export default function TaskHistoryScreen() {
  const router = useRouter();
  const theme = useTheme();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const pageRef = useRef(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);

  const fetchHistory = useCallback(async (reset = false) => {
    const p = reset ? 1 : pageRef.current;
    try {
      const params = { page: p, size: 20 };
      if (filter !== 'all') params.status = filter;
      const { items } = await workersApi.listTaskHistory(params);
      if (reset) {
        setTasks(items);
        pageRef.current = 2;
        setPage(2);
      } else {
        setTasks((prev) => [...prev, ...items]);
        pageRef.current = p + 1;
        setPage(p + 1);
      }
      setHasMore(items.length === 20);
      setLoadError(null);
    } catch (err) {
      logger.error('Failed to fetch task history', err);
      // Only blank the screen when there is nothing to blank. Failing to load
      // page 3 should not throw away pages 1 and 2 the worker is reading.
      if (reset) setLoadError(err);
      else notifyError(err, 'Could not load any more history.');
    }
  }, [filter]);

  useEffect(() => {
    setLoading(true);
    fetchHistory(true).finally(() => setLoading(false));
  }, [filter]);

  useFocusEffect(useCallback(() => { fetchHistory(true); }, [fetchHistory]));

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchHistory(true);
    setRefreshing(false);
  };

  const loadMore = async () => {
    if (!hasMore || loadingMore) return;
    setLoadingMore(true);
    await fetchHistory(false);
    setLoadingMore(false);
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Task history" subtitle="Everything you have worked on" onBack={() => router.back()} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filtersScroll} contentContainerStyle={styles.filters}>
        {FILTERS.map((f) => (
          <Chip key={f} label={FILTER_LABELS[f]} isSelected={filter === f} onPress={() => setFilter(f)} />
        ))}
      </ScrollView>

      {loading ? (
        <ActivityIndicator style={styles.loading} color={theme.colors.primary} size="large" />
      ) : (
        <FlatList
          data={tasks}
          keyExtractor={(item) => String(item.id)}
          renderItem={({ item }) => (
            <WorkerTaskCard
              task={item}
              dateLabel={describeFinished(item)}
              onPress={() => router.push(`/task/${item.id}`)}
            />
          )}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} />}
          onEndReached={loadMore}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={
            // A failed first page and a genuinely empty history rendered the
            // same "No history found". They are different answers and only one
            // of them has a fix the worker can apply.
            loadError ? (
              <ErrorState error={loadError} onRetry={() => fetchHistory(true)} />
            ) : (
              <EmptyState
                icon="history"
                title={filter === 'all' ? 'No finished tasks yet' : `No ${FILTER_LABELS[filter].toLowerCase()} tasks in your history`}
              />
            )
          }
          ListFooterComponent={
            loadingMore ? <ActivityIndicator color={theme.colors.primary} style={styles.more} /> : null
          }
          contentContainerStyle={styles.list}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  filtersScroll: { flexGrow: 0 },
  filters: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  loading: { marginTop: 40 },
  more: { marginVertical: 16 },
  list: { paddingTop: 4, paddingBottom: 24, gap: 10 },
});
