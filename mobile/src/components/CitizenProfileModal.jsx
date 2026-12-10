import React, { useState, useEffect } from 'react';
import {
  View, Text, Modal, TouchableOpacity, StyleSheet,
  ScrollView, TextInput, ActivityIndicator, Alert,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import { findLocationSelection, isValidEmail } from '@civic/domain';
import LocationCascadePicker, { EMPTY_LOCATION_SELECTION } from '../features/locations/LocationCascadePicker';
import { useLocationTree } from '../features/locations/useLocationTree';
import { profileApi } from '../features/profile/profile.api';
import LoadingButton from './LoadingButton';
import { getErrorMessage } from '@civic/api-client';

const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिंदी' },
  { code: 'gu', label: 'ગુજરાતી' },
];

export default function CitizenProfileModal({ visible, onComplete, onCancel, user }) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [language, setLanguage] = useState('en');
  const [location, setLocation] = useState(EMPTY_LOCATION_SELECTION);
  const { district, taluka, ward } = location;
  const { tree: districts, isLoading: loading, error: treeError } = useLocationTree({ enabled: visible });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');


  // Pre-populate form with existing user data
  useEffect(() => {
    if (!visible || !user) return;
    
    if (user.name) setFullName(user.name);
    if (user.email) setEmail(user.email);
    if (user.language) setLanguage(user.language);
  }, [visible, user?.id]);

  // Pre-select the user's saved district, taluka and ward once the tree is in.
  useEffect(() => {
    if (!visible || !(user?.ward_id || user?.district_id) || !districts.length) return;
    setLocation(findLocationSelection(districts, user));
  }, [visible, user?.id, districts]);

  useEffect(() => {
    if (treeError) setError('Failed to load location data');
  }, [treeError]);

  const validateEmail = (email) => {
    return isValidEmail(email);
  };

  const handleSave = async () => {
    // Validation
    if (!fullName.trim()) {
      setError('Please enter your full name');
      return;
    }
    if (!email.trim()) {
      setError('Please enter your email');
      return;
    }
    if (!validateEmail(email)) {
      setError('Please enter a valid email address');
      return;
    }
    if (!district) {
      setError('Please select a district');
      return;
    }
    if (!taluka) {
      setError('Please select a taluka');
      return;
    }
    if (!ward) {
      setError('Please select a ward');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await profileApi.updateMyProfile({
        name: fullName.trim(),
        email: email.trim(),
        language,
        ward_id: ward.id,
      });
      // Small delay to ensure backend fully processes the update
      await new Promise(resolve => setTimeout(resolve, 500));
      setSaving(false);
      onComplete?.();
    } catch (err) {
      setSaving(false);
      const msg = getErrorMessage(err, 'Failed to save profile. Please try again.');
      setError(msg);
    }
  };

  if (!visible) return null;

  return (
    <Modal animationType="slide" transparent={true} visible={visible}>
      <View style={styles.overlay}>
        <KeyboardAvoidingView
          style={styles.modalContainer}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.header}>
            <View style={styles.headerContent}>
              <Text style={styles.title}>Complete Your Profile</Text>
              <Text style={styles.subtitle}>Fill in all required fields</Text>
            </View>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={onCancel}
              disabled={saving}
            >
              <Ionicons name="close" size={24} color="#6b7280" />
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.centerLoader}>
              <ActivityIndicator size="large" color="#059669" />
            </View>
          ) : (
            <ScrollView
              style={styles.form}
              contentContainerStyle={styles.formContent}
              showsVerticalScrollIndicator={true}
            >
              {/* Full Name */}
              <View style={styles.field}>
                <Text style={styles.label}>Full Name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Your name"
                  value={fullName}
                  onChangeText={setFullName}
                  editable={!saving}
                  placeholderTextColor="#9ca3af"
                />
              </View>

              {/* Email */}
              <View style={styles.field}>
                <Text style={styles.label}>Email *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="your@email.com"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  editable={!saving}
                  placeholderTextColor="#9ca3af"
                />
              </View>

              {/* Language */}
              <View style={styles.field}>
                <Text style={styles.label}>Language *</Text>
                <View style={styles.languageButtons}>
                  {LANGUAGES.map((lang) => (
                    <TouchableOpacity
                      key={lang.code}
                      style={[
                        styles.langBtn,
                        language === lang.code && styles.langBtnActive,
                      ]}
                      onPress={() => setLanguage(lang.code)}
                      disabled={saving}
                    >
                      <Text
                        style={[
                          styles.langBtnText,
                          language === lang.code && styles.langBtnTextActive,
                        ]}
                      >
                        {lang.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <LocationCascadePicker selection={location} onChange={setLocation} isRequired />

              {/* Error */}
              {error ? (
                <View style={styles.errorBox}>
                  <Ionicons name="alert-circle" size={16} color="#dc2626" />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}
            </ScrollView>
          )}

          {/* Save Button */}
          <View style={styles.footer}>
            <LoadingButton
              isLoading={saving}
              onPress={handleSave}
              disabled={loading}
              variant="primary"
              size="lg"
              loadingText="Saving..."
            >
              Complete
            </LoadingButton>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    maxHeight: '85%',
    minHeight: '70%',
    width: '100%',
    flexShrink: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
    backgroundColor: '#fff',
  },
  headerContent: {
    flex: 1,
  },
  cancelBtn: {
    padding: 8,
    marginLeft: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 12,
    color: '#6b7280',
  },
  form: {
    flex: 1,
    paddingHorizontal: 16,
  },
  formContent: {
    paddingTop: 12,
    paddingBottom: 16,
  },
  field: {
    marginBottom: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 6,
    paddingVertical: 9,
    paddingHorizontal: 11,
    fontSize: 14,
    backgroundColor: '#fff',
    color: '#111827',
  },
  languageButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  langBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 6,
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  langBtnActive: {
    backgroundColor: '#059669',
    borderColor: '#059669',
  },
  langBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
  },
  langBtnTextActive: {
    color: '#fff',
  },
  errorBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#fee2e2',
    borderLeftWidth: 3,
    borderLeftColor: '#dc2626',
    padding: 10,
    borderRadius: 4,
    marginBottom: 12,
    alignItems: 'flex-start',
  },
  errorText: {
    flex: 1,
    fontSize: 12,
    color: '#991b1b',
    fontWeight: '500',
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
    backgroundColor: '#fff',
  },
  saveBtn: {
    backgroundColor: '#059669',
    borderRadius: 6,
    paddingVertical: 11,
    alignItems: 'center',
  },
  saveBtnDisabled: {
    opacity: 0.6,
  },
  saveBtnText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  centerLoader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 48,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6b7280',
  },
});
