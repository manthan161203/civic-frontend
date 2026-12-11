import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Switch,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useAuthStore } from '../../src/store/authStore';
import { useUiStore } from '../../src/store/uiStore';
import { useRouter, useFocusEffect } from 'expo-router';
import { workersApi } from '../../src/features/workers/workers.api';
import { rewardsApi } from '../../src/features/rewards/rewards.api';
import { profileApi } from '../../src/features/profile/profile.api';
import { appendPhoto } from '../../src/features/issues/photoForm.utils';
import { getAppVersionLabel } from '../../src/lib/appVersion';
import { compressImage } from '../../src/utils/imageUtils';
import { logger } from '../../src/utils/logger';
import { notify, notifyError, confirm } from '../../src/lib/notify';
import { useStatusBarStyle } from '../../src/lib/useStatusBarStyle';
import { getErrorMessage } from '@civic/api-client';
import { getImageUrl } from '@civic/domain';
import { BASE_URL } from '../../src/api/client';
import ScreenHeader from '../../src/components/ui/ScreenHeader';
import Card from '../../src/components/ui/Card';
import Avatar from '../../src/components/ui/Avatar';
import Icon from '../../src/components/ui/Icon';
import Pill from '../../src/components/ui/Pill';
import ListRow from '../../src/components/ui/ListRow';
import Button from '../../src/components/ui/Button';
import Sheet from '../../src/components/ui/Sheet';
import TextField from '../../src/components/ui/TextField';
import { useTheme } from '../../src/theme';

const DAYS = [
  { key: 'monday', label: 'Mon', num: 0 },
  { key: 'tuesday', label: 'Tue', num: 1 },
  { key: 'wednesday', label: 'Wed', num: 2 },
  { key: 'thursday', label: 'Thu', num: 3 },
  { key: 'friday', label: 'Fri', num: 4 },
  { key: 'saturday', label: 'Sat', num: 5 },
  { key: 'sunday', label: 'Sun', num: 6 },
];

const HEADER_OVERLAP = 72;
// How far the card rises into the header; the avatar rises 42 more, and must clear the title.
const CARD_RISE = 32;

export default function WorkerProfile() {
  const theme = useTheme();
  useStatusBarStyle('light');
  const { user, logout, updateUser } = useAuthStore();
  const { addToast } = useUiStore();
  const router = useRouter();
  const [stats, setStats] = useState(null);
  const [shifts, setShifts] = useState([]);
  const [isAvailable, setIsAvailable] = useState(true);
  const [rewards, setRewards] = useState(null);
  const [profilePhoto, setProfilePhoto] = useState(user?.profile_photo_url || null);
  const [selectedPhotoUri, setSelectedPhotoUri] = useState(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [editModal, setEditModal] = useState(false);
  const [editName, setEditName] = useState(user?.name || '');
  const [editEmail, setEditEmail] = useState(user?.email || '');
  const [saving, setSaving] = useState(false);

  const loadStats = useCallback(() => {
    workersApi
      .getStats()
      .then((loaded) => {
        setStats(loaded);
        // The switch starts from the server's value; it used to start "on" whatever it was.
        setIsAvailable(loaded.is_available);
      })
      .catch(() => {});
    rewardsApi.getMine().then(setRewards).catch(() => {});
  }, []);

  const loadShifts = useCallback(() => {
    workersApi.listShifts()
      .then(setShifts)
      .catch((err) => {
        logger.warn('Failed to load shifts in profile', err);
        setShifts([]);
      });
  }, []);

  useEffect(() => { loadStats(); }, []);

  // Reload stats + shifts every time the screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadStats();
      loadShifts();
    }, [loadStats, loadShifts])
  );

  useEffect(() => {
    if (user?.profile_photo_url) setProfilePhoto(user.profile_photo_url);
  }, [user?.profile_photo_url]);

  const handleLogout = async () => {
    // Same wording as the citizen app: signing out leaves anything queued on
    // the device, and a worker mid-shift should know that before tapping.
    const ok = await confirm({
      title: 'Sign out?',
      message: 'Anything still waiting to send stays on this device until you sign in again.',
      confirmLabel: 'Sign out',
      destructive: true,
    });
    if (ok) logout();
  };

  const pickProfilePhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled && result.assets[0]) {
        const compressedUri = await compressImage(result.assets[0].uri);
        setSelectedPhotoUri(compressedUri);
      }
    } catch (err) {
      notifyError(err, 'Could not open your photo library.');
    }
  };

  const uploadPhoto = async () => {
    if (!selectedPhotoUri) return;
    setUploadingPhoto(true);
    try {
      const formData = new FormData();
      // A real file on the web too: a browser sent the old `{ uri }` object as text, and nothing saved.
      await appendPhoto(formData, 'file', { uri: selectedPhotoUri, name: 'profile.jpg', type: 'image/jpeg' });
      const data = await profileApi.uploadMyPhoto(formData);
      setProfilePhoto(data.profile_photo_url);
      updateUser(data);
      setSelectedPhotoUri(null);
      addToast('Profile photo updated!', 'success');
    } catch (error) {
      const msg = getErrorMessage(error, 'Failed to upload photo');
      addToast(msg, 'error');
    }
    setUploadingPhoto(false);
  };

  const handleSaveProfile = async () => {
    if (!editName.trim()) {
      addToast('Name is required.', 'error');
      return;
    }
    setSaving(true);
    try {
      const data = await profileApi.updateMyProfile({
        name: editName.trim(),
        email: editEmail.trim() || undefined,
      });
      updateUser(data);
      setEditModal(false);
      addToast('Profile updated!', 'success');
    } catch (error) {
      const msg = getErrorMessage(error, 'Failed to update profile.');
      addToast(msg, 'error');
    }
    setSaving(false);
  };

  const { colors } = theme;
  const photoUrl = selectedPhotoUri || (profilePhoto ? getImageUrl(profilePhoto, BASE_URL) : null);
  const contactLine = [user?.email, user?.ward].filter(Boolean).join(' · ');

  const openEdit = () => {
    setEditName(user?.name || '');
    setEditEmail(user?.email || '');
    setSelectedPhotoUri(null);
    setEditModal(true);
  };

  const toggleAvailable = async (val) => {
    const prev = isAvailable;
    setIsAvailable(val);
    try {
      await workersApi.setAvailable(val);
    } catch {
      setIsAvailable(prev);
      notify.error('Could not update your availability. Try again.');
    }
  };

  const availabilitySwitch = (
    <Switch
      value={isAvailable}
      onValueChange={toggleAvailable}
      accessibilityLabel="Accepting new tasks"
      trackColor={{ false: colors['border-strong'], true: colors.success }}
      thumbColor={colors.surface}
      ios_backgroundColor={colors['border-strong']}
    />
  );

  const photoButton = (size) => (
    <Pressable
      onPress={pickProfilePhoto}
      accessibilityRole="button"
      accessibilityLabel="Change profile photo"
      style={styles.avatarWrap}
    >
      <Avatar name={user?.name} photoUrl={photoUrl} size={size} hasRing />
      <View style={[styles.cameraBadge, { backgroundColor: colors.primary, borderColor: colors.surface }]}>
        <Icon name="camera" size={14} color={colors['on-primary']} />
      </View>
    </Pressable>
  );

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <ScreenHeader variant="brand" title="Profile" overlap={HEADER_OVERLAP} />

        {/* Not a Card: Card clips its content, and the avatar rises out of the top edge. */}
        <View
          style={[
            styles.identity,
            theme.elevation[2],
            { backgroundColor: colors.surface, borderRadius: theme.radius.xl },
          ]}
        >
          <View style={styles.identityInner}>
            <View style={styles.avatarLift}>{photoButton(84)}</View>
            {selectedPhotoUri && (
              <Button size="sm" variant="secondary" icon="cloud-upload" onPress={uploadPhoto} isLoading={uploadingPhoto} loadingText="Uploading…">
                Upload photo
              </Button>
            )}
            <Text style={[theme.type.title, theme.fonts.extrabold, styles.centred, { color: colors.ink }]}>
              {user?.name || 'Worker'}
            </Text>
            {user?.phone ? (
              <Text style={[theme.type.body, { color: colors['ink-muted'] }]}>{user.phone}</Text>
            ) : null}
            {contactLine ? (
              <Text style={[theme.type.caption, styles.centred, { color: colors['ink-subtle'] }]}>{contactLine}</Text>
            ) : null}
            <View style={styles.pills}>
              <Pill label="Worker" tone="success" />
            </View>

            {stats && (
              <View style={[styles.statsRow, { borderTopColor: colors.divider }]}>
                <View style={styles.statItem} accessible accessibilityLabel={`${stats.tasks_completed_today || 0} completed today`}>
                  <Text style={[theme.type.heading, theme.fonts.extrabold, { color: colors.ink }]}>
                    {stats.tasks_completed_today || 0}
                  </Text>
                  <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>Completed</Text>
                </View>
                <View style={[styles.statItem, styles.statMiddle, { borderColor: colors.divider }]} accessible accessibilityLabel={`${rewards?.total_points || 0} points`}>
                  <Text style={[theme.type.heading, theme.fonts.extrabold, { color: colors.ink }]}>
                    {rewards?.total_points || 0}
                  </Text>
                  <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>Points</Text>
                </View>
                <View
                  style={styles.statItem}
                  accessible
                  accessibilityLabel={stats.avg_rating ? `Rating ${stats.avg_rating.toFixed(1)}` : 'No rating yet'}
                >
                  <View style={styles.ratingRow}>
                    <Text style={[theme.type.heading, theme.fonts.extrabold, { color: colors.ink }]}>
                      {stats.avg_rating ? stats.avg_rating.toFixed(1) : '—'}
                    </Text>
                    {!!stats.avg_rating && <Icon name="star" size={14} color={colors.saffron} fill={colors.saffron} />}
                  </View>
                  <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>Rating</Text>
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Availability */}
        <Card padding={0} style={styles.section}>
          <ListRow
            icon="briefcase"
            iconTone={isAvailable ? 'success' : 'neutral'}
            title="Accepting new tasks"
            subtitle={isAvailable ? 'Dispatch can assign you work' : 'On a break: no new work is assigned'}
            trailing={availabilitySwitch}
          />
        </Card>

        {/* Shifts */}
        <Card style={styles.section}>
          <View style={styles.cardHeader}>
            <Text style={[theme.type.heading, theme.fonts.bold, styles.flex, { color: colors.ink }]}>Weekly shifts</Text>
            <Button variant="ghost" size="sm" onPress={() => router.push('/(worker)/shifts')} accessibilityLabel="Edit weekly shifts">
              Edit
            </Button>
          </View>
          {DAYS.map((day) => {
            const shift = shifts.find((s) => s.day_of_week === day.num);
            return (
              <View
                key={day.key}
                style={styles.shiftRow}
                accessible
                accessibilityLabel={`${day.label}: ${shift ? `${shift.start_time} to ${shift.end_time}` : 'off'}`}
              >
                <Text style={[theme.type.label, theme.fonts.bold, styles.dayText, { color: colors['ink-muted'] }]}>{day.label}</Text>
                {shift ? (
                  <Pill label={`${shift.start_time} – ${shift.end_time}`} tone="primary" />
                ) : (
                  <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>Off</Text>
                )}
              </View>
            );
          })}
        </Card>

        <Card padding={0} style={styles.section}>
          <ListRow icon="pencil" iconTone="primary" title="Edit profile" onPress={openEdit} />
          <ListRow
            hasDivider
            icon="trophy"
            iconTone="saffron"
            title="Leaderboard"
            onPress={() => router.push('/(worker)/leaderboard')}
          />
          <ListRow
            hasDivider
            icon="history"
            iconTone="info"
            title="Task history"
            onPress={() => router.push('/(worker)/history')}
          />
          <ListRow
            hasDivider
            icon="calendar"
            iconTone="success"
            title="Manage shifts"
            onPress={() => router.push('/(worker)/shifts')}
          />
          <ListRow
            hasDivider
            icon="lock"
            title={user?.has_password === false ? 'Set a password' : 'Change password'}
            onPress={() => router.push('/(auth)/change-password')}
          />
        </Card>

        <Button variant="secondary" icon="log-out" isFullWidth style={styles.section} onPress={handleLogout}>
          Sign out
        </Button>

        <Text style={[theme.type.caption, styles.version, { color: colors['ink-subtle'] }]}>{getAppVersionLabel('Civic Seva Worker')}</Text>
      </ScrollView>

      {/* Edit profile */}
      <Sheet
        isVisible={editModal}
        onClose={() => setEditModal(false)}
        title="Edit profile"
        footer={
          <Button isFullWidth onPress={handleSaveProfile} isLoading={saving} loadingText="Saving…">
            Save changes
          </Button>
        }
      >
        <View style={styles.photoSection}>
          <Avatar name={user?.name} photoUrl={photoUrl} size={96} />
          <View style={styles.photoBtns}>
            <Button size="sm" variant="secondary" icon="image" onPress={pickProfilePhoto}>
              Choose photo
            </Button>
            {selectedPhotoUri && (
              <Button size="sm" icon="cloud-upload" onPress={uploadPhoto} isLoading={uploadingPhoto} loadingText="Uploading…">
                Upload
              </Button>
            )}
          </View>
        </View>

        <TextField label="Full name" value={editName} onChangeText={setEditName} placeholder="Your name" />
        <TextField
          label="Email (optional)"
          value={editEmail}
          onChangeText={setEditEmail}
          placeholder="your@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <TextField label="Phone" hint="Your phone number cannot be changed here." value={user?.phone || ''} editable={false} />
      </Sheet>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingBottom: 32 },
  identity: { marginHorizontal: 16, marginTop: -CARD_RISE, padding: 16, paddingTop: 0 },
  identityInner: { alignItems: 'center', gap: 4 },
  avatarLift: { marginTop: -42, marginBottom: 6 },
  avatarWrap: { width: 84, height: 84 },
  cameraBadge: {
    position: 'absolute', bottom: -2, right: -2, width: 28, height: 28, borderRadius: 14,
    justifyContent: 'center', alignItems: 'center', borderWidth: 2,
  },
  centred: { textAlign: 'center' },
  pills: { flexDirection: 'row', gap: 8, marginTop: 6 },
  statsRow: { flexDirection: 'row', alignSelf: 'stretch', marginTop: 14, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  statItem: { flex: 1, alignItems: 'center' },
  statMiddle: { borderLeftWidth: StyleSheet.hairlineWidth, borderRightWidth: StyleSheet.hairlineWidth },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  section: { marginHorizontal: 16, marginTop: 12 },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  shiftRow: { flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 30 },
  dayText: { width: 36 },
  version: { textAlign: 'center', marginTop: 24 },
  photoSection: { alignItems: 'center', gap: 12, marginBottom: 4 },
  photoBtns: { flexDirection: 'row', gap: 8 },
});
