import { useCallback, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AppImage from '../../src/components/AppImage';
import Ionicons from '@react-native-vector-icons/ionicons';
import { useFocusEffect, useRouter } from 'expo-router';
import { getImageUrl } from '@civic/domain';

import { BASE_URL } from '../../src/api/client';
import { workerComplaintsApi } from '../../src/features/workers/workerComplaints.api';
import { issueFeedbackApi } from '../../src/features/issues/feedback/issueFeedback.api';
import { rewardsApi } from '../../src/features/rewards/rewards.api';
import { profileApi } from '../../src/features/profile/profile.api';
import ComplaintsTab from '../../src/features/profile/ComplaintsTab';
import ChangePhoneModal from '../../src/features/profile/ChangePhoneModal';
import EditProfileModal from '../../src/features/profile/EditProfileModal';
import HomeLocationModal from '../../src/features/profile/HomeLocationModal';
import MenuItem from '../../src/features/profile/MenuItem';
import SurveysTab from '../../src/features/profile/SurveysTab';
import { confirm, notify, notifyError } from '../../src/lib/notify';
import { useAuthStore } from '../../src/store/authStore';

const TABS = [
  { key: 'profile', label: 'Profile' },
  { key: 'complaints', label: 'Complaints' },
  { key: 'surveys', label: 'Surveys' },
];

/**
 * The citizen's own profile: photo, points, home location, their complaints
 * and surveys, and account actions. The edits open in their own sheets
 * (`src/features/profile`).
 */
export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout, updateUser } = useAuthStore();
  const [activeTab, setActiveTab] = useState('profile');
  const [rewards, setRewards] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [isLoadingComplaints, setIsLoadingComplaints] = useState(false);
  const [surveys, setSurveys] = useState([]);
  const [isLoadingSurveys, setIsLoadingSurveys] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isEditingHome, setIsEditingHome] = useState(false);
  const [isChangingPhone, setIsChangingPhone] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const loadRewards = useCallback(() => {
    rewardsApi
      .getMine()
      .then(setRewards)
      .catch(() => {});
  }, []);

  useFocusEffect(loadRewards);

  useEffect(() => {
    if (activeTab === 'complaints') {
      setIsLoadingComplaints(true);
      workerComplaintsApi
        .listMine()
        .then((page) => setComplaints(page.items))
        .catch(() => {})
        .finally(() => setIsLoadingComplaints(false));
    } else if (activeTab === 'surveys') {
      setIsLoadingSurveys(true);
      issueFeedbackApi
        .listMySurveys()
        .then((page) => setSurveys(page.items))
        .catch(() => {})
        .finally(() => setIsLoadingSurveys(false));
    }
  }, [activeTab]);

  /*
   * Signing out discards the offline queue's link to this account, so it asks
   * first rather than happening on a stray tap.
   */
  const signOut = async () => {
    const isConfirmed = await confirm({
      title: 'Sign out?',
      message: 'Anything still waiting to send will stay on this device until you sign in again.',
      confirmLabel: 'Sign out',
      destructive: true,
    });
    if (isConfirmed) logout();
  };

  const exportMyData = async () => {
    const isConfirmed = await confirm({
      title: 'Download your data?',
      message: 'Exports your profile, reports, notifications and rewards as JSON.',
      confirmLabel: 'Export',
    });
    if (!isConfirmed) return;
    setIsExporting(true);
    try {
      const exported = await profileApi.exportMyData();
      const counts = [
        [exported.issues_reported?.length || 0, 'report'],
        [exported.notifications?.length || 0, 'notification'],
        [exported.reward_transactions?.length || 0, 'transaction'],
        [exported.badges_earned?.length || 0, 'badge'],
      ]
        .filter(([count]) => count > 0)
        .map(([count, noun]) => `${count} ${noun}${count === 1 ? '' : 's'}`);
      notify.success(counts.length ? `Exported ${counts.join(', ')}.` : 'Export ready — nothing recorded yet.', 6000);
    } catch (error) {
      notifyError(error, 'Could not export your data. Try again later.');
    } finally {
      setIsExporting(false);
    }
  };

  /**
   * The most destructive action in the app, so it asks twice: once for intent,
   * once naming what is lost.
   */
  const deleteMyAccount = async () => {
    const isIntended = await confirm({
      title: 'Delete your account?',
      message:
        'Your name, phone number, email, photo, comments and rewards are erased permanently. Reports you filed stay, without your name, so the work on them can finish. This cannot be undone.',
      confirmLabel: 'Continue',
      destructive: true,
    });
    if (!isIntended) return;
    const isCertain = await confirm({
      title: 'Delete permanently?',
      message: 'Last chance — there is no way to restore this account or anything in it.',
      confirmLabel: 'Delete my account',
      cancelLabel: 'Keep my account',
      destructive: true,
    });
    if (!isCertain) return;
    try {
      await profileApi.deleteMyAccount();
      await logout();
    } catch (error) {
      notifyError(error, 'Could not delete your account. Try again, or contact support.');
    }
  };

  if (!user) return null;
  const photoUrl = getImageUrl(user.profile_photo_url, BASE_URL);
  const hasHome = user.latitude != null && user.longitude != null;

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.avatar}
            onPress={() => setIsEditingProfile(true)}
            accessibilityRole="button"
            accessibilityLabel="Edit profile and photo"
          >
            {photoUrl ? (
              <AppImage source={{ uri: photoUrl }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarText}>{user.name?.charAt(0)?.toUpperCase() || '?'}</Text>
            )}
            <View style={styles.cameraIcon}>
              <Ionicons name="camera" size={16} color="#fff" />
            </View>
          </TouchableOpacity>
          <Text style={styles.name}>{user.name || 'Civic User'}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>{user.role || 'citizen'}</Text>
          </View>
        </View>

        {rewards && (
          <View style={styles.rewardsCard}>
            <View style={styles.rewardItem}>
              <Text style={styles.rewardValue}>{rewards.total_points || 0}</Text>
              <Text style={styles.rewardLabel}>Points</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.rewardItem}>
              <Text style={styles.rewardValue}>#{rewards.rank || '—'}</Text>
              <Text style={styles.rewardLabel}>Rank</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.rewardItem}>
              <Text style={styles.rewardValue}>{rewards.badges?.length || 0}</Text>
              <Text style={styles.rewardLabel}>Badges</Text>
            </View>
          </View>
        )}

        <View style={styles.homeCard}>
          <View style={styles.homeCardLeft}>
            <Ionicons name="home" size={20} color={hasHome ? '#1a56db' : '#9ca3af'} />
            <View style={styles.flex}>
              <Text style={styles.homeCardTitle}>Home Location</Text>
              {hasHome ? (
                <Text style={styles.homeCardValue}>
                  {user.ward ? `${user.ward}\n` : ''}
                  {user.latitude.toFixed(5)}, {user.longitude.toFixed(5)}
                </Text>
              ) : (
                <Text style={styles.homeCardEmpty}>Not set — tap to add</Text>
              )}
            </View>
          </View>
          <TouchableOpacity style={styles.homeEditButton} onPress={() => setIsEditingHome(true)} accessibilityRole="button">
            <Ionicons name={hasHome ? 'pencil' : 'add'} size={16} color="#1a56db" />
            <Text style={styles.homeEditButtonText}>{hasHome ? 'Edit' : 'Set'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.tabBar}>
          {TABS.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[styles.tabButton, activeTab === tab.key && styles.tabButtonActive]}
              onPress={() => setActiveTab(tab.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeTab === tab.key }}
            >
              <Text style={[styles.tabButtonText, activeTab === tab.key && styles.tabButtonTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {activeTab === 'complaints' && (
          <View style={styles.tabContent}>
            <ComplaintsTab complaints={complaints} isLoading={isLoadingComplaints} />
          </View>
        )}

        {activeTab === 'surveys' && (
          <View style={styles.tabContent}>
            <SurveysTab surveys={surveys} isLoading={isLoadingSurveys} />
          </View>
        )}

        {activeTab === 'profile' && (
          <View>
            <View style={styles.menu}>
              <MenuItem icon="trophy-outline" label="Leaderboard & Badges" onPress={() => router.push('/(citizen)/leaderboard')} />
              <MenuItem icon="chatbubble-ellipses-outline" label="AI Assistant" onPress={() => router.push('/(citizen)/chat')} />
              <MenuItem icon="notifications-outline" label="Ward Subscriptions" onPress={() => router.push('/(citizen)/subscriptions')} />
              <MenuItem
                icon="download-outline"
                label={isExporting ? 'Preparing your data…' : 'Download My Data'}
                onPress={exportMyData}
                isBusy={isExporting}
              />
              <MenuItem icon="person-outline" label="Edit Profile" onPress={() => setIsEditingProfile(true)} />
            </View>

            <View style={[styles.menu, styles.menuGap]}>
              <MenuItem icon="log-out-outline" label="Logout" onPress={signOut} isDanger />
              <MenuItem icon="trash-outline" label="Delete Account" onPress={deleteMyAccount} isDanger />
            </View>

            <Text style={styles.version}>Civic v1.0.0</Text>
          </View>
        )}

        <EditProfileModal
          user={user}
          isVisible={isEditingProfile}
          onClose={() => setIsEditingProfile(false)}
          onSaved={updateUser}
          onChangePhone={() => setIsChangingPhone(true)}
        />
        <ChangePhoneModal
          currentPhone={user.phone}
          isVisible={isChangingPhone}
          onClose={() => setIsChangingPhone(false)}
          onChanged={logout}
        />
        <HomeLocationModal
          user={user}
          isVisible={isEditingHome}
          onClose={() => setIsEditingHome(false)}
          onSaved={updateUser}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: { alignItems: 'center', backgroundColor: '#1a56db', paddingTop: 32, paddingBottom: 28, gap: 6 },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  avatarText: { fontSize: 30, fontWeight: '800', color: '#fff' },
  avatarImage: { width: 72, height: 72, borderRadius: 36 },
  cameraIcon: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#1a56db',
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  name: { fontSize: 20, fontWeight: '700', color: '#fff' },
  roleBadge: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 12, paddingVertical: 3, borderRadius: 12, marginTop: 4 },
  roleText: { fontSize: 12, color: '#fff', fontWeight: '600', textTransform: 'capitalize' },
  rewardsCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    margin: 16,
    borderRadius: 12,
    paddingVertical: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  rewardItem: { flex: 1, alignItems: 'center' },
  rewardValue: { fontSize: 22, fontWeight: '800', color: '#1a56db' },
  rewardLabel: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  divider: { width: 1, backgroundColor: '#f3f4f6' },
  homeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 12,
    borderRadius: 12,
    padding: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  homeCardLeft: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, flex: 1 },
  homeCardTitle: { fontSize: 13, fontWeight: '600', color: '#374151', marginBottom: 2 },
  homeCardValue: { fontSize: 13, color: '#6b7280', lineHeight: 18 },
  homeCardEmpty: { fontSize: 13, color: '#9ca3af', fontStyle: 'italic' },
  homeEditButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#eff6ff',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  homeEditButtonText: { fontSize: 13, color: '#1a56db', fontWeight: '600' },
  tabBar: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 12, backgroundColor: '#f3f4f6', borderRadius: 12, padding: 4 },
  tabButton: { flex: 1, paddingVertical: 8, borderRadius: 9, alignItems: 'center' },
  tabButtonActive: {
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  tabButtonText: { fontSize: 13, fontWeight: '600', color: '#9ca3af' },
  tabButtonTextActive: { color: '#1a56db' },
  tabContent: { paddingHorizontal: 16, paddingBottom: 24 },
  menu: { backgroundColor: '#fff', borderRadius: 12, marginHorizontal: 16, overflow: 'hidden' },
  menuGap: { marginTop: 12 },
  version: { textAlign: 'center', color: '#9ca3af', fontSize: 12, marginTop: 24, marginBottom: 32 },
});
