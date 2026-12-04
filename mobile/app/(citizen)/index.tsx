/**
 * The citizen home feed: their own issues and the ones they follow, the ward
 * health banner, search, and the report and SOS buttons.
 *
 * Loading, paging, search and the rate/close actions live in `useHomeFeed`;
 * the SOS flow in `useSosReport`; the banner and filters in
 * `src/features/issues/home/`.
 */

import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import AppList from '../../src/components/AppList';
import { useRouter } from 'expo-router';
import Ionicons from '@react-native-vector-icons/ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IssueResponse } from '@civic/api-types';

import CitizenProfileModal from '../../src/components/CitizenProfileModal';
import ErrorState, { EmptyState } from '../../src/components/ErrorState';
import { IssueListSkeleton } from '../../src/components/Skeleton';
import FeedFilters from '../../src/features/issues/home/FeedFilters';
import IssueCard from '../../src/features/issues/home/IssueCard';
import ResolvedIssueActions from '../../src/features/issues/home/ResolvedIssueActions';
import { DEFAULT_FEED_FILTERS, useHomeFeed } from '../../src/features/issues/home/useHomeFeed';
import { useSosReport } from '../../src/features/issues/home/useSosReport';
import WardHealthBanner from '../../src/features/issues/home/WardHealthBanner';
import { profileApi } from '../../src/features/profile/profile.api';
import { useNetworkStatus } from '../../src/hooks/useNetworkStatus';
import { haptics } from '../../src/lib/haptics';
import { useAuthStore } from '../../src/store/authStore';
import { useTheme } from '../../src/theme';

type FeedTab = 'mine' | 'following';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, updateUser } = useAuthStore();
  const theme = useTheme();
  const { isOffline } = useNetworkStatus();
  const feed = useHomeFeed(user?.ward);
  const sos = useSosReport(user, feed.reload);

  const [tab, setTab] = useState<FeedTab>('mine');
  const [searchText, setSearchText] = useState('');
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

  const openReport = () => {
    haptics.press();
    router.push('/(citizen)/report');
  };

  const isMine = tab === 'mine';
  // A filtered empty list is not "nothing reported": it says so and offers to clear.
  // Sort is left out: it never empties the list.
  const hasFilters = Boolean(feed.filters.status || feed.filters.priority);

  const renderIssue = ({ item }: { item: IssueResponse }) => (
    <View>
      <IssueCard issue={item} onPress={() => router.push(`/issue/${item.id}`)} />
      {isMine && item.status === 'resolved' && (
        <ResolvedIssueActions issue={item} onRate={feed.rate} onClose={feed.close} />
      )}
    </View>
  );

  const renderBody = () => {
    if (feed.isLoading) return <IssueListSkeleton count={4} />;
    if (feed.error && isMine) return <ErrorState error={feed.error} onRetry={feed.retry} />;

    return (
      <AppList
        data={isMine ? feed.issues : feed.following}
        keyExtractor={(issue) => issue.id}
        renderItem={renderIssue}
        refreshControl={
          <RefreshControl refreshing={feed.isRefreshing} onRefresh={feed.refresh} tintColor={theme.colors.primary} />
        }
        onEndReached={() => isMine && feed.loadMore()}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          isMine ? (
            hasFilters ? (
              <EmptyState
                icon="options-outline"
                title="No issues match these filters"
                message="Try another status or priority."
                action={{ label: 'Clear filters', onPress: () => feed.changeFilters(DEFAULT_FEED_FILTERS) }}
              />
            ) : (
              <EmptyState
                icon="document-text-outline"
                title={feed.isSearchResult ? 'No matches' : 'Nothing reported yet'}
                message={
                  feed.isSearchResult
                    ? 'Try a different word, or clear the search.'
                    : 'Spotted a pothole, a broken light, uncollected waste? Report it and track what happens.'
                }
                action={{ label: 'Report an issue', onPress: openReport }}
              />
            )
          ) : (
            <EmptyState
              icon="bookmark-outline"
              title="Not following anything"
              message="When you report something that already exists, you can follow the original instead of filing a duplicate."
            />
          )
        }
        ListFooterComponent={
          feed.isLoadingMore ? <ActivityIndicator style={styles.footerSpinner} color={theme.colors.primary} /> : undefined
        }
        // Clears the buttons and the home indicator.
        // FlashList takes only padding here, not flexGrow.
        contentContainerStyle={{ paddingBottom: 96 + insets.bottom }}
        keyboardShouldPersistTaps="handled"
      />
    );
  };

  const tabs: { key: FeedTab; label: string }[] = [
    { key: 'mine', label: 'My issues' },
    { key: 'following', label: `Following${feed.following.length ? ` (${feed.following.length})` : ''}` },
  ];

  return (
    // No top inset: the navigation header above this screen is already inset.
    <View style={[styles.container, { backgroundColor: theme.colors.canvas }]}>
      <View style={[styles.searchRow, { backgroundColor: theme.colors.surface }]}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: theme.colors['surface-alt'], borderColor: theme.colors.border, borderRadius: theme.radius.full },
          ]}
        >
          <Ionicons name="search" size={18} color={theme.colors['ink-muted']} />
          <TextInput
            style={[theme.type.body, styles.searchInput, { color: theme.colors.ink }]}
            placeholder="Search issues…"
            placeholderTextColor={theme.colors['ink-subtle']}
            value={searchText}
            onChangeText={setSearchText}
            onSubmitEditing={() => feed.search(searchText)}
            returnKeyType="search"
            accessibilityLabel="Search issues"
          />
          {searchText.length > 0 && (
            <Pressable onPress={clearSearch} hitSlop={12} accessibilityRole="button" accessibilityLabel="Clear search">
              <Ionicons name="close-circle" size={20} color={theme.colors['ink-muted']} />
            </Pressable>
          )}
        </View>
      </View>

      <WardHealthBanner health={feed.wardHealth} />

      <View
        style={[styles.tabs, { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.divider }]}
        accessibilityRole="tablist"
      >
        {tabs.map(({ key, label }) => {
          const isSelected = tab === key;
          return (
            <Pressable
              key={key}
              style={[styles.tab, { borderBottomColor: isSelected ? theme.colors.primary : 'transparent' }]}
              onPress={() => {
                haptics.selection();
                setTab(key);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: isSelected }}
            >
              <Text style={[theme.type.label, { color: isSelected ? theme.colors.primary : theme.colors['ink-muted'] }]}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {isMine && <FeedFilters filters={feed.filters} onChange={feed.changeFilters} />}

      {renderBody()}

      <Pressable
        style={[
          styles.floating,
          styles.reportButton,
          { bottom: FLOATING_OFFSET + insets.bottom, backgroundColor: theme.colors.primary },
          theme.elevation[3],
        ]}
        onPress={openReport}
        accessibilityRole="button"
        accessibilityLabel="Report an issue"
      >
        <Ionicons name="add" size={28} color={theme.colors['on-primary']} />
      </Pressable>

      <Pressable
        style={[
          styles.floating,
          styles.sosButton,
          {
            bottom: FLOATING_OFFSET + insets.bottom,
            backgroundColor: theme.colors.danger,
            borderColor: theme.colors['danger-soft'],
          },
          theme.elevation[3],
          isOffline && styles.dimmed,
        ]}
        onPress={sos.confirmAndSend}
        disabled={sos.isSending || isOffline}
        accessibilityRole="button"
        accessibilityLabel="Send emergency SOS"
        // An SOS that silently fails is the worst outcome, so the control says when it cannot work.
        accessibilityHint={isOffline ? 'Unavailable while offline' : undefined}
      >
        {sos.isSending ? (
          <ActivityIndicator color={theme.colors['on-solid']} size="small" />
        ) : (
          <Text style={[styles.sosText, { color: theme.colors['on-solid'] }]}>SOS</Text>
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

const FLOATING_OFFSET = 24;
const FLOATING_SIZE = 56;

const styles = StyleSheet.create({
  container: { flex: 1 },
  searchRow: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, height: 48, paddingHorizontal: 14, borderWidth: 1 },
  searchInput: { flex: 1 },
  tabs: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2 },
  footerSpinner: { paddingVertical: 16 },
  floating: {
    position: 'absolute',
    width: FLOATING_SIZE,
    height: FLOATING_SIZE,
    borderRadius: FLOATING_SIZE / 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  reportButton: { right: 20 },
  sosButton: { left: 20, borderWidth: 2 },
  sosText: { fontSize: 14, fontWeight: '900', letterSpacing: 1 },
  dimmed: { opacity: 0.5 },
});
