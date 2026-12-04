/**
 * The bottom sheet the issue actions open in (report, dispute, survey, worker complaint): a
 * title with a close button, the fields, and one submit button. Themed for light and dark;
 * the fields use `useSheetStyles()`.
 */

import { useMemo, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';

import { useTheme, type Theme } from '../../../theme';

type SubmitTone = 'primary' | 'danger';

interface ActionSheetProps {
  title: string;
  isVisible: boolean;
  isSubmitting: boolean;
  submitLabel: string;
  /** Danger for reports and complaints; primary for everything else. */
  submitTone?: SubmitTone;
  onClose: () => void;
  onSubmit: () => void;
  children: ReactNode;
}

export default function ActionSheet({
  title,
  isVisible,
  isSubmitting,
  submitLabel,
  submitTone = 'primary',
  onClose,
  onSubmit,
  children,
}: ActionSheetProps) {
  const theme = useTheme();
  return (
    <Modal visible={isVisible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.overlay} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" accessibilityRole="button" />
        <View
          style={[
            styles.sheet,
            { backgroundColor: theme.colors['surface-raised'], borderTopLeftRadius: theme.radius.xl, borderTopRightRadius: theme.radius.xl },
          ]}
          accessibilityViewIsModal
        >
          <View style={styles.header}>
            <Text style={[theme.type.title, { color: theme.colors.ink }]} accessibilityRole="header">
              {title}
            </Text>
            <Pressable
              onPress={onClose}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Close"
              style={styles.close}
            >
              <Ionicons name="close" size={24} color={theme.colors['ink-muted']} />
            </Pressable>
          </View>
          {children}
          <Pressable
            style={({ pressed }) => [
              styles.submit,
              {
                backgroundColor: submitTone === 'danger' ? theme.colors.danger : theme.colors.primary,
                borderRadius: theme.radius.lg,
              },
              (isSubmitting || pressed) && styles.dimmed,
            ]}
            onPress={onSubmit}
            disabled={isSubmitting}
            accessibilityRole="button"
            accessibilityState={{ busy: isSubmitting, disabled: isSubmitting }}
          >
            <Text style={[theme.type.label, styles.submitText, { color: theme.colors['on-solid'] }]}>
              {isSubmitting ? 'Sending…' : submitLabel}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Inline validation, because an alert stacked on a sheet is two dismissals to get back to the field. */
export function FieldError({ message }: { message: string }) {
  const sheetStyles = useSheetStyles();
  const theme = useTheme();
  if (!message) return null;
  return (
    <View style={sheetStyles.errorRow} accessibilityRole="alert">
      <Ionicons name="alert-circle" size={14} color={theme.colors.danger} />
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
  const sheetStyles = useSheetStyles();
  return (
    <Pressable
      style={[sheetStyles.choice, isWide && sheetStyles.choiceWide, isSelected && sheetStyles.choiceSelected]}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: isSelected }}
    >
      <Text style={[sheetStyles.choiceText, isSelected && sheetStyles.choiceTextSelected]}>{label}</Text>
    </Pressable>
  );
}

/** "Add a little more — 3 more characters needed." */
export function describeShortfall(text: string, minimumLength: number): string {
  const missing = minimumLength - text.trim().length;
  if (missing <= 0) return '';
  return `Add a little more — ${missing} more character${missing === 1 ? '' : 's'} needed.`;
}

function buildSheetStyles(theme: Theme) {
  const { colors } = theme;
  return StyleSheet.create({
    hint: { ...theme.type.body, color: colors['ink-muted'], marginBottom: 12 },
    label: { ...theme.type.label, color: colors['ink-muted'], marginBottom: 8, marginTop: 14 },
    choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    choice: {
      minHeight: 44,
      justifyContent: 'center',
      paddingHorizontal: 14,
      borderRadius: theme.radius.full,
      borderWidth: 1.5,
      borderColor: colors.border,
      backgroundColor: colors['surface-alt'],
    },
    choiceWide: { flex: 1, alignItems: 'center' },
    choiceSelected: { borderColor: colors.primary, backgroundColor: colors['primary-soft'] },
    choiceText: { ...theme.type.label, color: colors['ink-muted'] },
    choiceTextSelected: { color: colors.primary },
    textArea: {
      ...theme.type.body,
      borderWidth: 1,
      borderColor: colors['border-strong'],
      borderRadius: theme.radius.md,
      paddingHorizontal: 12,
      paddingVertical: 10,
      color: colors.ink,
      backgroundColor: colors.surface,
      minHeight: 88,
      textAlignVertical: 'top',
    },
    textAreaInvalid: { borderColor: colors.danger, borderWidth: 1.5 },
    errorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
    errorText: { ...theme.type.caption, flex: 1, color: colors.danger },
  });
}

const sheetStylesByScheme = new Map<string, ReturnType<typeof buildSheetStyles>>();

/** The field styles every action sheet shares, for the current colour scheme. */
export function useSheetStyles() {
  const theme = useTheme();
  return useMemo(() => {
    const cached = sheetStylesByScheme.get(theme.scheme);
    if (cached) return cached;
    const built = buildSheetStyles(theme);
    sheetStylesByScheme.set(theme.scheme, built);
    return built;
  }, [theme]);
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0, 0, 0, 0.5)' },
  sheet: { padding: 20, paddingBottom: 32, maxHeight: '90%' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  close: { width: 48, height: 48, alignItems: 'flex-end', justifyContent: 'center' },
  submit: { marginTop: 20, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
  dimmed: { opacity: 0.7 },
  submitText: { fontWeight: '700' },
});
