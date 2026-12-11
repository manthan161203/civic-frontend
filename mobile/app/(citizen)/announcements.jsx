/**
 * Announcements for the citizen's state, district, taluka and ward, opened from Home. Each card
 * opens in place to show its full text; opening the screen clears the badge.
 */

import { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { announcementsApi } from '../../src/features/announcements/announcements.api';
import { useNotificationStore } from '../../src/store/notificationStore';
import { formatDate } from '@civic/domain';
import { ListSkeleton } from '../../src/components/Skeleton';
import ErrorState from '../../src/components/ErrorState';
import Card from '../../src/components/ui/Card';
import EmptyState from '../../src/components/ui/EmptyState';
import Icon from '../../src/components/ui/Icon';
import Pill from '../../src/components/ui/Pill';
import ScreenHeader from '../../src/components/ui/ScreenHeader';
import { logger } from '../../src/utils/logger';
import { useTheme } from '../../src/theme';
import { useLocaleTag, useT } from '@/i18n';

/** The tone each level of government gets; the scope is always written out too. */
const SCOPE_TONES = {
  state: 'accent',
  district: 'info',
  taluka: 'success',
  ward: 'warning',
};

export default function AnnouncementsScreen() {
  const router = useRouter();
  const theme = useTheme();
  const t = useT();
  const localeTag = useLocaleTag();
  const { colors } = theme;
  const { clearAnnouncementBadge } = useNotificationStore();
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [expanded, setExpanded] = useState({});

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const page = await announcementsApi.list({ page: 1, size: 50 });
      setAnnouncements(page.items);
    } catch (err) {
      setLoadError(err);
      // Was `console.warn` only, so a failed load rendered as an empty
      // list — indistinguishable from having nothing to show, and with
      // no way to try again.
      logger.error('Failed to load announcements', err);
    }
  }, []);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, []);

  // Refresh list and clear badge on every focus
  useFocusEffect(
    useCallback(() => {
      load();
      clearAnnouncementBadge();
    }, [load])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const toggleExpand = (id) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  const header = <ScreenHeader title={t('nav.screens.announcements')} onBack={() => router.navigate('/(citizen)/')} />;

  // A skeleton, not a full-screen spinner: replacing the whole screen
  // wipes the header and any list already rendered, so a refresh looked
  // like a navigation event.
  let body;
  if (loading) body = <ListSkeleton />;
  else if (loadError) body = <ErrorState error={loadError} onRetry={load} />;
  else {
    body = (
      <FlatList
        data={announcements}
        keyExtractor={(item) => String(item.id)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        renderItem={({ item }) => {
          const scope = item.scope || 'state';
          const scopeLabel = SCOPE_TONES[scope] ? t(`citizen.announcements.scope.${scope}`) : scope;
          const isExpanded = expanded[item.id];
          const dateText = formatDate(item.created_at, localeTag);

          return (
            <Card
              onPress={() => toggleExpand(item.id)}
              accessibilityLabel={t('citizen.announcements.cardLabel', { scope: scopeLabel, date: dateText, title: item.title })}
              accessibilityHint={isExpanded ? t('citizen.announcements.collapseHint') : t('citizen.announcements.expandHint')}
              style={styles.card}
            >
              <View style={styles.cardTop}>
                <Pill label={scopeLabel} tone={SCOPE_TONES[scope] || 'neutral'} />
                <Text style={[theme.type.caption, styles.cardDate, { color: colors['ink-subtle'] }]}>
                  {dateText}
                </Text>
                <Icon name={isExpanded ? 'chevron-up' : 'chevron-down'} size={18} color={colors['ink-subtle']} />
              </View>

              <Text
                style={[theme.type.body, theme.fonts.bold, { color: colors.ink }]}
                numberOfLines={isExpanded ? undefined : 2}
              >
                {item.title}
              </Text>

              {isExpanded && item.body && (
                <Text style={[theme.type.body, { color: colors['ink-muted'] }]}>{item.body}</Text>
              )}

              {item.ward_name && (
                <View style={styles.locationTag}>
                  <Icon name="pin" size={13} color={colors['ink-subtle']} />
                  <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>{item.ward_name}</Text>
                </View>
              )}
            </Card>
          );
        }}
        ListEmptyComponent={
          <EmptyState
            icon="megaphone"
            title={t('citizen.announcements.emptyTitle')}
            message={t('citizen.announcements.emptyMessage')}
          />
        }
        contentContainerStyle={[styles.listContent, announcements.length === 0 && styles.grow]}
      />
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      {header}
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  listContent: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 24, gap: 10 },
  grow: { flexGrow: 1 },
  card: { gap: 8 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardDate: { flex: 1, textAlign: 'right' },
  locationTag: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
