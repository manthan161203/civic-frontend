/** One card of the issue screen: a white card on the canvas with an optional heading. */

import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../../../theme';

interface DetailSectionProps {
  title?: string;
  children: ReactNode;
}

export default function DetailSection({ title, children }: DetailSectionProps) {
  const theme = useTheme();
  return (
    <View
      style={[
        styles.section,
        theme.elevation[1],
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.lg,
          padding: theme.space[4],
        },
      ]}
    >
      {title && (
        <Text style={[theme.type.heading, theme.fonts.bold, styles.title, { color: theme.colors.ink }]} accessibilityRole="header">
          {title}
        </Text>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 12, borderWidth: StyleSheet.hairlineWidth },
  title: { marginBottom: 12 },
});
