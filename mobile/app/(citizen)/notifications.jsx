/**
 * The citizen's alerts, grouped by day, opened from the bell on Home. An alert about an issue
 * opens the issue; any other (a broadcast, a geofence alert) opens in a sheet. Long-press or the
 * bin deletes one; the bar under the header marks all read or clears all.
 */

import { useEffect, useState, useCallback, useMemo } from 'react';
import { View, Text, Pressable, StyleSheet, RefreshControl, Linking } from 'react-native';
import AppList from '../../src/components/AppList';
import { useRouter, useFocusEffect } from 'expo-router';
import { useNotificationStore } from '../../src/store/notificationStore';
import { formatDate, formatDateTime } from '@civic/domain';
import { confirm } from '../../src/lib/notify';
import { ListSkeleton } from '../../src/components/Skeleton';
import Button from '../../src/components/ui/Button';
import EmptyState from '../../src/components/ui/EmptyState';
import Icon from '../../src/components/ui/Icon';
import IconButton from '../../src/components/ui/IconButton';
import IconTile from '../../src/components/ui/IconTile';
import ScreenHeader from '../../src/components/ui/ScreenHeader';
import Sheet from '../../src/components/ui/Sheet';
import { useTheme } from '../../src/theme';
import { t as translateNow, useLocaleTag, useT } from '@/i18n';

const DAY_MS = 24 * 60 * 60 * 1000;

/** "Today", "Yesterday" or the date, for the group an alert falls in, in the app's language. */
function dayLabel(value, t, localeTag) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return t('citizen.notifications.dayEarlier');
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  if (date >= startOfToday) return t('citizen.notifications.dayToday');
  if (date.getTime() >= startOfToday.getTime() - DAY_MS) return t('citizen.notifications.dayYesterday');
  return formatDate(value, localeTag);
}

/** The list rows: a header before the first alert of each day. */
function buildRows(notifications, t, localeTag) {
  const rows = [];
  let lastLabel = null;
  notifications.forEach((notification) => {
    const label = dayLabel(notification.created_at, t, localeTag);
    if (label !== lastLabel) {
      rows.push({ kind: 'day', key: `day-${label}`, label });
      lastLabel = label;
    }
    rows.push({ kind: 'alert', key: String(notification.id), notification });
  });
  return rows;
}

export default function NotificationsScreen() {
  const router = useRouter();
  const theme = useTheme();
  const t = useT();
  const localeTag = useLocaleTag();
  const { colors } = theme;
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState(null); // notification shown in the detail sheet
  const {
    notifications, unreadCount, isLoading,
    fetchNotifications, markAllRead, markOneRead, deleteOne, deleteAll,
  } = useNotificationStore();

  useEffect(() => { fetchNotifications(); }, []);
  useFocusEffect(useCallback(() => { fetchNotifications(); }, [fetchNotifications]));

  const rows = useMemo(() => buildRows(notifications, t, localeTag), [notifications, t, localeTag]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchNotifications();
    setRefreshing(false);
  };

  const handlePress = (n) => {
    markOneRead(n.id);
    if (n.issue_id) {
      router.push(`/issue/${n.issue_id}`);
    } else {
      // System / bulk / geofence notification — show full content in the sheet
      setSelected(n);
    }
  };

  /*
   * Both of these stay modal — they destroy something with no undo — but as
   * promises rather than callback pyramids, and with copy that says how much is
   * going away rather than the bare word "all".
   */
  const handleDeleteAll = async () => {
    const ok = await confirm({
      title: translateNow('citizen.notifications.clearAllTitle'),
      message: translateNow('citizen.notifications.clearAllMessage'),
      confirmLabel: translateNow('citizen.notifications.clearAllConfirm'),
      destructive: true,
    });
    if (ok) deleteAll();
  };

  const handleDeleteOne = async (id) => {
    const ok = await confirm({
      title: translateNow('citizen.notifications.deleteOneTitle'),
      confirmLabel: translateNow('common.actions.delete'),
      destructive: true,
    });
    if (ok) deleteOne(id);
  };

  const renderRow = ({ item: row }) => {
    if (row.kind === 'day') {
      return (
        <Text style={[theme.type.caption, theme.fonts.bold, styles.dayLabel, { color: colors['ink-subtle'] }]}>
          {row.label.toUpperCase()}
        </Text>
      );
    }
    const n = row.notification;
    const isUnread = !n.is_read;
    return (
      <Pressable
        style={({ pressed }) => [
          styles.item,
          {
            backgroundColor: isUnread ? colors['surface-tint'] : colors.surface,
            borderColor: colors.border,
            borderRadius: theme.radius.lg,
          },
          pressed && styles.pressed,
        ]}
        onPress={() => handlePress(n)}
        onLongPress={() => handleDeleteOne(n.id)}
        accessibilityRole="button"
        accessibilityLabel={t(isUnread ? 'citizen.notifications.itemLabelUnread' : 'citizen.notifications.itemLabel', {
          title: n.title,
          body: n.body || n.message || '',
        })}
        accessibilityHint={n.issue_id ? t('citizen.notifications.openIssueHint') : t('citizen.notifications.openMessageHint')}
      >
        <IconTile icon={n.issue_id ? 'file-text' : 'megaphone'} tone={isUnread ? 'primary' : 'neutral'} size={42} />
        <View style={styles.textCol}>
          <View style={styles.titleRow}>
            <Text
              style={[theme.type.label, isUnread ? theme.fonts.bold : theme.fonts.medium, styles.flex, { color: colors.ink }]}
              numberOfLines={2}
            >
              {n.title}
            </Text>
            {isUnread && <View style={[styles.dot, { backgroundColor: colors.primary }]} />}
          </View>
          <Text style={[theme.type.caption, { color: colors['ink-muted'] }]} numberOfLines={2}>
            {n.body || n.message}
          </Text>
          <View style={styles.metaRow}>
            <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>
              {formatDateTime(n.created_at, localeTag)}
            </Text>
            {n.location_lat != null && (
              <View style={styles.locBadge}>
                <Icon name="pin" size={12} color={colors.success} />
                <Text style={[theme.type.caption, theme.fonts.semibold, { color: colors.success }]}>{t('citizen.notifications.hasLocation')}</Text>
              </View>
            )}
          </View>
        </View>
        <IconButton
          icon="trash"
          variant="plain"
          size={36}
          iconSize={18}
          accessibilityLabel={t('citizen.notifications.deleteOneLabel')}
          onPress={() => handleDeleteOne(n.id)}
        />
      </Pressable>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <ScreenHeader
        title={t('citizen.notifications.title')}
        subtitle={
          unreadCount > 0
            ? t('citizen.notifications.unreadCount', { count: unreadCount })
            : t('citizen.notifications.allCaughtUp')
        }
        onBack={() => router.navigate('/(citizen)/')}
        right={
          notifications.length > 0 ? (
            <IconButton icon="trash-bin" accessibilityLabel={t('citizen.notifications.clearAllLabel')} onPress={handleDeleteAll} />
          ) : null
        }
      />

      {unreadCount > 0 && (
        <View style={styles.actionsBar}>
          <Button size="sm" variant="secondary" icon="check-all" onPress={markAllRead}>
            {t('citizen.notifications.markAllRead', { count: unreadCount })}
          </Button>
        </View>
      )}

      {isLoading && notifications.length === 0 ? (
        <ListSkeleton />
      ) : (
        <AppList
          data={rows}
          keyExtractor={(row) => row.key}
          getItemType={(row) => row.kind}
          renderItem={renderRow}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <EmptyState
              icon="bell-off"
              title={t('citizen.notifications.emptyTitle')}
              message={t('citizen.notifications.emptyMessage')}
            />
          }
        />
      )}

      <Sheet
        isVisible={!!selected}
        onClose={() => setSelected(null)}
        title={selected?.title}
        subtitle={selected ? formatDateTime(selected.created_at, localeTag) : undefined}
        footer={
          <View style={styles.sheetButtons}>
            {/* View on Map — only shown when location is attached */}
            {selected?.location_lat != null && selected?.location_lng != null && (
              <Button
                icon="pin"
                variant="secondary"
                isFullWidth
                onPress={() => {
                  const url = `https://maps.google.com/?q=${selected.location_lat},${selected.location_lng}`;
                  Linking.openURL(url);
                }}
              >
                {t('citizen.notifications.viewOnMap')}
              </Button>
            )}
            <Button isFullWidth onPress={() => setSelected(null)}>{t('common.actions.close')}</Button>
          </View>
        }
      >
        <View style={styles.sheetType}>
          <IconTile icon="megaphone" tone="primary" size={36} />
          <Text style={[theme.type.caption, theme.fonts.bold, { color: colors.primary }]}>{t('citizen.notifications.sheetKind').toUpperCase()}</Text>
        </View>
        <Text style={[theme.type.body, { color: colors['ink-muted'] }]}>{selected?.body || selected?.message}</Text>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  actionsBar: { flexDirection: 'row', paddingHorizontal: 16, paddingBottom: 4 },
  listContent: { paddingHorizontal: 16, paddingBottom: 24 },
  dayLabel: { letterSpacing: 0.5, marginTop: 16, marginBottom: 8 },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pressed: { opacity: 0.85 },
  textCol: { flex: 1, gap: 3, minWidth: 0 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flex: { flex: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  locBadge: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  sheetType: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sheetButtons: { gap: 10 },
});
