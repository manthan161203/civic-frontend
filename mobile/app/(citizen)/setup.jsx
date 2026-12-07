/**
 * Setup Screen — shown after first login when profile is incomplete.
 * Full-screen version of the "Welcome to Civic" modal from profile.jsx.
 * Fields: Name, Email, District → Taluka → Ward, Home Location, Language.
 */
import { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator, BackHandler, KeyboardAvoidingView, Platform,
} from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../src/store/authStore';
import { profileApi } from '../../src/features/profile/profile.api';
import { isValidEmail } from '@civic/domain';
import AddressPicker from '../../src/features/locations/AddressPicker';
import LocationCascadePicker, { EMPTY_LOCATION_SELECTION } from '../../src/features/locations/LocationCascadePicker';
import { notify, notifyError } from '../../src/lib/notify';
import haptics from '../../src/lib/haptics';

/**
 * Validation lives beside the field it is about.
 *
 * This screen used to answer every mistake with `Alert.alert('Error', …)` — a
 * modal that names the problem, then vanishes when you dismiss it, leaving you
 * to remember which of six fields it meant. On a form you cannot skip (the hard
 * back button is disabled during setup) that is the difference between fixing
 * one field and re-reading the whole thing.
 */
function FieldError({ message }) {
  if (!message) return null;
  return (
    <View style={styles.fieldErrorRow}>
      <Ionicons name="alert-circle" size={13} color="#dc2626" />
      <Text style={styles.fieldErrorText}>{message}</Text>
    </View>
  );
}

export default function SetupScreen() {
  const router = useRouter();
  const { user, updateUser } = useAuthStore();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [language, setLanguage] = useState(user?.language || 'en');
  const [saving, setSaving] = useState(false);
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
    if (!name.trim()) found.name = 'Enter your full name.';
    if (!email.trim()) found.email = 'Enter your email address.';
    else if (!isValidEmail(email)) found.email = 'Check this address — it does not look right.';
    if (!location.ward) found.ward = 'Choose the ward you live in.';
    if (!homePoint) found.location = 'Set your home with GPS, search, or by dragging the pin.';

    if (Object.keys(found).length > 0) {
      setErrors(found);
      haptics.error();
      notify.error(
        Object.keys(found).length === 1
          ? 'One field still needs filling in.'
          : `${Object.keys(found).length} fields still need filling in.`,
      );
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
      notify.success('You’re all set.');
      router.replace('/(citizen)/');
    } catch (err) {
      notifyError(err, 'Could not save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
          <Ionicons name="hand-left" size={22} color="#1a56db" />
          <Text style={styles.title}>Welcome to Civic!</Text>
        </View>
        <Text style={styles.subtitle}>Set up your profile and home location to get started</Text>
      </View>

      {/* Scrollable Content */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView style={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        {/* Name */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Full Name *</Text>
          <TextInput
            style={[styles.fieldInput, errors.name && styles.fieldInputInvalid]}
            placeholder="Enter your full name"
            placeholderTextColor="#9ca3af"
            value={name}
            onChangeText={(v) => { setName(v); clearError('name'); }}
          />
          <FieldError message={errors.name} />
        </View>

        {/* Email */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Email *</Text>
          <TextInput
            style={[styles.fieldInput, errors.email && styles.fieldInputInvalid]}
            placeholder="Enter your email address"
            placeholderTextColor="#9ca3af"
            value={email}
            onChangeText={(v) => { setEmail(v); clearError('email'); }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <FieldError message={errors.email} />
        </View>

        <LocationCascadePicker
          selection={location}
          onChange={(selection) => {
            setLocation(selection);
            if (selection.ward) clearError('ward');
          }}
          isRequired
        />
        <FieldError message={errors.ward} />

        {/* Home Location */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Home Location *</Text>
          <Text style={styles.fieldHint}>Set your home so we can send relevant local alerts.</Text>
          <FieldError message={errors.location} />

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
                location: 'Address search is not working right now. Use "Use My Current Location" instead.',
              }))
            }
          />
        </View>

        {/* Language */}
        <View style={styles.fieldGroup}>
          <Text style={styles.fieldLabel}>Language Preference</Text>
          <View style={styles.langBtnRow}>
            {[{ code: 'en', label: 'English' }, { code: 'hi', label: 'हिंदी' }, { code: 'gu', label: 'ગુજરાતી' }].map(({ code, label }) => (
              <TouchableOpacity
                key={code}
                style={[styles.langBtn, language === code && styles.langBtnActive]}
                onPress={() => setLanguage(code)}
              >
                <Text style={[styles.langBtnText, language === code && styles.langBtnTextActive]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={{ height: 24 }} />
      </ScrollView>
      </KeyboardAvoidingView>

      {/* Footer */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.saveBtn, saving && { opacity: 0.6 }]}
          onPress={handleSave}
          disabled={saving}
        >
          {saving
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.saveBtnText}>Get Started</Text>}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { paddingHorizontal: 20, paddingTop: 56, paddingBottom: 20, borderBottomWidth: 1, borderBottomColor: '#f9fafb' },
  title: { fontSize: 20, fontWeight: '700', color: '#111827' },
  subtitle: { fontSize: 14, color: '#6b7280' },
  content: { flex: 1, paddingHorizontal: 20, paddingTop: 20 },
  footer: { paddingHorizontal: 20, paddingVertical: 16, borderTopWidth: 1, borderTopColor: '#f9fafb' },
  saveBtn: { backgroundColor: '#1a56db', borderRadius: 8, paddingVertical: 14, justifyContent: 'center', alignItems: 'center' },
  saveBtnText: { fontSize: 16, color: '#fff', fontWeight: '700' },

  fieldGroup: { marginBottom: 18 },
  fieldLabel: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 8 },
  fieldHint: { fontSize: 12, color: '#9ca3af', marginBottom: 8 },
  fieldInput: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 15, color: '#111827' },
  // Border alone would fail anyone who cannot distinguish the red; the message
  // below the field is what actually carries the meaning.
  fieldInputInvalid: { borderColor: '#dc2626', borderWidth: 1.5 },
  fieldErrorRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 },
  fieldErrorText: { flex: 1, fontSize: 12.5, color: '#dc2626', lineHeight: 17 },




  langBtnRow: { flexDirection: 'row', gap: 8 },
  langBtn: { flex: 1, paddingVertical: 9, borderRadius: 8, borderWidth: 1, borderColor: '#d1d5db', alignItems: 'center', backgroundColor: '#fff' },
  langBtnActive: { backgroundColor: '#1a56db', borderColor: '#1a56db' },
  langBtnText: { fontSize: 13, fontWeight: '600', color: '#6b7280' },
  langBtnTextActive: { color: '#fff' },
});
