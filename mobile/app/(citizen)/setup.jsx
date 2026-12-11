/**
 * Setup Screen — shown after first login when profile is incomplete.
 * Full-screen version of the "Welcome to Civic" modal from profile.jsx.
 * Fields: Name, Email, District → Taluka → Ward, Home Location, Language.
 */
import { useState, useEffect } from 'react';
import { View, Text, StyleSheet, BackHandler, Platform } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/store/authStore';
import { profileApi } from '../../src/features/profile/profile.api';
import { APP_LANGUAGES, isValidEmail } from '@civic/domain';
import AddressPicker from '../../src/features/locations/AddressPicker';
import LocationCascadePicker, { EMPTY_LOCATION_SELECTION } from '../../src/features/locations/LocationCascadePicker';
import Button from '../../src/components/ui/Button';
import Card from '../../src/components/ui/Card';
import Chip from '../../src/components/ui/Chip';
import Icon from '../../src/components/ui/Icon';
import ScreenHeader from '../../src/components/ui/ScreenHeader';
import TextField from '../../src/components/ui/TextField';
import { notify, notifyError } from '../../src/lib/notify';
import { haptics } from '../../src/lib/haptics';
import { useStatusBarStyle } from '../../src/lib/useStatusBarStyle';
import { setLanguage as setAppLanguage, useLanguage, useT } from '../../src/i18n';
import { useTheme } from '../../src/theme';

/** Space kept between the focused field and the keyboard. */
const KEYBOARD_GAP = 24;

/**
 * Validation lives beside the field it is about.
 *
 * This screen used to answer every mistake with `Alert.alert('Error', …)` — a
 * modal that names the problem, then vanishes when you dismiss it, leaving you
 * to remember which of six fields it meant. On a form you cannot skip (the hard
 * back button is disabled during setup) that is the difference between fixing
 * one field and re-reading the whole thing.
 */
function FieldError({ messageKey }) {
  const theme = useTheme();
  const t = useT();
  if (!messageKey) return null;
  return (
    <View style={styles.fieldErrorRow} accessibilityRole="alert">
      <Icon name="alert-circle" size={14} color={theme.colors.danger} />
      <Text style={[theme.type.caption, styles.flex, { color: theme.colors.danger }]}>{t(messageKey)}</Text>
    </View>
  );
}

/** One numbered part of the form: "1 About you", "2 Where you live", "3 Your home". */
function SetupSection({ number, title, children }) {
  const theme = useTheme();
  const { colors } = theme;
  return (
    <Card style={styles.section}>
      <View style={styles.sectionHeader}>
        <View style={[styles.stepDot, { backgroundColor: colors.primary, borderRadius: theme.radius.full }]}>
          <Text style={[theme.type.caption, theme.fonts.extrabold, { color: colors['on-primary'] }]}>{number}</Text>
        </View>
        <Text style={[theme.type.heading, theme.fonts.bold, { color: colors.ink }]} accessibilityRole="header">
          {title}
        </Text>
      </View>
      {children}
    </Card>
  );
}

export default function SetupScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { colors } = theme;
  const insets = useSafeAreaInsets();
  const t = useT();
  const { user, updateUser } = useAuthStore();

  // The screen starts with the brand gradient.
  useStatusBarStyle('light');

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  // A new citizen starts in the language the app already speaks (the device's, or the last one
  // chosen on this phone).
  const appLanguage = useLanguage();
  const [language, setLanguage] = useState(user?.language || appLanguage);
  const [saving, setSaving] = useState(false);
  // Each field's error as a translation key, so a language tapped below redraws it too.
  const [errors, setErrors] = useState({});

  // Clearing on edit rather than re-validating on every keystroke: nobody wants
  // to be told their email is invalid while they are still typing the domain.
  const clearError = (field) =>
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));

  // Area and home, through the shared pickers.
  const [location, setLocation] = useState(EMPTY_LOCATION_SELECTION);
  const [homePoint, setHomePoint] = useState(null);
  const [address, setAddress] = useState('');

  // Block hardware back during setup. Only Android has one; react-native-web reports
  // BackHandler as unsupported, which showed as an error toast on the web setup screen.
  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, []);

  const handleSave = async () => {
    // Collected all at once rather than returning on the first miss: four
    // sequential alerts, each fixed and re-submitted, was four round trips
    // through a form the user cannot leave.
    const found = {};
    if (!name.trim()) found.name = 'auth.setup.errors.nameRequired';
    if (!email.trim()) found.email = 'auth.setup.errors.emailRequired';
    else if (!isValidEmail(email)) found.email = 'auth.setup.errors.emailInvalid';
    if (!location.ward) found.ward = 'auth.setup.errors.wardRequired';
    if (!homePoint) found.location = 'auth.setup.errors.homeRequired';

    const missingCount = Object.keys(found).length;
    if (missingCount > 0) {
      setErrors(found);
      haptics.error();
      notify.error(t('auth.setup.missingFields', { count: missingCount }));
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        email: email.trim(),
        ward: location.ward.name,
        ward_id: location.ward.id,
        language,
        latitude: homePoint.latitude,
        longitude: homePoint.longitude,
      };
      updateUser(await profileApi.updateMyProfile(payload));
      notify.success(t('auth.setup.saved'));
      router.replace('/(citizen)/');
    } catch (err) {
      notifyError(err, t('auth.setup.saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.canvas }]}>
      <ScreenHeader
        variant="brand"
        eyebrow={t('auth.setup.eyebrow')}
        title={t('auth.setup.title')}
        subtitle={t('auth.setup.subtitle')}
      />

      {/* Scrollable content. The focused field scrolls above the keyboard (keyboard-controller). */}
      <View style={styles.flex}>
        <KeyboardAwareScrollView
          bottomOffset={KEYBOARD_GAP}
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <SetupSection number={1} title={t('auth.setup.aboutYou')}>
            <TextField
              label={t('auth.setup.nameLabel')}
              placeholder={t('auth.setup.namePlaceholder')}
              value={name}
              onChangeText={(v) => { setName(v); clearError('name'); }}
              error={errors.name ? t(errors.name) : undefined}
            />
            <TextField
              label={t('auth.setup.emailLabel')}
              placeholder={t('auth.setup.emailPlaceholder')}
              value={email}
              onChangeText={(v) => { setEmail(v); clearError('email'); }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              error={errors.email ? t(errors.email) : undefined}
            />
          </SetupSection>

          <SetupSection number={2} title={t('auth.setup.whereYouLive')}>
            <LocationCascadePicker
              selection={location}
              onChange={(selection) => {
                setLocation(selection);
                if (selection.ward) clearError('ward');
              }}
              isRequired
            />
            <FieldError messageKey={errors.ward} />
          </SetupSection>

          <SetupSection number={3} title={t('auth.setup.homeAndLanguage')}>
            <View style={styles.fieldGroup}>
              <Text style={[theme.type.label, { color: colors['ink-muted'] }]}>{t('auth.setup.homeLabel')}</Text>
              <Text style={[theme.type.caption, { color: colors['ink-subtle'] }]}>
                {t('auth.setup.homeHint')}
              </Text>
              <FieldError messageKey={errors.location} />

              <AddressPicker
                point={homePoint}
                address={address}
                onPointChange={(point) => {
                  setHomePoint(point);
                  clearError('location');
                }}
                onAddressChange={setAddress}
                onSearchFailed={() =>
                  // Inline as well as the toast: the toast fades, and on web, with no
                  // map to drag, this tells the user the way forward.
                  setErrors((previous) => ({
                    ...previous,
                    location: 'auth.setup.errors.searchFailed',
                  }))
                }
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[theme.type.label, { color: colors['ink-muted'] }]}>{t('auth.setup.languageLabel')}</Text>
              <View style={styles.langRow} accessibilityRole="radiogroup">
                {APP_LANGUAGES.map(({ code, nativeName }) => (
                  <Chip
                    key={code}
                    variant="choice"
                    label={nativeName}
                    isSelected={language === code}
                    onPress={() => {
                      setLanguage(code);
                      // The app switches at once, so the rest of setup reads in the chosen language.
                      setAppLanguage(code);
                    }}
                  />
                ))}
              </View>
            </View>
          </SetupSection>
        </KeyboardAwareScrollView>
      </View>

      {/* Footer */}
      <View
        style={[
          styles.footer,
          { backgroundColor: colors.surface, borderTopColor: colors.border, paddingBottom: Math.max(insets.bottom, 16) },
        ]}
      >
        <Button onPress={handleSave} isLoading={saving} loadingText={t('common.words.saving')} trailingIcon="arrow-right" size="lg" isFullWidth>
          {t('auth.setup.submit')}
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  content: { padding: 16, gap: 14 },
  section: { gap: 14 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepDot: { width: 26, height: 26, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  fieldGroup: { gap: 6 },
  fieldErrorRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  langRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
