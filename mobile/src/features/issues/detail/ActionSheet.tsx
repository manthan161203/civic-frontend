/**
 * The bottom sheet the issue actions open in (flag, dispute, survey, worker
 * complaint): a title with a close button, the fields, and one submit button.
 */

import type { ReactNode } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';

interface ActionSheetProps {
  title: string;
  isVisible: boolean;
  isSubmitting: boolean;
  submitLabel: string;
  submitColor?: string;
  onClose: () => void;
  onSubmit: () => void;
  children: ReactNode;
}

export default function ActionSheet({
  title,
  isVisible,
  isSubmitting,
  submitLabel,
  submitColor = '#ef4444',
  onClose,
  onSubmit,
  children,
}: ActionSheetProps) {
  return (
    <Modal visible={isVisible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={styles.title}>{title}</Text>
            <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel="Close">
              <Ionicons name="close" size={22} color="#6b7280" />
            </TouchableOpacity>
          </View>
          {children}
          <TouchableOpacity
            style={[styles.submit, { backgroundColor: submitColor }, isSubmitting && styles.busy]}
            onPress={onSubmit}
            disabled={isSubmitting}
            accessibilityRole="button"
          >
            <Text style={styles.submitText}>{isSubmitting ? 'Submitting…' : submitLabel}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

/** Inline validation, because an alert stacked on a sheet is two dismissals to get back to the field. */
export function FieldError({ message }: { message: string }) {
  if (!message) return null;
  return (
    <View style={sheetStyles.errorRow}>
      <Ionicons name="alert-circle" size={13} color="#dc2626" />
      <Text style={sheetStyles.errorText}>{message}</Text>
    </View>
  );
}

interface ChoiceProps {
  label: string;
  isSelected: boolean;
  onPress: () => void;
  isWide?: boolean;
}

/** One pill in a single-choice row. */
export function Choice({ label, isSelected, onPress, isWide = false }: ChoiceProps) {
  return (
    <TouchableOpacity
      style={[sheetStyles.choice, isWide && sheetStyles.choiceWide, isSelected && sheetStyles.choiceSelected]}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: isSelected }}
    >
      <Text style={[sheetStyles.choiceText, isSelected && sheetStyles.choiceTextSelected]}>{label}</Text>
    </TouchableOpacity>
  );
}

/** "Add a little more — 3 more characters needed." */
export function describeShortfall(text: string, minimumLength: number): string {
  const missing = minimumLength - text.trim().length;
  if (missing <= 0) return '';
  return `Add a little more — ${missing} more character${missing === 1 ? '' : 's'} needed.`;
}

export const sheetStyles = StyleSheet.create({
  hint: { fontSize: 13, color: '#6b7280', marginBottom: 12 },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginTop: 12,
  },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    backgroundColor: '#f9fafb',
  },
  choiceWide: { flex: 1, alignItems: 'center' },
  choiceSelected: { borderColor: '#1a56db', backgroundColor: '#eff6ff' },
  choiceText: { fontSize: 13, fontWeight: '600', color: '#6b7280', textTransform: 'capitalize' },
  choiceTextSelected: { color: '#1a56db' },
  textArea: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#111827',
    minHeight: 72,
    textAlignVertical: 'top',
  },
  textAreaInvalid: { borderColor: '#dc2626', borderWidth: 1.5 },
  errorRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 6 },
  errorText: { flex: 1, fontSize: 12.5, color: '#dc2626', lineHeight: 17 },
});

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    paddingBottom: 36,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 17, fontWeight: '700', color: '#111827' },
  submit: { marginTop: 20, borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
  busy: { opacity: 0.6 },
  submitText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
