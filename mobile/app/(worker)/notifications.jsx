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
import { useLocaleTag, useT } from '@/i18n';

// The worker's alerts: the same data and store as the citizen's, opened from the bell on Today.
export default function WorkerNotificationsScreen() {
  const router = useRouter();
  const t = useT();
  const localeTag = useLocaleTag();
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
      title: t('worker.alerts.clearAllTitle'),
      message: t('worker.alerts.clearAllMessage'),
      confirmLabel: t('worker.alerts.clearAllConfirm'),
      destructive: true,
    });
    if (ok) deleteAll();
  };

  const handleDeleteOne = async (id) => {
    const ok = await confirm({
      title: t('worker.alerts.deleteOneTitle'),
      confirmLabel: t('common.actions.delete'),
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
      accessibilityLabel={t(n.is_read ? 'worker.alerts.itemAccessibility' : 'worker.alerts.unreadItemAccessibility', {
        title: n.title,
        body: n.body || n.message || '',
      })}
      accessibilityHint={t('worker.alerts.itemHint')}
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
          {formatDateTime(n.created_at, localeTag)}
        </Text>
      </View>
      {!n.is_read && <View style={[styles.dot, { backgroundColor: theme.colors.saffron }]} />}
      <IconButton
        icon="trash"
        accessibilityLabel={t('worker.alerts.deleteAccessibility')}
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
        title={t('nav.screens.alerts')}
        subtitle={unreadCount > 0 ? t('worker.alerts.unreadCount', { count: unreadCount }) : t('worker.alerts.allCaughtUp')}
        onBack={() => router.back()}
        right={
          notifications.length > 0 ? (
            <IconButton icon="trash-bin" accessibilityLabel={t('worker.alerts.clearAllAccessibility')} onPress={handleDeleteAll} />
          ) : null
        }
      />
      {unreadCount > 0 && (
        <View style={styles.actions}>
          <Button variant="secondary" size="sm" icon="check-all" onPress={markAllRead}>
            {t('worker.alerts.markAllRead', { count: unreadCount })}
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
            <EmptyState
              icon="bell-off"
              title={t('worker.alerts.emptyTitle')}
              message={t('worker.alerts.emptyMessage')}
            />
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
