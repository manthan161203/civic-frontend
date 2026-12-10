/** One card of the issue screen: a surface with an optional heading. */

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
    <View style={[styles.section, { backgroundColor: theme.colors.surface, padding: theme.space[4] }]}>
      {title && (
        <Text style={[theme.type.heading, styles.title, { color: theme.colors.ink }]} accessibilityRole="header">
          {title}
        </Text>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 8 },
  title: { marginBottom: 12 },
});
