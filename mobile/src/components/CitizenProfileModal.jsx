import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { APP_LANGUAGES, isValidEmail } from '@civic/domain';
import LocationCascadePicker, { EMPTY_LOCATION_SELECTION } from '../features/locations/LocationCascadePicker';
import { useSavedLocationSelection } from '../features/locations/locations.queries';
import { profileApi } from '../features/profile/profile.api';
import { getErrorMessage } from '@civic/api-client';
import { setLanguage as setAppLanguage, useT } from '../i18n';
import { useTheme } from '../theme';
import Button from './ui/Button';
import Chip from './ui/Chip';
import Icon from './ui/Icon';
import Sheet from './ui/Sheet';
import TextField from './ui/TextField';

export default function CitizenProfileModal({ visible, onComplete, onCancel, user }) {
  const theme = useTheme();
  const t = useT();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [language, setLanguage] = useState('en');
  const [location, setLocation] = useState(EMPTY_LOCATION_SELECTION);
  const { district, taluka, ward } = location;
  const savedSelection = useSavedLocationSelection(
    {
      district_id: user?.district_id,
      taluka_id: user?.taluka_id,
      ward_id: user?.ward_id,
      ward_name: user?.ward,
    },
    { enabled: visible },
  );
  const loading = savedSelection.isLoading;
  const savedLocation = savedSelection.data;
  const treeError = savedSelection.error;

  const [saving, setSaving] = useState(false);
  // A check of our own is kept as its translation key, so a language tapped here redraws it;
  // the server's own words are kept as they came.
  const [error, setError] = useState(null);


  // Pre-populate form with existing user data
  useEffect(() => {
    if (!visible || !user) return;
    
    if (user.name) setFullName(user.name);
    if (user.email) setEmail(user.email);
    if (user.language) setLanguage(user.language);
  }, [visible, user?.id]);

  // Pre-select the user's saved district, taluka and ward once their levels are in.
  useEffect(() => {
    if (visible && savedLocation) setLocation(savedLocation);
  }, [visible, savedLocation]);

  useEffect(() => {
    if (treeError) setError({ key: 'components.citizenProfile.errors.placesLoadFailed' });
  }, [treeError]);

  const validateEmail = (email) => {
    return isValidEmail(email);
  };

  const handleSave = async () => {
    // Validation
    if (!fullName.trim()) {
      setError({ key: 'components.citizenProfile.errors.nameRequired' });
      return;
    }
    if (!email.trim()) {
      setError({ key: 'components.citizenProfile.errors.emailRequired' });
      return;
    }
    if (!validateEmail(email)) {
      setError({ key: 'components.citizenProfile.errors.emailInvalid' });
      return;
    }
    if (!district) {
      setError({ key: 'components.citizenProfile.errors.districtRequired' });
      return;
    }
    if (!taluka) {
      setError({ key: 'components.citizenProfile.errors.talukaRequired' });
      return;
    }
    if (!ward) {
      setError({ key: 'components.citizenProfile.errors.wardRequired' });
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await profileApi.updateMyProfile({
        name: fullName.trim(),
        email: email.trim(),
        language,
        ward_id: ward.id,
        ward: ward.name,
      });
      // Small delay to ensure backend fully processes the update
      await new Promise(resolve => setTimeout(resolve, 500));
      setSaving(false);
      onComplete?.();
    } catch (err) {
      setSaving(false);
      setError({ message: getErrorMessage(err, t('components.citizenProfile.errors.saveFailed')) });
    }
  };

  if (!visible) return null;

  return (
    <Sheet
      isVisible={visible}
      // The sheet cannot be closed mid-save, as before.
      onClose={() => {
        if (saving) return;
        // Chosen but not saved: back to the saved language.
        setAppLanguage(user?.language);
        onCancel?.();
      }}
      title={t('components.citizenProfile.title')}
      subtitle={t('components.citizenProfile.subtitle')}
      footer={
        <Button
          isLoading={saving}
          onPress={handleSave}
          disabled={loading}
          size="lg"
          loadingText={t('common.words.saving')}
          isFullWidth
        >
          {t('components.citizenProfile.submit')}
        </Button>
      }
    >
      {loading ? (
        <View style={styles.centerLoader}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      ) : (
        <>
          <TextField
            label={t('components.citizenProfile.nameLabel')}
            placeholder={t('components.citizenProfile.namePlaceholder')}
            value={fullName}
            onChangeText={setFullName}
            editable={!saving}
            autoComplete="name"
          />
          <TextField
            label={t('components.citizenProfile.emailLabel')}
            placeholder={t('components.citizenProfile.emailPlaceholder')}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            editable={!saving}
          />

          <View style={styles.field}>
            <Text style={[theme.type.label, { color: theme.colors['ink-muted'] }]}>{t('common.words.language')}</Text>
            <View style={styles.languageButtons}>
              {APP_LANGUAGES.map((lang) => (
                <Chip
                  key={lang.code}
                  label={lang.nativeName}
                  variant="choice"
                  isSelected={language === lang.code}
                  onPress={() => {
                    if (saving) return;
                    setLanguage(lang.code);
                    // The app switches at once, so the reader sees the language they chose.
                    setAppLanguage(lang.code);
                  }}
                />
              ))}
            </View>
          </View>

          <LocationCascadePicker selection={location} onChange={setLocation} isRequired />

          {error ? (
            <View
              style={[styles.errorBox, { backgroundColor: theme.colors['danger-soft'], borderRadius: theme.radius.sm }]}
              accessibilityRole="alert"
            >
              <Icon name="alert-circle" size={16} color={theme.colors.danger} />
              <Text style={[theme.type.label, theme.fonts.medium, styles.errorText, { color: theme.colors['danger-strong'] }]}>
                {error.key ? t(error.key) : error.message}
              </Text>
            </View>
          ) : null}
        </>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  field: { gap: 8 },
  languageButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  errorBox: { flexDirection: 'row', gap: 8, padding: 12, alignItems: 'flex-start' },
  errorText: { flex: 1 },
  centerLoader: { justifyContent: 'center', alignItems: 'center', paddingVertical: 48 },
});
