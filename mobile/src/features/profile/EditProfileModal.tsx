/**
 * Edit name, contact details, home ward, language and photo.
 *
 * The saved district, taluka and ward are preselected every time the sheet
 * opens. They used to be loaded only from the menu item, so opening it from
 * the avatar showed them empty and the save refused to go through.
 */

import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import AppImage from '../../components/AppImage';
import * as ImagePicker from 'expo-image-picker';
import { APP_LANGUAGES, getImageUrl, type LocationSelection } from '@civic/domain';
import type { UserResponse } from '@civic/api-types';

import { BASE_URL } from '../../api/client';
import Button from '../../components/ui/Button';
import Chip from '../../components/ui/Chip';
import Icon from '../../components/ui/Icon';
import TextField from '../../components/ui/TextField';
import { setLanguage as setAppLanguage, useT } from '../../i18n';
import { useTheme } from '../../theme';
import { notify, notifyError } from '../../lib/notify';
import { compressImage } from '../../utils/imageUtils';
import { appendPhoto } from '../issues/photoForm.utils';
import LocationCascadePicker, { EMPTY_LOCATION_SELECTION } from '../locations/LocationCascadePicker';
import { useSavedLocationSelection } from '../locations/locations.queries';
import { useApiMeta } from '../meta/meta.queries';
import { profileApi } from './profile.api';
import ProfileSheet, { useFieldStyles } from './ProfileSheet';

interface EditProfileModalProps {
  user: UserResponse;
  isVisible: boolean;
  onClose: () => void;
  onSaved: (user: UserResponse) => void;
  /** Opens the code-verified number change; the number is never edited here. */
  onChangePhone: () => void;
}

export default function EditProfileModal({ user, isVisible, onClose, onSaved, onChangePhone }: EditProfileModalProps) {
  const theme = useTheme();
  const t = useT();
  const { colors } = theme;
  const fieldStyles = useFieldStyles();
  const savedSelection = useSavedLocationSelection(
    { district_id: user.district_id, taluka_id: user.taluka_id, ward_id: user.ward_id, ward_name: user.ward },
    { enabled: isVisible },
  );
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [language, setLanguage] = useState('en');
  const [location, setLocation] = useState<LocationSelection>(EMPTY_LOCATION_SELECTION);
  const [pickedPhotoUri, setPickedPhotoUri] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  // While codes go by email the server cannot prove a new number, so the button is hidden.
  const { data: meta } = useApiMeta();
  const canChangePhone = meta?.phone_change_enabled !== false;

  // Start from the saved profile each time the sheet opens. Keyed on the id,
  // not the whole user: a photo upload updates the user while the sheet is
  // open, and must not wipe what is being typed.
  useEffect(() => {
    if (!isVisible) return;
    setName(user.name ?? '');
    setEmail(user.email ?? '');
    setLanguage(user.language ?? 'en');
    setPickedPhotoUri(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isVisible, user.id]);

  // The saved location, once its levels have loaded.
  const savedLocation = savedSelection.data;
  useEffect(() => {
    if (isVisible && savedLocation) setLocation(savedLocation);
  }, [isVisible, savedLocation]);

  // The app switches as soon as a language is chosen, so the reader sees it before saving; closing
  // without saving goes back to the saved one.
  const chooseLanguage = (code: string) => {
    setLanguage(code);
    setAppLanguage(code);
  };
  const closeWithoutSaving = () => {
    setAppLanguage(user.language);
    onClose();
  };

  const pickPhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled && result.assets[0]) {
        setPickedPhotoUri(await compressImage(result.assets[0].uri));
      }
    } catch (error) {
      notifyError(error, t('citizen.editProfile.photoLibraryFailed'));
    }
  };

  const uploadPhoto = async () => {
    if (!pickedPhotoUri) return;
    setIsUploadingPhoto(true);
    try {
      const formData = new FormData();
      // A real file on the web too: a browser sent the old `{ uri }` object as text, and nothing saved.
      await appendPhoto(formData, 'file', { uri: pickedPhotoUri, name: 'profile.jpg', type: 'image/jpeg' });
      onSaved(await profileApi.uploadMyPhoto(formData));
      setPickedPhotoUri(null);
      notify.success(t('citizen.editProfile.photoUpdated'));
    } catch (error) {
      notifyError(error, t('citizen.editProfile.photoUploadFailed'));
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const save = async () => {
    const missing = [];
    if (!name.trim()) missing.push(t('citizen.editProfile.missingName'));
    if (!location.district) missing.push(t('citizen.editProfile.missingDistrict'));
    if (!location.taluka) missing.push(t('citizen.editProfile.missingTaluka'));
    if (!location.ward) missing.push(t('citizen.editProfile.missingWard'));
    if (missing.length > 0 || !location.ward) {
      // One message with everything, not four alerts fixed one at a time.
      notify.error(t('citizen.editProfile.stillNeeded', { items: missing.join(', ') }), 5000);
      return;
    }
    setIsSaving(true);
    try {
      const saved = await profileApi.updateMyProfile({
        name: name.trim(),
        email: email.trim() || undefined,
        ward_id: location.ward.id,
        // The name too, so the next edit can find the ward's district and taluka by it.
        ward: location.ward.name,
        language,
      });
      onSaved(saved);
      onClose();
      notify.success(t('citizen.editProfile.saved'));
    } catch (error) {
      notifyError(error, t('citizen.editProfile.saveFailed'));
    } finally {
      setIsSaving(false);
    }
  };

  const photoUri = pickedPhotoUri ?? getImageUrl(user.profile_photo_url, BASE_URL);

  return (
    <ProfileSheet
      title={t('citizen.editProfile.title')}
      isVisible={isVisible}
      isSaving={isSaving}
      saveLabel={t('citizen.editProfile.saveLabel')}
      onClose={closeWithoutSaving}
      onSave={save}
    >
      <View style={[styles.photoSection, { borderBottomColor: colors.divider }]}>
        <View style={[styles.photoFrame, { backgroundColor: colors['surface-alt'], borderRadius: theme.radius.lg }]}>
          {photoUri ? (
            <AppImage source={{ uri: photoUri }} style={styles.photo} contentFit="contain" />
          ) : (
            <View style={styles.photoPlaceholder}>
              <Icon name="image" size={44} color={colors['ink-subtle']} />
              <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>{t('citizen.editProfile.noPhoto')}</Text>
            </View>
          )}
        </View>
        <Button variant="secondary" icon="image" onPress={pickPhoto} isFullWidth>
          {t('citizen.editProfile.choosePhoto')}
        </Button>
        {pickedPhotoUri && (
          <Button
            variant="success"
            icon="cloud-upload"
            onPress={uploadPhoto}
            isLoading={isUploadingPhoto}
            loadingText={t('citizen.editProfile.uploading')}
            isFullWidth
          >
            {t('citizen.editProfile.uploadPhoto')}
          </Button>
        )}
      </View>

      <TextField
        label={t('citizen.editProfile.nameLabel')}
        value={name}
        onChangeText={setName}
        placeholder={t('citizen.editProfile.namePlaceholder')}
      />

      <View style={fieldStyles.group}>
        <Text style={fieldStyles.label}>{t('citizen.editProfile.phoneLabel')}</Text>
        <View
          style={[
            styles.phoneRow,
            { borderColor: colors.border, backgroundColor: colors['surface-alt'], borderRadius: theme.radius.md },
          ]}
        >
          <Text style={[theme.type.body, theme.fonts.medium, { color: colors.ink }]}>{user.phone || t('citizen.editProfile.phoneMissing')}</Text>
          {canChangePhone ? (
            <Button
              size="sm"
              variant="ghost"
              onPress={() => {
                closeWithoutSaving();
                onChangePhone();
              }}
              accessibilityLabel={user.phone ? t('citizen.editProfile.changePhoneLabel') : t('citizen.editProfile.addPhoneLabel')}
            >
              {user.phone ? t('citizen.editProfile.changePhone') : t('citizen.editProfile.addPhone')}
            </Button>
          ) : null}
        </View>
        {canChangePhone ? null : (
          <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>
            {t('citizen.editProfile.phoneChangeUnavailable')}
          </Text>
        )}
      </View>

      <TextField
        label={t('citizen.editProfile.emailLabel')}
        value={email}
        onChangeText={setEmail}
        placeholder={t('citizen.editProfile.emailPlaceholder')}
        keyboardType="email-address"
        autoCapitalize="none"
      />

      <LocationCascadePicker selection={location} onChange={setLocation} isRequired />

      <View style={fieldStyles.group}>
        <Text style={fieldStyles.label}>{t('common.words.language')}</Text>
        <View style={styles.languageRow} accessibilityRole="radiogroup">
          {APP_LANGUAGES.map((option) => (
            <Chip
              key={option.code}
              variant="choice"
              label={option.nativeName}
              isSelected={language === option.code}
              onPress={() => chooseLanguage(option.code)}
            />
          ))}
        </View>
      </View>
    </ProfileSheet>
  );
}

const styles = StyleSheet.create({
  photoSection: { gap: 8, paddingBottom: 16, borderBottomWidth: StyleSheet.hairlineWidth },
  photoFrame: { height: 260, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  photo: { width: '100%', height: '100%' },
  photoPlaceholder: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center', gap: 8 },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    minHeight: 54,
    paddingLeft: 16,
    paddingRight: 6,
  },
  languageRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
