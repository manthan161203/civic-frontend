/**
 * The bottom sheet the issue actions open in (report, dispute, survey, worker complaint): the
 * shared ui/Sheet with a title, the fields, and one submit button pinned under them. The fields
 * use `useSheetStyles()`.
 */

import { useMemo, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { t, useT } from '@/i18n';

import Button from '../../../components/ui/Button';
import Icon from '../../../components/ui/Icon';
import Sheet from '../../../components/ui/Sheet';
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
  const translate = useT();
  return (
    <Sheet
      isVisible={isVisible}
      onClose={onClose}
      title={title}
      footer={
        <Button
          variant={submitTone === 'danger' ? 'danger' : 'primary'}
          size="lg"
          isFullWidth
          isLoading={isSubmitting}
          loadingText={translate('issue.sheet.sending')}
          onPress={onSubmit}
        >
          {submitLabel}
        </Button>
      }
    >
      <View>{children}</View>
    </Sheet>
  );
}

/** Inline validation, because an alert stacked on a sheet is two dismissals to get back to the field. */
export function FieldError({ message }: { message: string }) {
  const sheetStyles = useSheetStyles();
  const theme = useTheme();
  if (!message) return null;
  return (
    <View style={sheetStyles.errorRow} accessibilityRole="alert">
      <Icon name="alert-circle" size={14} color={theme.colors.danger} />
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
      <Text style={[sheetStyles.choiceText, isSelected && sheetStyles.choiceTextSelected]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

/** "Add a little more — 3 more characters needed." */
export function describeShortfall(text: string, minimumLength: number): string {
  const missing = minimumLength - text.trim().length;
  if (missing <= 0) return '';
  return t('issue.sheet.shortfall', { count: missing });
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
      paddingHorizontal: 16,
      borderRadius: theme.radius.full,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    choiceWide: { flex: 1, alignItems: 'center' },
    choiceSelected: { borderColor: colors.primary, borderWidth: 1.5, backgroundColor: colors['primary-soft'] },
    choiceText: { ...theme.type.label, color: colors['ink-muted'] },
    choiceTextSelected: { ...theme.fonts.bold, color: colors.primary },
    textArea: {
      ...theme.type.body,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: theme.radius.md,
      paddingHorizontal: 14,
      paddingVertical: 12,
      color: colors.ink,
      backgroundColor: colors['surface-alt'],
      minHeight: 88,
      textAlignVertical: 'top',
    },
    textAreaInvalid: { borderColor: colors.danger, borderWidth: 1.5 },
    errorRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
    errorText: { ...theme.type.caption, flex: 1, color: colors.danger },
  });
}

// Keyed by the theme itself: each colour scheme has a theme per font face, and the face follows
// the language, so a scheme alone would keep the old language's weights.
const sheetStylesByTheme = new WeakMap<Theme, ReturnType<typeof buildSheetStyles>>();

/** The field styles every action sheet shares, for the current colour scheme. */
export function useSheetStyles() {
  const theme = useTheme();
  return useMemo(() => {
    const cached = sheetStylesByTheme.get(theme);
    if (cached) return cached;
    const built = buildSheetStyles(theme);
    sheetStylesByTheme.set(theme, built);
    return built;
  }, [theme]);
}
