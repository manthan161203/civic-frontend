/**
 * The citizen home (Civic Seva 2.0): a brand header with the citizen's name, search and alerts,
 * their ward-health ring, quick actions, the newest announcement, the most upvoted issues
 * around their home, and then their own issues and the ones they follow.
 *
 * Alerts, announcements and the assistant have no tab of their own, so this screen is their
 * way in (the bell, the announcement card and the "News" and "Ask" actions).
 *
 * Loading, paging, search and the rate/close actions live in `useHomeFeed`; the SOS flow in
 * `useSosReport`; the extra blocks in `home.queries.ts`; the cards in
 * `src/features/issues/home/` and `src/components/ui/`.
 */

import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import type { IssueResponse } from '@civic/api-types';
import { formatDate } from '@civic/domain';

import AppList from '../../src/components/AppList';
import CitizenProfileModal from '../../src/components/CitizenProfileModal';
import ErrorState, { EmptyState } from '../../src/components/ErrorState';
import { IssueListSkeleton } from '../../src/components/Skeleton';
import { buildInitials } from '../../src/components/ui/Avatar';
import Icon, { type IconName } from '../../src/components/ui/Icon';
import IconButton from '../../src/components/ui/IconButton';
import IconTile, { type TileTone } from '../../src/components/ui/IconTile';
import IssueCard from '../../src/components/ui/IssueCard';
import ScreenHeader from '../../src/components/ui/ScreenHeader';
import SegmentedControl from '../../src/components/ui/SegmentedControl';
import FeedFilters from '../../src/features/issues/home/FeedFilters';
import { useLatestAnnouncement, useTrendingNearby } from '../../src/features/issues/home/home.queries';
import ResolvedIssueActions from '../../src/features/issues/home/ResolvedIssueActions';
import { DEFAULT_FEED_FILTERS, useHomeFeed } from '../../src/features/issues/home/useHomeFeed';
import { useSosReport } from '../../src/features/issues/home/useSosReport';
import WardHealthCard from '../../src/features/issues/home/WardHealthCard';
import { profileApi } from '../../src/features/profile/profile.api';
import { useNetworkStatus } from '../../src/hooks/useNetworkStatus';
import { haptics } from '../../src/lib/haptics';
import { useStatusBarStyle } from '../../src/lib/useStatusBarStyle';
import { useAuthStore } from '../../src/store/authStore';
import { useNotificationStore } from '../../src/store/notificationStore';
import { useTheme, withAlpha } from '../../src/theme';
import { useLocaleTag, useT, type Translate } from '@/i18n';

type FeedTab = 'mine' | 'following';

const MORNING_ENDS_HOUR = 12;
const AFTERNOON_ENDS_HOUR = 17;
const RING_CARD_OVERLAP = 52;
const GLASS_ALPHA = 0.18;
const CHIP_ALPHA = 0.14;
const QUICK_TILE_SIZE = 54;
const MAX_BADGE = 99;
const GRADIENT_START = { x: 0, y: 0 };
const GRADIENT_END = { x: 1, y: 1 };

function greetingFor(date: Date, t: Translate): string {
  const hour = date.getHours();
  if (hour < MORNING_ENDS_HOUR) return t('citizen.home.greetingMorning');
  if (hour < AFTERNOON_ENDS_HOUR) return t('citizen.home.greetingAfternoon');
  return t('citizen.home.greetingEvening');
}

interface QuickAction {
  key: string;
  label: string;
  accessibilityLabel: string;
  icon: IconName;
  tone: TileTone | 'report';
  badgeCount?: number;
  onPress: () => void;
}

export default function HomeScreen() {
  const router = useRouter();
  const { user, updateUser } = useAuthStore();
  const { unreadCount, announcementBadge } = useNotificationStore();
  const theme = useTheme();
  const t = useT();
  const localeTag = useLocaleTag();
  const { colors } = theme;
  const { isOffline } = useNetworkStatus();
  const feed = useHomeFeed(user?.ward);
  const sos = useSosReport(user, feed.reload);
  const latestAnnouncement = useLatestAnnouncement();
  const trending = useTrendingNearby(user?.latitude, user?.longitude);
  useStatusBarStyle('light');

  const [tab, setTab] = useState<FeedTab>('mine');
  const [searchText, setSearchText] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  // The search belongs to the person who typed it: signing out (or in as someone else) while
  // this screen stays mounted closes it and empties it (B86).
  const [searchOwnerId, setSearchOwnerId] = useState(user?.id);
  if (searchOwnerId !== user?.id) {
    setSearchOwnerId(user?.id);
    setSearchText('');
    setIsSearchOpen(false);
  }
  const [isProfileModalVisible, setIsProfileModalVisible] = useState(false);

  // A citizen with no name or home ward is asked for them before anything else.
  useEffect(() => {
    if (user) setIsProfileModalVisible(!user.name || !user.ward_id);
  }, [user]);

  const completeProfile = async () => {
    setIsProfileModalVisible(false);
    try {
      updateUser(await profileApi.getMyProfile());
    } catch {
      // The modal is already closed; the next load refreshes the user anyway.
    }
  };

  const clearSearch = () => {
    setSearchText('');
    feed.reload();
  };

  const toggleSearch = () => {
    haptics.selection();
    if (isSearchOpen && (searchText || feed.isSearchResult)) clearSearch();
    setIsSearchOpen((isOpen) => !isOpen);
  };

  const openReport = () => {
    haptics.press();
    router.push('/(citizen)/report');
  };

  const refresh = () => {
    void latestAnnouncement.refetch();
    void trending.refetch();
    return feed.refresh();
  };

  // Search results are the list itself, whichever tab was chosen before.
  const isMine = tab === 'mine' || feed.isSearchResult;
  // While searching, the results sit straight under the search box: the ward card, quick
  // actions, announcement and Trending step aside until the search is cleared.
  const isSearching = isSearchOpen && (searchText.trim().length > 0 || feed.isSearchResult);
  // A filtered empty list is not "nothing reported": it says so and offers to clear.
  // Sort is left out: it never empties the list.
  const hasFilters = Boolean(feed.filters.status || feed.filters.priority);
  const announcement = latestAnnouncement.data ?? null;
  const trendingIssues = trending.data ?? [];

  const quickActions: QuickAction[] = [
    {
      key: 'report',
      label: t('nav.citizenTabs.report'),
      accessibilityLabel: t('nav.citizenTabs.reportAccessibility'),
      icon: 'camera',
      tone: 'report',
      onPress: openReport,
    },
    {
      key: 'map',
      label: t('citizen.home.nearbyAction'),
      accessibilityLabel: t('citizen.home.nearbyActionLabel'),
      icon: 'map',
      tone: 'primary',
      onPress: () => router.push('/(citizen)/map'),
    },
    {
      key: 'announcements',
      label: t('citizen.home.newsAction'),
      accessibilityLabel: t('nav.screens.announcements'),
      icon: 'megaphone',
      tone: 'saffron',
      badgeCount: announcementBadge,
      onPress: () => router.push('/(citizen)/announcements'),
    },
    {
      key: 'chat',
      label: t('citizen.home.askAction'),
      accessibilityLabel: t('citizen.home.askActionLabel'),
      icon: 'bot',
      tone: 'accent',
      onPress: () => router.push('/(citizen)/chat'),
    },
  ];

  const renderBadge = (count: number) =>
    count > 0 ? (
      <View style={[styles.badge, { backgroundColor: colors.saffron, borderRadius: theme.radius.full }]}>
        <Text style={[theme.fonts.extrabold, styles.badgeText, { color: colors['on-saffron'] }]}>
          {count > MAX_BADGE ? `${MAX_BADGE}+` : count}
        </Text>
      </View>
    ) : null;

  const header = (
    <View>
      <ScreenHeader
        variant="brand"
        eyebrow={greetingFor(new Date(), t)}
        title={user?.name || t('citizen.home.welcome')}
        overlap={feed.wardHealth && !isSearching ? RING_CARD_OVERLAP : 0}
        leading={
          <View
            style={[styles.initials, { backgroundColor: withAlpha(colors['on-primary'], GLASS_ALPHA), borderRadius: theme.radius.sm + 2 }]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            <Text style={[theme.type.body, theme.fonts.extrabold, { color: colors['on-primary'] }]}>{buildInitials(user?.name)}</Text>
          </View>
        }
        right={
          <>
            <IconButton
              icon={isSearchOpen ? 'close' : 'search'}
              variant="glass"
              size={42}
              accessibilityLabel={isSearchOpen ? t('citizen.home.closeSearch') : t('common.actions.search')}
              onPress={toggleSearch}
            />
            <IconButton
              icon="bell"
              variant="glass"
              size={42}
              accessibilityLabel={t('citizen.notifications.title')}
              badgeCount={unreadCount}
              onPress={() => router.push('/(citizen)/notifications')}
            />
          </>
        }
      >
        {user?.ward ? (
          <View
            style={[styles.wardChip, { backgroundColor: withAlpha(colors['on-primary'], CHIP_ALPHA), borderRadius: theme.radius.full }]}
            accessible
            accessibilityLabel={t('citizen.home.wardChipLabel', { ward: user.ward })}
          >
            <Icon name="pin" size={14} color={colors['on-primary']} />
            <Text style={[theme.type.caption, theme.fonts.semibold, { color: colors['on-primary'] }]} numberOfLines={1}>
              {user.ward}
            </Text>
          </View>
        ) : null}
        {isSearchOpen ? (
          <View style={[styles.searchBox, { backgroundColor: colors.surface, borderRadius: theme.radius.full }]}>
            <Icon name="search" size={18} color={colors['ink-muted']} />
            <TextInput
              style={[theme.type.body, styles.searchInput, { color: colors.ink }]}
              placeholder={t('citizen.home.searchPlaceholder')}
              placeholderTextColor={colors['ink-subtle']}
              value={searchText}
              onChangeText={setSearchText}
              onSubmitEditing={() => feed.search(searchText)}
              returnKeyType="search"
              accessibilityLabel={t('citizen.home.searchLabel')}
              autoFocus
            />
            {searchText.length > 0 && (
              <Pressable onPress={clearSearch} hitSlop={12} accessibilityRole="button" accessibilityLabel={t('citizen.home.clearSearch')}>
                <Icon name="x-circle" size={20} color={colors['ink-muted']} />
              </Pressable>
            )}
          </View>
        ) : null}
      </ScreenHeader>

      {feed.wardHealth && !isSearching ? <WardHealthCard health={feed.wardHealth} style={styles.ringCard} /> : null}

      <View style={[styles.quickActions, isSearching && styles.hidden]}>
        {quickActions.map((action) => (
          <Pressable
            key={action.key}
            onPress={action.onPress}
            style={({ pressed }) => [styles.quickAction, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={
              action.badgeCount
                ? t('nav.tabBar.newCount', { label: action.accessibilityLabel, count: action.badgeCount })
                : action.accessibilityLabel
            }
          >
            <View>
              {action.tone === 'report' ? (
                <LinearGradient
                  colors={theme.saffronGradient}
                  start={GRADIENT_START}
                  end={GRADIENT_END}
                  style={[styles.reportTile, { borderRadius: theme.radius.md + 2 }]}
                >
                  <Icon name={action.icon} size={24} color={colors['on-saffron']} />
                </LinearGradient>
              ) : (
                <IconTile icon={action.icon} tone={action.tone} size={QUICK_TILE_SIZE} />
              )}
              {renderBadge(action.badgeCount ?? 0)}
            </View>
            <Text style={[theme.type.caption, theme.fonts.semibold, { color: colors.ink }]} numberOfLines={1}>
              {action.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {announcement && !isSearching ? (
        <Pressable
          onPress={() => router.push('/(citizen)/announcements')}
          style={({ pressed }) => [styles.announcement, { backgroundColor: colors.ink, borderRadius: theme.radius.md + 2 }, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={t('citizen.home.announcementLabel', { title: announcement.title, body: announcement.body })}
          accessibilityHint={t('citizen.home.announcementHint')}
        >
          <View style={[styles.announcementIcon, { backgroundColor: withAlpha(colors.saffron, 0.2), borderRadius: theme.radius.sm }]}>
            <Icon name="megaphone" size={18} color={colors.saffron} />
          </View>
          <View style={styles.flex}>
            <Text style={[theme.type.label, theme.fonts.bold, { color: colors.surface }]} numberOfLines={1}>
              {announcement.title}
            </Text>
            <Text style={[theme.type.caption, { color: withAlpha(colors.surface, 0.75) }]} numberOfLines={1}>
              {formatDate(announcement.created_at, localeTag)} · {announcement.body}
            </Text>
          </View>
          {announcementBadge > 0 ? (
            <View style={[styles.newPill, { backgroundColor: colors.saffron, borderRadius: theme.radius.full }]}>
              <Text style={[theme.type.caption, theme.fonts.bold, { color: colors['on-saffron'] }]}>{t('citizen.home.newBadge')}</Text>
            </View>
          ) : (
            <Icon name="chevron-right" size={18} color={withAlpha(colors.surface, 0.75)} />
          )}
        </Pressable>
      ) : null}

      {trendingIssues.length > 0 && !isSearching ? (
        <>
          <View style={styles.sectionHeader}>
            <Text style={[theme.type.heading, theme.fonts.extrabold, { color: colors.ink }]} accessibilityRole="header">
              {t('citizen.home.trendingTitle')}
            </Text>
            <Pressable
              onPress={() => router.push('/(citizen)/map')}
              style={styles.link}
              accessibilityRole="link"
              accessibilityLabel={t('citizen.home.seeMapLabel')}
            >
              <Text style={[theme.type.label, { color: colors.primary }]}>{t('citizen.home.seeMap')}</Text>
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.trending}>
            {trendingIssues.map((issue) => (
              <IssueCard key={issue.id} issue={issue} variant="tile" onPress={() => router.push(`/issue/${issue.id}`)} />
            ))}
          </ScrollView>
        </>
      ) : null}

      <View style={styles.sectionHeader}>
        <Text style={[theme.type.heading, theme.fonts.extrabold, { color: colors.ink }]} accessibilityRole="header">
          {feed.isSearchResult ? t('citizen.home.searchResultsTitle') : t('citizen.home.yourReportsTitle')}
        </Text>
      </View>
      {feed.isSearchResult ? null : (
        <SegmentedControl
          segments={[
            { key: 'mine', label: t('citizen.home.mineTab') },
            {
              key: 'following',
              label: feed.following.length
                ? t('citizen.home.followingTabCount', { count: feed.following.length })
                : t('citizen.home.followingTab'),
            },
          ]}
          value={tab}
          onChange={setTab}
          style={styles.segments}
          accessibilityLabel={t('citizen.home.tabsLabel')}
        />
      )}
      {isMine && !feed.isSearchResult && <FeedFilters filters={feed.filters} onChange={feed.changeFilters} />}
    </View>
  );

  const renderIssue = ({ item }: { item: IssueResponse }) => (
    <View>
      <IssueCard issue={item} onPress={() => router.push(`/issue/${item.id}`)} />
      {isMine && !feed.isSearchResult && item.status === 'resolved' && (
        <ResolvedIssueActions issue={item} onRate={feed.rate} onClose={feed.close} />
      )}
    </View>
  );

  const renderEmpty = () => {
    if (feed.isLoading) return <IssueListSkeleton count={4} />;
    if (feed.error && isMine) return <ErrorState error={feed.error} onRetry={feed.retry} compact />;
    if (!isMine) {
      return (
        <EmptyState
          icon="bookmark"
          title={t('citizen.home.followingEmptyTitle')}
          message={t('citizen.home.followingEmptyMessage')}
          isCompact
        />
      );
    }
    if (hasFilters) {
      return (
        <EmptyState
          icon="sliders"
          title={t('citizen.home.filteredEmptyTitle')}
          message={t('citizen.home.filteredEmptyMessage')}
          action={{ label: t('citizen.home.clearFilters'), onPress: () => feed.changeFilters(DEFAULT_FEED_FILTERS) }}
          isCompact
        />
      );
    }
    return (
      <EmptyState
        icon={feed.isSearchResult ? 'search' : 'file-text'}
        title={feed.isSearchResult ? t('citizen.home.searchEmptyTitle') : t('citizen.home.mineEmptyTitle')}
        message={feed.isSearchResult ? t('citizen.home.searchEmptyMessage') : t('citizen.home.mineEmptyMessage')}
        action={{ label: t('nav.citizenTabs.reportAccessibility'), onPress: openReport }}
        isCompact
      />
    );
  };

  const listData = feed.isLoading || (feed.error && isMine) ? [] : isMine ? feed.issues : feed.following;

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <AppList
        data={listData}
        keyExtractor={(issue) => issue.id}
        renderItem={renderIssue}
        ListHeaderComponent={header}
        ListEmptyComponent={renderEmpty()}
        refreshControl={<RefreshControl refreshing={feed.isRefreshing} onRefresh={refresh} tintColor={colors.primary} />}
        onEndReached={() => isMine && feed.loadMore()}
        onEndReachedThreshold={0.4}
        ListFooterComponent={
          feed.isLoadingMore ? <ActivityIndicator style={styles.footerSpinner} color={colors.primary} /> : undefined
        }
        // Clears the SOS button. FlashList takes only padding here, not flexGrow.
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
      />

      <Pressable
        style={({ pressed }) => [
          styles.sosButton,
          { backgroundColor: colors.danger, borderColor: colors['danger-soft'], borderRadius: theme.radius.full },
          theme.elevation[3],
          (isOffline || pressed) && styles.dimmed,
        ]}
        onPress={sos.confirmAndSend}
        disabled={sos.isSending || isOffline}
        accessibilityRole="button"
        accessibilityLabel={t('citizen.home.sosLabel')}
        // An SOS that silently fails is the worst outcome, so the control says when it cannot work.
        accessibilityHint={isOffline ? t('citizen.home.sosOfflineHint') : undefined}
      >
        {sos.isSending ? (
          <ActivityIndicator color={colors['on-solid']} size="small" />
        ) : (
          <Text style={[theme.type.label, theme.fonts.extrabold, styles.sosText, { color: colors['on-solid'] }]}>{t('citizen.home.sosButton')}</Text>
        )}
      </Pressable>

      <CitizenProfileModal
        visible={isProfileModalVisible}
        user={user}
        onComplete={completeProfile}
        onCancel={() => setIsProfileModalVisible(false)}
      />
    </View>
  );
}

const SOS_SIZE = 56;

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1, minWidth: 0 },
  pressed: { opacity: 0.8 },
  initials: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  wardChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginTop: 16,
    paddingHorizontal: 12,
    paddingVertical: 7,
    maxWidth: '100%',
  },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, paddingHorizontal: 14, marginTop: 14 },
  searchInput: { flex: 1 },
  ringCard: { marginTop: -RING_CARD_OVERLAP, marginHorizontal: 16 },
  hidden: { display: 'none' },
  quickActions: { flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingTop: 16 },
  quickAction: { flex: 1, alignItems: 'center', gap: 6, minHeight: 48 },
  reportTile: { width: QUICK_TILE_SIZE, height: QUICK_TILE_SIZE, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    top: -4,
    right: -6,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontSize: 10, lineHeight: 12 },
  announcement: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
    marginTop: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    minHeight: 56,
  },
  announcementIcon: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  newPill: { paddingHorizontal: 10, paddingVertical: 3 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  link: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 4 },
  trending: { gap: 12, paddingHorizontal: 16, paddingBottom: 4 },
  segments: { marginHorizontal: 16 },
  listContent: { paddingBottom: SOS_SIZE + 40 },
  footerSpinner: { paddingVertical: 16 },
  sosButton: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    width: SOS_SIZE,
    height: SOS_SIZE,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sosText: { letterSpacing: 1 },
  dimmed: { opacity: 0.5 },
});
