import { useMemo } from 'react';
import { StyleSheet } from 'react-native';

import { useTheme, type Theme } from '../../../theme';

function buildReportStyles(theme: Theme) {
  const { colors } = theme;
  return StyleSheet.create({
    /** One group of fields on a step: a card on the canvas. */
    section: {
      backgroundColor: colors.surface,
      borderRadius: theme.radius.lg,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      padding: 16,
      marginBottom: 12,
      ...theme.elevation[1],
    },
    question: { ...theme.type.heading, ...theme.fonts.bold, color: colors.ink, marginBottom: 4 },
    hint: { ...theme.type.body, color: colors['ink-muted'], marginBottom: 12 },
    label: { ...theme.type.label, color: colors['ink-muted'], marginTop: 14, marginBottom: 6 },
    input: {
      ...theme.type.body,
      ...theme.fonts.medium,
      minHeight: 54,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: theme.radius.md,
      paddingHorizontal: 16,
      paddingVertical: 12,
      color: colors.ink,
      backgroundColor: colors['surface-alt'],
    },
    inputInvalid: { borderColor: colors.danger, borderWidth: 1.5 },
    error: { ...theme.type.caption, color: colors.danger, marginTop: 6 },
  });
}

const stylesByScheme = new Map<string, ReturnType<typeof buildReportStyles>>();

/** The card, question, hint, label and field styles every report step shares. */
export function useReportStyles() {
  const theme = useTheme();
  return useMemo(() => {
    const cached = stylesByScheme.get(theme.scheme);
    if (cached) return cached;
    const built = buildReportStyles(theme);
    stylesByScheme.set(theme.scheme, built);
    return built;
  }, [theme]);
}
