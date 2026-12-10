/**
 * The frame every sign-in and account screen shares: the canvas, the logo, an optional back
 * link, a heading and a card for the form, scrolling above the keyboard and no wider than a
 * phone on a large screen.
 */

import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';

import CivicLogo from '../../components/CivicLogo';
import { useTheme } from '../../theme';

interface AuthLayoutProps {
  title?: string;
  subtitle?: string;
  /** Shows a back link above the heading. */
  onBack?: () => void;
  backLabel?: string;
  children: ReactNode;
  footer?: ReactNode;
}

export default function AuthLayout({ title, subtitle, onBack, backLabel = 'Back', children, footer }: AuthLayoutProps) {
  const theme = useTheme();
  return (
    <KeyboardAvoidingView
      style={[styles.fill, { backgroundColor: theme.colors.canvas }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
        {onBack ? (
          <Pressable onPress={onBack} style={styles.back} accessibilityRole="button" accessibilityLabel={backLabel}>
            <Ionicons name="arrow-back" size={20} color={theme.colors.primary} />
            <Text style={[theme.type.label, { color: theme.colors.primary }]}>{backLabel}</Text>
          </Pressable>
        ) : null}
        <View style={styles.logo}>
          <CivicLogo size="md" showText darkMode={theme.scheme === 'dark'} />
        </View>
        <View
          style={[
            styles.card,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radius.xl },
            theme.elevation[2],
          ]}
        >
          {title ? (
            <Text style={[theme.type.title, { color: theme.colors.ink }]} accessibilityRole="header">
              {title}
            </Text>
          ) : null}
          {subtitle ? <Text style={[theme.type.body, { color: theme.colors['ink-muted'] }]}>{subtitle}</Text> : null}
          {children}
        </View>
        {footer}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  inner: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 20, maxWidth: 480, width: '100%', alignSelf: 'center' },
  back: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, alignSelf: 'flex-start' },
  logo: { alignItems: 'center' },
  card: { padding: 20, gap: 14, borderWidth: StyleSheet.hairlineWidth },
});
