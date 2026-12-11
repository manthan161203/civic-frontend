/**
 * Ward subscriptions, opened from Profile: districts open into talukas and talukas into wards,
 * each ward with a switch. A subscribed ward sends its new issues and updates as alerts.
 * A district's talukas load when it is opened, and a taluka's wards when it is opened
 * (`locations.queries.ts`), instead of the whole tree up front.
 */

import { useState, useCallback, useMemo } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet, RefreshControl, Switch, ActivityIndicator } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { announcementsApi } from '../../src/features/announcements/announcements.api';
import { useDistricts, useTalukas, useWards } from '../../src/features/locations/locations.queries';
import { ListSkeleton } from '../../src/components/Skeleton';
import ErrorState from '../../src/components/ErrorState';
import EmptyState from '../../src/components/ui/EmptyState';
import Icon from '../../src/components/ui/Icon';
import IconTile from '../../src/components/ui/IconTile';
import ScreenHeader from '../../src/components/ui/ScreenHeader';
import { logger } from '../../src/utils/logger';
import { useTheme } from '../../src/theme';
import { notifyError } from '../../src/lib/notify';
import { t as translateNow, useT } from '@/i18n';

export default function SubscriptionsScreen() {
  const router = useRouter();
  const theme = useTheme();
  const t = useT();
  const { colors } = theme;
  const districts = useDistricts();
  const [subscriptions, setSubscriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [toggling, setToggling] = useState({});
  const [expanded, setExpanded] = useState({});

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      // The districts are cached (locations.queries.ts); the subscriptions are asked for on each visit.
      const subRes = await announcementsApi.listSubscriptions();
      setSubscriptions(subRes.map((subscription) => subscription.ward_id));
    } catch (err) {
      setLoadError(err);
      // Was `console.warn` only, so a failed load rendered as an empty
      // list — indistinguishable from having nothing to show, and with
      // no way to try again.
      logger.error('Failed to load subscriptions', err);
    }
  }, []);

  // Runs on the first focus too, so there is no separate mount load (it fetched everything twice).
  useFocusEffect(useCallback(() => {
    load().finally(() => setLoading(false));
  }, [load]));

  const subscribedIds = useMemo(() => new Set(subscriptions), [subscriptions]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([load(), districts.refetch()]);
    setRefreshing(false);
  };

  const toggleSub = async (wardId, currentlySubscribed) => {
    setToggling((prev) => ({ ...prev, [wardId]: true }));
    try {
      if (currentlySubscribed) {
        await announcementsApi.unsubscribe(wardId);
        setSubscriptions((prev) => prev.filter((id) => id !== wardId));
      } else {
        await announcementsApi.subscribe(wardId);
        setSubscriptions((prev) => [...prev, wardId]);
      }
    } catch (err) {
      notifyError(err, translateNow('citizen.subscriptions.toggleFailed'));
    }
    setToggling((prev) => ({ ...prev, [wardId]: false }));
  };

  const toggleExpand = (key) =>
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));

  const header = <ScreenHeader title={t('citizen.subscriptions.title')} onBack={() => router.navigate('/(citizen)/profile')} />;

  // A skeleton, not a full-screen spinner: replacing the whole screen
  // wipes the header and any list already rendered, so a refresh looked
  // like a navigation event.
  const screenError = loadError ?? districts.error;
  if (loading || districts.isPending || screenError) {
    const retry = () => {
      load();
      if (districts.error) districts.refetch();
    };
    return (
      <View style={[styles.container, { backgroundColor: colors.canvas }]}>
        {header}
        {screenError ? <ErrorState error={screenError} onRetry={retry} /> : <ListSkeleton />}
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      {header}
      <FlatList
        data={districts.data ?? []}
        keyExtractor={(item) => String(item.id)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListHeaderComponent={
          <View style={[styles.intro, { backgroundColor: colors['primary-soft'], borderRadius: theme.radius.md }]}>
            <IconTile icon="bell" tone="primary" size={36} />
            <Text style={[theme.type.label, theme.fonts.medium, styles.flex, { color: colors['primary-strong'] }]}>
              {t('citizen.subscriptions.intro')}
            </Text>
          </View>
        }
        renderItem={({ item: district }) => {
          const isDistrictOpen = Boolean(expanded[`d-${district.id}`]);
          return (
            <View
              style={[
                styles.districtBlock,
                { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: theme.radius.lg },
              ]}
            >
              {/* District Header */}
              <Pressable
                style={({ pressed }) => [styles.districtRow, pressed && { backgroundColor: colors['surface-alt'] }]}
                onPress={() => toggleExpand(`d-${district.id}`)}
                accessibilityRole="button"
                accessibilityState={{ expanded: isDistrictOpen }}
                accessibilityLabel={district.name}
              >
                <Icon name={isDistrictOpen ? 'chevron-down' : 'chevron-right'} size={18} color={colors['ink-muted']} />
                <Text style={[theme.type.body, theme.fonts.bold, styles.flex, { color: colors.ink }]}>{district.name}</Text>
              </Pressable>

              {isDistrictOpen && (
                <DistrictTalukas
                  districtId={district.id}
                  expanded={expanded}
                  onToggleExpand={toggleExpand}
                  renderWard={(ward) => {
                    const isSubscribed = subscribedIds.has(ward.id);
                    const isToggling = toggling[ward.id];
                    return (
                      <View key={ward.id} style={[styles.wardRow, { borderTopColor: colors.divider }]}>
                        <View style={styles.flex}>
                          <Text style={[theme.type.label, theme.fonts.medium, { color: colors.ink }]}>{ward.name}</Text>
                          {ward.ward_number && (
                            <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>{t('citizen.subscriptions.wardNumber', { number: ward.ward_number })}</Text>
                          )}
                        </View>
                        <Switch
                          value={isSubscribed}
                          onValueChange={() => !isToggling && toggleSub(ward.id, isSubscribed)}
                          disabled={isToggling}
                          trackColor={{ false: colors.border, true: colors.primary }}
                          thumbColor={colors.surface}
                          accessibilityLabel={t('citizen.subscriptions.switchLabel', { ward: ward.name })}
                        />
                      </View>
                    );
                  }}
                />
              )}
            </View>
          );
        }}
        ListEmptyComponent={
          <EmptyState
            icon="pin"
            title={t('citizen.subscriptions.emptyTitle')}
            message={t('citizen.subscriptions.emptyMessage')}
          />
        }
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

/** One level's children, loaded when it opens: a spinner, a retry, or the rows. */
function LevelChildren({ query, renderChild }) {
  const theme = useTheme();
  if (query.isPending) {
    return <ActivityIndicator style={styles.levelLoading} color={theme.colors.primary} />;
  }
  if (query.error) return <ErrorState error={query.error} onRetry={() => query.refetch()} compact />;
  return (query.data ?? []).map(renderChild);
}

/** The talukas of an opened district, each opening into its wards. */
function DistrictTalukas({ districtId, expanded, onToggleExpand, renderWard }) {
  const theme = useTheme();
  const { colors } = theme;
  const talukas = useTalukas(districtId);
  return (
    <LevelChildren
      query={talukas}
      renderChild={(taluka) => {
        const isTalukaOpen = Boolean(expanded[`t-${taluka.id}`]);
        return (
          <View key={taluka.id}>
            <Pressable
              style={({ pressed }) => [
                styles.talukaRow,
                { borderTopColor: colors.divider },
                pressed && { backgroundColor: colors['surface-alt'] },
              ]}
              onPress={() => onToggleExpand(`t-${taluka.id}`)}
              accessibilityRole="button"
              accessibilityState={{ expanded: isTalukaOpen }}
              accessibilityLabel={taluka.name}
            >
              <Icon name={isTalukaOpen ? 'chevron-down' : 'chevron-right'} size={16} color={colors['ink-subtle']} />
              <Text style={[theme.type.label, theme.fonts.semibold, styles.flex, { color: colors.ink }]}>
                {taluka.name}
              </Text>
            </Pressable>
            {isTalukaOpen && <TalukaWards talukaId={taluka.id} renderWard={renderWard} />}
          </View>
        );
      }}
    />
  );
}

function TalukaWards({ talukaId, renderWard }) {
  const wards = useWards(talukaId);
  return <LevelChildren query={wards} renderChild={renderWard} />;
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  levelLoading: { paddingVertical: 16 },
  flex: { flex: 1 },
  listContent: { paddingHorizontal: 16, paddingBottom: 24 },
  intro: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, marginBottom: 12 },
  districtBlock: { marginBottom: 10, overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth },
  districtRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, minHeight: 56 },
  talukaRow: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    paddingLeft: 24, paddingRight: 14, minHeight: 52,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  wardRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingLeft: 40, paddingRight: 14, paddingVertical: 8, minHeight: 56,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
