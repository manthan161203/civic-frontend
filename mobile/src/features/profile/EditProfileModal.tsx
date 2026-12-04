/**
 * Edit name, contact details, home ward, language and photo.
 *
 * The saved district, taluka and ward are preselected every time the sheet
 * opens. They used to be loaded only from the menu item, so opening it from
 * the avatar showed them empty and the save refused to go through.
 */

import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import AppImage from '../../components/AppImage';
import Ionicons from '@react-native-vector-icons/ionicons';
import * as ImagePicker from 'expo-image-picker';
import { findLocationSelection, getImageUrl, type LocationSelection } from '@civic/domain';
import type { UserResponse } from '@civic/api-types';

import { BASE_URL } from '../../api/client';
import { notify, notifyError } from '../../lib/notify';
import { compressImage } from '../../utils/imageUtils';
import LocationCascadePicker, { EMPTY_LOCATION_SELECTION } from '../locations/LocationCascadePicker';
import { useLocationTree } from '../locations/useLocationTree';
import { profileApi } from './profile.api';
import ProfileSheet, { fieldStyles } from './ProfileSheet';

const LANGUAGE_OPTIONS = [
  { code: 'en', label: 'English' },
  { code: 'gu', label: 'Gujarati' },
  { code: 'hi', label: 'Hindi' },
] as const;

interface EditProfileModalProps {
  user: UserResponse;
  isVisible: boolean;
  onClose: () => void;
  onSaved: (user: UserResponse) => void;
  /** Opens the code-verified number change; the number is never edited here. */
  onChangePhone: () => void;
}

export default function EditProfileModal({ user, isVisible, onClose, onSaved, onChangePhone }: EditProfileModalProps) {
  const { tree } = useLocationTree({ enabled: isVisible });
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [language, setLanguage] = useState('en');
  const [location, setLocation] = useState<LocationSelection>(EMPTY_LOCATION_SELECTION);
  const [pickedPhotoUri, setPickedPhotoUri] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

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

  // The saved location, once the tree has loaded.
  const { district_id: savedDistrictId, taluka_id: savedTalukaId, ward_id: savedWardId } = user;
  useEffect(() => {
    if (!isVisible || !tree.length) return;
    setLocation(
      findLocationSelection(tree, { district_id: savedDistrictId, taluka_id: savedTalukaId, ward_id: savedWardId }),
    );
  }, [isVisible, tree, savedDistrictId, savedTalukaId, savedWardId]);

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
      notifyError(error, 'Could not open your photo library.');
    }
  };

  const uploadPhoto = async () => {
    if (!pickedPhotoUri) return;
    setIsUploadingPhoto(true);
    try {
      const formData = new FormData();
      // React Native's FormData takes a file descriptor object, not a Blob.
      formData.append('file', { uri: pickedPhotoUri, name: 'profile.jpg', type: 'image/jpeg' } as unknown as Blob);
      onSaved(await profileApi.uploadMyPhoto(formData));
      setPickedPhotoUri(null);
      notify.success('Profile photo updated.');
    } catch (error) {
      notifyError(error, 'Could not upload that photo.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const save = async () => {
    const missing = [];
    if (!name.trim()) missing.push('your name');
    if (!location.district) missing.push('a district');
    if (!location.taluka) missing.push('a taluka');
    if (!location.ward) missing.push('a ward');
    if (missing.length > 0 || !location.ward) {
      // One message with everything, not four alerts fixed one at a time.
      notify.error(`Still needed: ${missing.join(', ')}.`, 5000);
      return;
    }
    setIsSaving(true);
    try {
      const saved = await profileApi.updateMyProfile({
        name: name.trim(),
        email: email.trim() || undefined,
        ward_id: location.ward.id,
        language,
      });
      onSaved(saved);
      onClose();
      notify.success('Profile updated.');
    } catch (error) {
      notifyError(error, 'Could not update your profile.');
    } finally {
      setIsSaving(false);
    }
  };

  const photoUri = pickedPhotoUri ?? getImageUrl(user.profile_photo_url, BASE_URL);

  return (
    <ProfileSheet
      title="Edit Profile"
      isVisible={isVisible}
      isSaving={isSaving}
      saveLabel="Save Changes"
      onClose={onClose}
      onSave={save}
    >
      <View style={styles.photoSection}>
        <View style={styles.photoFrame}>
          {photoUri ? (
            <AppImage source={{ uri: photoUri }} style={styles.photo} contentFit="contain" />
          ) : (
            <View style={styles.photoPlaceholder}>
              <Ionicons name="image-outline" size={48} color="#d1d5db" />
              <Text style={styles.photoPlaceholderText}>No photo</Text>
            </View>
          )}
        </View>
        <TouchableOpacity style={styles.pickPhotoButton} onPress={pickPhoto} accessibilityRole="button">
          <Ionicons name="image" size={18} color="#fff" />
          <Text style={styles.photoButtonText}>Choose Photo</Text>
        </TouchableOpacity>
        {pickedPhotoUri && (
          <TouchableOpacity
            style={[styles.uploadPhotoButton, isUploadingPhoto && styles.busy]}
            onPress={uploadPhoto}
            disabled={isUploadingPhoto}
            accessibilityRole="button"
          >
            {isUploadingPhoto ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Ionicons name="cloud-upload-outline" size={18} color="#fff" />
                <Text style={styles.photoButtonText}>Upload Photo</Text>
              </>
            )}
          </TouchableOpacity>
        )}
      </View>

      <View style={fieldStyles.group}>
        <Text style={fieldStyles.label}>Full Name *</Text>
        <TextInput style={fieldStyles.input} value={name} onChangeText={setName} placeholder="Your full name" />
      </View>

      <View style={fieldStyles.group}>
        <Text style={fieldStyles.label}>Phone</Text>
        <View style={styles.phoneRow}>
          <Text style={styles.phoneValue}>{user.phone || 'Not added yet'}</Text>
          <TouchableOpacity
            style={styles.changePhoneButton}
            onPress={() => {
              onClose();
              onChangePhone();
            }}
            accessibilityRole="button"
          >
            <Text style={styles.changePhoneText}>{user.phone ? 'Change' : 'Add'}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={fieldStyles.group}>
        <Text style={fieldStyles.label}>Email</Text>
        <TextInput
          style={fieldStyles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="your@email.com"
          keyboardType="email-address"
          autoCapitalize="none"
        />
      </View>

      <LocationCascadePicker selection={location} onChange={setLocation} isRequired />

      <View style={fieldStyles.group}>
        <Text style={fieldStyles.label}>Language Preference</Text>
        <View style={styles.languageRow}>
          {LANGUAGE_OPTIONS.map((option) => {
            const isSelected = language === option.code;
            return (
              <TouchableOpacity
                key={option.code}
                style={[styles.languageButton, isSelected && styles.languageButtonSelected]}
                onPress={() => setLanguage(option.code)}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
              >
                <Text style={[styles.languageText, isSelected && styles.languageTextSelected]}>{option.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </ProfileSheet>
  );
}

const styles = StyleSheet.create({
  photoSection: { paddingBottom: 20, borderBottomWidth: 1, borderBottomColor: '#f9fafb', marginBottom: 16 },
  photoFrame: {
    height: 300,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  photo: { width: '100%', height: '100%' },
  photoPlaceholder: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' },
  photoPlaceholderText: { fontSize: 12, color: '#d1d5db', marginTop: 8 },
  pickPhotoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#1a56db',
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  uploadPhotoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#059669',
    paddingVertical: 12,
    borderRadius: 8,
  },
  photoButtonText: { fontSize: 14, color: '#fff', fontWeight: '600' },
  busy: { opacity: 0.6 },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#f9fafb',
  },
  phoneValue: { fontSize: 15, color: '#374151' },
  changePhoneButton: { backgroundColor: '#eff6ff', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  changePhoneText: { fontSize: 13, color: '#1a56db', fontWeight: '600' },
  languageRow: { flexDirection: 'row', gap: 8 },
  languageButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
    alignItems: 'center',
  },
  languageButtonSelected: { backgroundColor: '#1a56db', borderColor: '#1a56db' },
  languageText: { fontSize: 13, fontWeight: '600', color: '#6b7280' },
  languageTextSelected: { color: '#fff' },
});
