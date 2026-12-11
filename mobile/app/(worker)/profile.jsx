import { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Switch,
} from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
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
import { APP_LANGUAGES, getImageUrl, getRoleLabel } from '@civic/domain';
import { BASE_URL } from '../../src/api/client';
import ScreenHeader from '../../src/components/ui/ScreenHeader';
import Card from '../../src/components/ui/Card';
import Avatar from '../../src/components/ui/Avatar';
import Icon from '../../src/components/ui/Icon';
import Pill from '../../src/components/ui/Pill';
import Chip from '../../src/components/ui/Chip';
import ListRow from '../../src/components/ui/ListRow';
import Button from '../../src/components/ui/Button';
import Sheet from '../../src/components/ui/Sheet';
import TextField from '../../src/components/ui/TextField';
import { useFieldStyles } from '../../src/features/profile/ProfileSheet';
import { useTheme } from '../../src/theme';
import { setLanguage as setAppLanguage, useLanguage, useT } from '@/i18n';

// Short day names are read in the current language: worker.shifts.daysShort.<key>.
const DAYS = [
  { key: 'monday', num: 0 },
  { key: 'tuesday', num: 1 },
  { key: 'wednesday', num: 2 },
  { key: 'thursday', num: 3 },
  { key: 'friday', num: 4 },
  { key: 'saturday', num: 5 },
  { key: 'sunday', num: 6 },
];

const HEADER_OVERLAP = 72;
// How far the card rises into the header; the avatar rises 42 more, and must clear the title.
const CARD_RISE = 32;

export default function WorkerProfile() {
  const theme = useTheme();
  const t = useT();
  const language = useLanguage();
  const fieldStyles = useFieldStyles();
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
  const [editLanguage, setEditLanguage] = useState(user?.language || language);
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
      title: t('worker.profile.signOutTitle'),
      message: t('worker.profile.signOutMessage'),
      confirmLabel: t('common.actions.signOut'),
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
      notifyError(err, t('worker.profile.photoLibraryFailed'));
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
      addToast(t('worker.profile.photoUpdated'), 'success');
    } catch (error) {
      const msg = getErrorMessage(error, t('worker.profile.photoUploadFailed'));
      addToast(msg, 'error');
    }
    setUploadingPhoto(false);
  };

  const handleSaveProfile = async () => {
    if (!editName.trim()) {
      addToast(t('worker.profile.nameRequired'), 'error');
      return;
    }
    setSaving(true);
    try {
      const data = await profileApi.updateMyProfile({
        name: editName.trim(),
        email: editEmail.trim() || undefined,
        language: editLanguage,
      });
      updateUser(data);
      setEditModal(false);
      addToast(t('worker.profile.profileUpdated'), 'success');
    } catch (error) {
      const msg = getErrorMessage(error, t('worker.profile.profileUpdateFailed'));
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
    setEditLanguage(user?.language || language);
    setSelectedPhotoUri(null);
    setEditModal(true);
  };

  // The app switches as soon as a language is chosen, so the worker sees it before saving;
  // closing without saving goes back to the saved one (the same as the citizen's profile).
  const chooseLanguage = (code) => {
    setEditLanguage(code);
    setAppLanguage(code);
  };
  const closeEditWithoutSaving = () => {
    if (user?.language) setAppLanguage(user.language);
    setEditModal(false);
  };

  const toggleAvailable = async (val) => {
    const prev = isAvailable;
    setIsAvailable(val);
    try {
      await workersApi.setAvailable(val);
    } catch {
      setIsAvailable(prev);
      notify.error(t('worker.profile.availabilityFailed'));
    }
  };

  const availabilitySwitch = (
    <Switch
      value={isAvailable}
      onValueChange={toggleAvailable}
      accessibilityLabel={t('worker.profile.acceptingNewTasks')}
      trackColor={{ false: colors['border-strong'], true: colors.success }}
      thumbColor={colors.surface}
      ios_backgroundColor={colors['border-strong']}
    />
  );

  const photoButton = (size) => (
    <Pressable
      onPress={pickProfilePhoto}
      accessibilityRole="button"
      accessibilityLabel={t('worker.profile.changePhotoAccessibility')}
      style={styles.avatarWrap}
    >
      <Avatar name={user?.name} photoUrl={photoUrl} size={size} hasRing />
      <View style={[styles.cameraBadge, { backgroundColor: colors.primary, borderColor: colors.surface }]}>
        <Icon name="camera" size={14} color={colors['on-primary']} />
      </View>
    </Pressable>
  );

  return (
    <View style={styles.flex}>
      <KeyboardAwareScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        <ScreenHeader variant="brand" title={t('nav.workerTabs.profile')} overlap={HEADER_OVERLAP} />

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
              <Button size="sm" variant="secondary" icon="cloud-upload" onPress={uploadPhoto} isLoading={uploadingPhoto} loadingText={t('worker.shared.uploading')}>
                {t('worker.profile.uploadPhoto')}
              </Button>
            )}
            <Text style={[theme.type.title, theme.fonts.extrabold, styles.centred, { color: colors.ink }]}>
              {user?.name || getRoleLabel('worker', language)}
            </Text>
            {user?.phone ? (
              <Text style={[theme.type.body, { color: colors['ink-muted'] }]}>{user.phone}</Text>
            ) : null}
            {contactLine ? (
              <Text style={[theme.type.caption, styles.centred, { color: colors['ink-subtle'] }]}>{contactLine}</Text>
            ) : null}
            <View style={styles.pills}>
              <Pill label={getRoleLabel('worker', language)} tone="success" />
            </View>

            {stats && (
              <View style={[styles.statsRow, { borderTopColor: colors.divider }]}>
                <View style={styles.statItem} accessible accessibilityLabel={t('worker.profile.completedTodayAccessibility', { count: stats.tasks_completed_today || 0 })}>
                  <Text style={[theme.type.heading, theme.fonts.extrabold, { color: colors.ink }]}>
                    {stats.tasks_completed_today || 0}
                  </Text>
                  <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>{t('worker.profile.completed')}</Text>
                </View>
                <View style={[styles.statItem, styles.statMiddle, { borderColor: colors.divider }]} accessible accessibilityLabel={t('worker.profile.pointsAccessibility', { count: rewards?.total_points || 0 })}>
                  <Text style={[theme.type.heading, theme.fonts.extrabold, { color: colors.ink }]}>
                    {rewards?.total_points || 0}
                  </Text>
                  <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>{t('worker.shared.points')}</Text>
                </View>
                <View
                  style={styles.statItem}
                  accessible
                  accessibilityLabel={
                    stats.avg_rating
                      ? t('worker.profile.ratingAccessibility', { rating: stats.avg_rating.toFixed(1) })
                      : t('worker.profile.noRatingAccessibility')
                  }
                >
                  <View style={styles.ratingRow}>
                    <Text style={[theme.type.heading, theme.fonts.extrabold, { color: colors.ink }]}>
                      {stats.avg_rating ? stats.avg_rating.toFixed(1) : '—'}
                    </Text>
                    {!!stats.avg_rating && <Icon name="star" size={14} color={colors.saffron} fill={colors.saffron} />}
                  </View>
                  <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>{t('worker.profile.rating')}</Text>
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
            title={t('worker.profile.acceptingNewTasks')}
            subtitle={t(isAvailable ? 'worker.profile.availableSubtitle' : 'worker.profile.onBreakSubtitle')}
            trailing={availabilitySwitch}
          />
        </Card>

        {/* Shifts */}
        <Card style={styles.section}>
          <View style={styles.cardHeader}>
            <Text style={[theme.type.heading, theme.fonts.bold, styles.flex, { color: colors.ink }]}>{t('worker.profile.weeklyShifts')}</Text>
            <Button variant="ghost" size="sm" onPress={() => router.push('/(worker)/shifts')} accessibilityLabel={t('worker.profile.editShiftsAccessibility')}>
              {t('common.actions.edit')}
            </Button>
          </View>
          {DAYS.map((day) => {
            const shift = shifts.find((s) => s.day_of_week === day.num);
            const dayLabel = t(`worker.shifts.daysShort.${day.key}`);
            return (
              <View
                key={day.key}
                style={styles.shiftRow}
                accessible
                accessibilityLabel={
                  shift
                    ? t('worker.shifts.dayShiftAccessibility', {
                        day: t(`worker.shifts.days.${day.key}`),
                        start: shift.start_time,
                        end: shift.end_time,
                      })
                    : t('worker.shifts.dayOffAccessibility', { day: t(`worker.shifts.days.${day.key}`) })
                }
              >
                <Text style={[theme.type.label, theme.fonts.bold, styles.dayText, { color: colors['ink-muted'] }]}>{dayLabel}</Text>
                {shift ? (
                  <Pill label={t('worker.shifts.timeRange', { start: shift.start_time, end: shift.end_time })} tone="primary" />
                ) : (
                  <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>{t('worker.profile.shiftOff')}</Text>
                )}
              </View>
            );
          })}
        </Card>

        <Card padding={0} style={styles.section}>
          <ListRow icon="pencil" iconTone="primary" title={t('worker.profile.editProfile')} onPress={openEdit} />
          <ListRow
            hasDivider
            icon="trophy"
            iconTone="saffron"
            title={t('worker.leaderboard.title')}
            onPress={() => router.push('/(worker)/leaderboard')}
          />
          <ListRow
            hasDivider
            icon="history"
            iconTone="info"
            title={t('worker.profile.taskHistory')}
            onPress={() => router.push('/(worker)/history')}
          />
          <ListRow
            hasDivider
            icon="calendar"
            iconTone="success"
            title={t('worker.profile.manageShifts')}
            onPress={() => router.push('/(worker)/shifts')}
          />
          <ListRow
            hasDivider
            icon="lock"
            title={t(user?.has_password === false ? 'worker.profile.setPassword' : 'worker.profile.changePassword')}
            onPress={() => router.push('/(auth)/change-password')}
          />
        </Card>

        <Button variant="secondary" icon="log-out" isFullWidth style={styles.section} onPress={handleLogout}>
          {t('common.actions.signOut')}
        </Button>

        <Text style={[theme.type.caption, styles.version, { color: colors['ink-subtle'] }]}>{getAppVersionLabel(t('worker.profile.appName'))}</Text>
      </KeyboardAwareScrollView>

      {/* Edit profile */}
      <Sheet
        isVisible={editModal}
        onClose={closeEditWithoutSaving}
        title={t('worker.profile.editProfile')}
        footer={
          <Button isFullWidth onPress={handleSaveProfile} isLoading={saving} loadingText={t('common.words.saving')}>
            {t('worker.profile.saveChanges')}
          </Button>
        }
      >
        <View style={styles.photoSection}>
          <Avatar name={user?.name} photoUrl={photoUrl} size={96} />
          <View style={styles.photoBtns}>
            <Button size="sm" variant="secondary" icon="image" onPress={pickProfilePhoto}>
              {t('worker.profile.choosePhoto')}
            </Button>
            {selectedPhotoUri && (
              <Button size="sm" icon="cloud-upload" onPress={uploadPhoto} isLoading={uploadingPhoto} loadingText={t('worker.shared.uploading')}>
                {t('worker.profile.upload')}
              </Button>
            )}
          </View>
        </View>

        <TextField
          label={t('worker.profile.fullName')}
          value={editName}
          onChangeText={setEditName}
          placeholder={t('worker.profile.namePlaceholder')}
        />
        <TextField
          label={t('worker.profile.emailLabel')}
          value={editEmail}
          onChangeText={setEditEmail}
          placeholder={t('worker.profile.emailPlaceholder')}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <TextField
          label={t('worker.profile.phone')}
          hint={t('worker.profile.phoneHint')}
          value={user?.phone || ''}
          editable={false}
        />

        <View style={fieldStyles.group}>
          <Text style={fieldStyles.label}>{t('worker.profile.languageLabel')}</Text>
          <View style={styles.languageRow} accessibilityRole="radiogroup">
            {APP_LANGUAGES.map((option) => (
              <Chip
                key={option.code}
                variant="choice"
                label={option.nativeName}
                isSelected={editLanguage === option.code}
                onPress={() => chooseLanguage(option.code)}
              />
            ))}
          </View>
        </View>
      </Sheet>
    </View>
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
  languageRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
