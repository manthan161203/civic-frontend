import { useEffect, useCallback, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import AppList from '../../src/components/AppList';
import ScreenHeader from '../../src/components/ui/ScreenHeader';
import IconButton from '../../src/components/ui/IconButton';
import IconTile from '../../src/components/ui/IconTile';
import Button from '../../src/components/ui/Button';
import EmptyState from '../../src/components/ui/EmptyState';
import { useTheme } from '../../src/theme';
import { useRouter, useFocusEffect } from 'expo-router';
import { useNotificationStore } from '../../src/store/notificationStore';
import { formatDateTime } from '@civic/domain';
import { confirm } from '../../src/lib/notify';

// The worker's alerts: the same data and store as the citizen's, opened from the bell on Today.
export default function WorkerNotificationsScreen() {
  const router = useRouter();
  const theme = useTheme();
  const {
    notifications, unreadCount, isLoading,
    fetchNotifications, markAllRead, markOneRead, deleteOne, deleteAll,
  } = useNotificationStore();

  // Local, because the list itself comes from a Zustand store that has no
  // notion of a user-initiated pull.
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => { fetchNotifications(); }, []);
  useFocusEffect(useCallback(() => { fetchNotifications(); }, [fetchNotifications]));

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchNotifications();
    } finally {
      setRefreshing(false);
    }
  };

  const handlePress = (n) => {
    markOneRead(n.id);
    // Task notifications have task_id / issue_id — navigate accordingly
    if (n.issue_id) router.push(`/task/${n.issue_id}`);
  };

  /*
   * Both of these stay modal — they destroy something with no undo — but as
   * promises rather than callback pyramids, and with copy that says how much is
   * going away rather than the bare word "all".
   */
  const handleDeleteAll = async () => {
    const ok = await confirm({
      title: 'Clear every notification?',
      message: 'They are removed from this device and your account. This cannot be undone.',
      confirmLabel: 'Clear all',
      destructive: true,
    });
    if (ok) deleteAll();
  };

  const handleDeleteOne = async (id) => {
    const ok = await confirm({
      title: 'Delete this notification?',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (ok) deleteOne(id);
  };

  const renderItem = ({ item: n }) => (
    <Pressable
      style={({ pressed }) => [
        styles.item,
        {
          backgroundColor: n.is_read ? theme.colors.surface : theme.colors['surface-tint'],
          borderColor: theme.colors.border,
          borderRadius: theme.radius.lg,
        },
        pressed && styles.pressed,
      ]}
      onPress={() => handlePress(n)}
      onLongPress={() => handleDeleteOne(n.id)}
      accessibilityRole="button"
      accessibilityLabel={`${n.is_read ? '' : 'Unread. '}${n.title}. ${n.body || n.message || ''}`}
      accessibilityHint="Opens the task. Long press to delete."
    >
      <IconTile icon="bell" tone={n.is_read ? 'neutral' : 'primary'} size={42} />
      <View style={styles.textCol}>
        <Text
          style={[theme.type.label, n.is_read ? theme.fonts.semibold : theme.fonts.bold, { color: theme.colors.ink }]}
        >
          {n.title}
        </Text>
        <Text style={[theme.type.caption, { color: theme.colors['ink-muted'] }]} numberOfLines={2}>
          {n.body || n.message}
        </Text>
        <Text style={[theme.type.caption, { color: theme.colors['ink-subtle'] }]}>
          {formatDateTime(n.created_at, 'en-IN')}
        </Text>
      </View>
      {!n.is_read && <View style={[styles.dot, { backgroundColor: theme.colors.saffron }]} />}
      <IconButton
        icon="trash"
        accessibilityLabel="Delete notification"
        variant="plain"
        size={40}
        iconSize={18}
        onPress={() => handleDeleteOne(n.id)}
      />
    </Pressable>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.canvas }]}>
      <ScreenHeader
        title="Alerts"
        subtitle={unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
        onBack={() => router.back()}
        right={
          notifications.length > 0 ? (
            <IconButton icon="trash-bin" accessibilityLabel="Clear all notifications" onPress={handleDeleteAll} />
          ) : null
        }
      />
      {unreadCount > 0 && (
        <View style={styles.actions}>
          <Button variant="secondary" size="sm" icon="check-all" onPress={markAllRead}>
            {`Mark all read (${unreadCount})`}
          </Button>
        </View>
      )}

      {isLoading ? (
        <ActivityIndicator style={styles.loading} color={theme.colors.primary} />
      ) : (
        <AppList
          data={notifications}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          refreshControl={
            // Was `refreshing={false}` as a literal, so the spinner snapped
            // away instantly and pull-to-refresh gave no sign it had run.
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.colors.primary} />
          }
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState icon="bell-off" title="You're all caught up" message="New tasks and updates will show up here." />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  actions: { paddingHorizontal: 16, paddingBottom: 8, flexDirection: 'row' },
  loading: { marginTop: 40 },
  list: { paddingHorizontal: 16, paddingBottom: 24 },
  item: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 12,
    padding: 12, marginTop: 10, borderWidth: StyleSheet.hairlineWidth,
  },
  pressed: { opacity: 0.85 },
  textCol: { flex: 1, gap: 2 },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 8 },
});
