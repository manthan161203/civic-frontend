import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getImageUrl, getRoleLabel } from '@civic/domain';

import { BASE_URL } from '../../src/api/client';
import { workerComplaintsApi } from '../../src/features/workers/workerComplaints.api';
import { issueFeedbackApi } from '../../src/features/issues/feedback/issueFeedback.api';
import { rewardsApi } from '../../src/features/rewards/rewards.api';
import { profileApi } from '../../src/features/profile/profile.api';
import ComplaintsTab from '../../src/features/profile/ComplaintsTab';
import ChangePhoneModal from '../../src/features/profile/ChangePhoneModal';
import EditProfileModal from '../../src/features/profile/EditProfileModal';
import HomeLocationModal from '../../src/features/profile/HomeLocationModal';
import { saveMyDataFile } from '../../src/features/profile/myDataExport';
import SurveysTab from '../../src/features/profile/SurveysTab';
import Avatar from '../../src/components/ui/Avatar';
import BrandGradient from '../../src/components/ui/BrandGradient';
import Button from '../../src/components/ui/Button';
import Card from '../../src/components/ui/Card';
import Icon from '../../src/components/ui/Icon';
import ListRow from '../../src/components/ui/ListRow';
import Pill from '../../src/components/ui/Pill';
import SegmentedControl from '../../src/components/ui/SegmentedControl';
import { getAppVersionLabel } from '../../src/lib/appVersion';
import { confirm, notify, notifyError } from '../../src/lib/notify';
import { useStatusBarStyle } from '../../src/lib/useStatusBarStyle';
import { useAuthStore } from '../../src/store/authStore';
import { useTheme } from '../../src/theme';
import { useLanguage } from '@/i18n';

const TABS = [
  { key: 'profile', label: 'Profile' },
  { key: 'complaints', label: 'Complaints' },
  { key: 'surveys', label: 'Surveys' },
];

const BAND_HEIGHT = 150;
const CARD_OVERLAP = 96;
const AVATAR_SIZE = 84;

/**
 * The citizen's own profile: photo, points, home location, their complaints
 * and surveys, and account actions. The edits open in their own sheets
 * (`src/features/profile`).
 */
export default function ProfileScreen() {
  const language = useLanguage();
  const router = useRouter();
  const theme = useTheme();
  const { colors } = theme;
  const insets = useSafeAreaInsets();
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

  // The screen starts with the brand gradient.
  useStatusBarStyle('light');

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
      message:
        Platform.OS === 'web'
          ? 'Downloads your profile, reports, notifications and rewards as a JSON file.'
          : 'Saves your profile, reports, notifications and rewards as a JSON file. Choose where to keep it.',
      confirmLabel: 'Download',
    });
    if (!isConfirmed) return;
    setIsExporting(true);
    try {
      let exported;
      try {
        exported = await profileApi.exportMyData();
      } catch (error) {
        notifyError(error, 'Could not export your data. Try again later.');
        return;
      }
      try {
        await saveMyDataFile(exported);
        notify.success(Platform.OS === 'web' ? 'Your data file has downloaded.' : 'Your data file is ready.');
      } catch {
        notify.error('Your data could not be saved as a file. Try again.');
      }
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
  const contactLine = [user.email, user.ward].filter(Boolean).join(' · ');
  const stats = rewards
    ? [
        { label: 'Points', value: rewards.total_points || 0 },
        { label: 'Rank', value: rewards.rank ? `#${rewards.rank}` : null },
        { label: 'Badges', value: rewards.badges?.length || 0 },
      ].filter((stat) => stat.value !== null)
    : [];

  return (
    <View style={styles.flex}>
      <KeyboardAwareScrollView style={[styles.flex, { backgroundColor: colors.canvas }]} contentContainerStyle={styles.content}>
        <BrandGradient style={{ height: BAND_HEIGHT + insets.top }} />

        {/* Identity card, raised over the gradient */}
        <View
          style={[
            styles.identity,
            theme.elevation[2],
            { backgroundColor: colors.surface, borderRadius: theme.radius.xl + 2 },
          ]}
        >
          <Pressable
            style={styles.avatarButton}
            onPress={() => setIsEditingProfile(true)}
            accessibilityRole="button"
            accessibilityLabel="Edit profile and photo"
          >
            <Avatar name={user.name || 'Civic Seva user'} photoUrl={photoUrl} size={AVATAR_SIZE} tone="saffron" hasRing />
            <View
              style={[
                styles.cameraBadge,
                { backgroundColor: colors.primary, borderColor: colors.surface, borderRadius: theme.radius.full },
              ]}
            >
              <Icon name="camera" size={14} color={colors['on-primary']} />
            </View>
          </Pressable>
          <Text style={[theme.type.title, theme.fonts.extrabold, styles.centred, { color: colors.ink }]}>
            {user.name || 'Civic Seva user'}
          </Text>
          {contactLine ? (
            <Text style={[theme.type.caption, styles.centred, { color: colors['ink-subtle'] }]} numberOfLines={2}>
              {contactLine}
            </Text>
          ) : null}
          <View style={styles.chips}>
            <Pill label={getRoleLabel(user.role || 'citizen', language)} tone="primary" />
            {rewards?.level_name ? <Pill label={rewards.level_name} tone="saffron" /> : null}
          </View>
          {stats.length > 0 && (
            <View style={[styles.stats, { borderTopColor: colors.divider }]}>
              {stats.map((stat, index) => (
                <View
                  key={stat.label}
                  style={[
                    styles.stat,
                    index > 0 && { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: colors.divider },
                  ]}
                  accessible
                  accessibilityLabel={`${stat.label}: ${stat.value}`}
                >
                  <Text style={[theme.type.heading, theme.fonts.extrabold, { color: colors.ink }]}>{stat.value}</Text>
                  <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>{stat.label}</Text>
                </View>
              ))}
            </View>
          )}
        </View>

        <View style={styles.body}>
          <Card padding={0}>
            <ListRow
              icon="home"
              iconTone={hasHome ? 'primary' : 'neutral'}
              title="Home Location"
              subtitle={
                hasHome
                  ? `${user.ward ? `${user.ward} · ` : ''}${user.latitude.toFixed(5)}, ${user.longitude.toFixed(5)}`
                  : 'Not set — tap to add'
              }
              onPress={() => setIsEditingHome(true)}
              hasChevron={false}
              accessibilityHint={hasHome ? 'Edit your home location' : 'Set your home location'}
              trailing={
                <View style={[styles.editTag, { backgroundColor: colors['primary-soft'], borderRadius: theme.radius.full }]}>
                  <Icon name={hasHome ? 'pencil' : 'plus'} size={14} color={colors.primary} />
                  <Text style={[theme.type.caption, theme.fonts.bold, { color: colors.primary }]}>{hasHome ? 'Edit' : 'Set'}</Text>
                </View>
              }
            />
          </Card>

          <SegmentedControl segments={TABS} value={activeTab} onChange={setActiveTab} accessibilityLabel="Profile sections" />

          {activeTab === 'complaints' && <ComplaintsTab complaints={complaints} isLoading={isLoadingComplaints} />}

          {activeTab === 'surveys' && <SurveysTab surveys={surveys} isLoading={isLoadingSurveys} />}

          {activeTab === 'profile' && (
            <>
              <Card padding={0}>
                <ListRow
                  icon="trophy"
                  iconTone="saffron"
                  title="Leaderboard & Badges"
                  onPress={() => router.push('/(citizen)/leaderboard')}
                />
                <ListRow
                  icon="bot"
                  iconTone="primary"
                  title="AI Assistant"
                  onPress={() => router.push('/(citizen)/chat')}
                  hasDivider
                />
                <ListRow
                  icon="bell"
                  iconTone="success"
                  title="Ward Subscriptions"
                  onPress={() => router.push('/(citizen)/subscriptions')}
                  hasDivider
                />
                <ListRow
                  icon="download"
                  title={isExporting ? 'Preparing your data…' : 'Download My Data'}
                  onPress={isExporting ? undefined : exportMyData}
                  hasChevron={!isExporting}
                  trailing={isExporting ? <ActivityIndicator size="small" color={colors['ink-subtle']} /> : null}
                  hasDivider
                />
                <ListRow
                  icon="user"
                  title="Edit Profile"
                  onPress={() => setIsEditingProfile(true)}
                  hasDivider
                />
                <ListRow
                  icon="lock"
                  title={user.has_password === false ? 'Set a password' : 'Change password'}
                  onPress={() => router.push('/(auth)/change-password')}
                  hasDivider
                />
              </Card>

              <Button variant="secondary" icon="log-out" onPress={signOut} isFullWidth>
                Sign out
              </Button>

              {/* Kept well away from Sign out, so a stray tap cannot start it. */}
              <View
                style={[styles.dangerZone, { borderColor: colors['danger-soft'], borderRadius: theme.radius.lg }]}
                accessibilityRole="summary"
              >
                <Text style={[theme.type.label, theme.fonts.bold, { color: colors.danger }]} accessibilityRole="header">
                  Danger zone
                </Text>
                <Text style={[theme.type.caption, { color: colors['ink-muted'] }]}>
                  Deleting your account erases your details for good. It cannot be undone.
                </Text>
                <Button variant="danger" icon="trash" onPress={deleteMyAccount} isFullWidth>
                  Delete account
                </Button>
              </View>

              <Text style={[theme.type.caption, styles.centred, { color: colors['ink-subtle'] }]}>
                {getAppVersionLabel('Civic Seva')}
              </Text>
            </>
          )}
        </View>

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
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingBottom: 24 },
  identity: {
    marginTop: -CARD_OVERLAP,
    marginHorizontal: 16,
    paddingHorizontal: 20,
    paddingBottom: 16,
    alignItems: 'center',
    gap: 4,
  },
  avatarButton: { marginTop: -AVATAR_SIZE * 0.6, marginBottom: 6 },
  cameraBadge: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 30,
    height: 30,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centred: { textAlign: 'center' },
  chips: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 6 },
  stats: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  stat: { flex: 1, alignItems: 'center' },
  body: { paddingHorizontal: 16, paddingTop: 14, gap: 14 },
  editTag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6 },
  dangerZone: { marginTop: 20, padding: 14, gap: 10, borderWidth: 1 },
});
