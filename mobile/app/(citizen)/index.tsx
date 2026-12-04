/**
 * The citizen home feed: their own issues and the ones they follow, the ward
 * health banner, search, and the report and SOS buttons.
 *
 * Loading, paging, search and the rate/close actions live in `useHomeFeed`;
 * the SOS flow in `useSosReport`; the banner and filters in
 * `src/features/issues/home/`.
 */

import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AppList from '../../src/components/AppList';
import { useRouter } from 'expo-router';
import Ionicons from '@react-native-vector-icons/ionicons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IssueResponse } from '@civic/api-types';

import CitizenProfileModal from '../../src/components/CitizenProfileModal';
import IssueCard from '../../src/components/common/IssueCard';
import ErrorState, { EmptyState } from '../../src/components/ErrorState';
import { IssueListSkeleton } from '../../src/components/Skeleton';
import FeedFilters from '../../src/features/issues/home/FeedFilters';
import ResolvedIssueActions from '../../src/features/issues/home/ResolvedIssueActions';
import { useHomeFeed } from '../../src/features/issues/home/useHomeFeed';
import { useSosReport } from '../../src/features/issues/home/useSosReport';
import WardHealthBanner from '../../src/features/issues/home/WardHealthBanner';
import { profileApi } from '../../src/features/profile/profile.api';
import { useNetworkStatus } from '../../src/hooks/useNetworkStatus';
import { haptics } from '../../src/lib/haptics';
import { useAuthStore } from '../../src/store/authStore';
import { Colors, Radius, Shadow, Spacing, Typography } from '../../src/theme';

type FeedTab = 'mine' | 'following';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, updateUser } = useAuthStore();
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
        refreshControl={<RefreshControl refreshing={feed.isRefreshing} onRefresh={feed.refresh} tintColor={Colors.citizen} />}
        onEndReached={() => isMine && feed.loadMore()}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          isMine ? (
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
          ) : (
            <EmptyState
              icon="bookmark-outline"
              title="Not following anything"
              message="When you report something that already exists, you can follow the original instead of filing a duplicate."
            />
          )
        }
        ListFooterComponent={feed.isLoadingMore ? <ActivityIndicator style={styles.footerSpinner} color={Colors.citizen} /> : undefined}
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
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={Colors.textLight} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search issues…"
            placeholderTextColor={Colors.textLight}
            value={searchText}
            onChangeText={setSearchText}
            onSubmitEditing={() => feed.search(searchText)}
            returnKeyType="search"
            accessibilityLabel="Search issues"
          />
          {searchText.length > 0 && (
            <TouchableOpacity onPress={clearSearch} hitSlop={8} accessibilityRole="button" accessibilityLabel="Clear search">
              <Ionicons name="close" size={18} color={Colors.textLight} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <WardHealthBanner health={feed.wardHealth} />

      <View style={styles.tabs}>
        {tabs.map(({ key, label }) => {
          const isSelected = tab === key;
          return (
            <TouchableOpacity
              key={key}
              style={[styles.tab, isSelected && styles.tabSelected]}
              onPress={() => {
                haptics.selection();
                setTab(key);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: isSelected }}
            >
              <Text style={[styles.tabText, isSelected && styles.tabTextSelected]}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {isMine && <FeedFilters filters={feed.filters} onChange={feed.changeFilters} />}

      {renderBody()}

      <TouchableOpacity
        style={[styles.reportButton, { bottom: Spacing['2xl'] + insets.bottom }]}
        onPress={openReport}
        accessibilityRole="button"
        accessibilityLabel="Report an issue"
      >
        <Ionicons name="add" size={28} color={Colors.white} />
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.sosButton, { bottom: Spacing['2xl'] + insets.bottom }]}
        onPress={sos.confirmAndSend}
        disabled={sos.isSending || isOffline}
        accessibilityRole="button"
        accessibilityLabel="Send emergency SOS"
        // An SOS that silently fails is the worst outcome, so the control says when it cannot work.
        accessibilityHint={isOffline ? 'Unavailable while offline' : undefined}
      >
        {sos.isSending ? <ActivityIndicator color={Colors.white} size="small" /> : <Text style={styles.sosText}>SOS</Text>}
      </TouchableOpacity>

      <CitizenProfileModal
        visible={isProfileModalVisible}
        user={user}
        onComplete={completeProfile}
        onCancel={() => setIsProfileModalVisible(false)}
      />
    </View>
  );
}

const floatingButton = {
  position: 'absolute',
  width: 56,
  height: 56,
  borderRadius: 28,
  justifyContent: 'center',
  alignItems: 'center',
  ...Shadow.md,
} as const;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  searchRow: {
    backgroundColor: Colors.citizen,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    paddingTop: Spacing.sm,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: Radius.sm,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
    height: 44,
  },
  searchInput: { flex: 1, fontSize: Typography.base, color: Colors.textPrimary },
  tabs: { flexDirection: 'row', backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  tab: { flex: 1, paddingVertical: 11, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabSelected: { borderBottomColor: Colors.citizen },
  tabText: { fontSize: Typography.base, fontWeight: Typography.semibold, color: Colors.textMuted },
  tabTextSelected: { color: Colors.citizen },
  footerSpinner: { paddingVertical: Spacing.lg },
  reportButton: { ...floatingButton, right: Spacing.xl, backgroundColor: Colors.citizen },
  sosButton: { ...floatingButton, left: Spacing.xl, backgroundColor: '#dc2626', borderWidth: 2, borderColor: '#fca5a5' },
  sosText: { color: Colors.white, fontSize: 13, fontWeight: '900', letterSpacing: 1 },
});
