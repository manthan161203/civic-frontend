import { View, Text, StyleSheet, Linking } from 'react-native';
import { useAuthStore } from '../src/store/authStore';
import { useRouter } from 'expo-router';
import Button from '../src/components/ui/Button';
import IconTile from '../src/components/ui/IconTile';
import AuthLayout from '../src/features/auth/AuthLayout';
import { ADMIN_CONSOLE_URL } from '../src/config/env';
import { useTheme } from '../src/theme';

const ROLE_LABELS = {
  ward_admin: 'Ward Admin',
  taluka_admin: 'Taluka Admin',
  district_admin: 'District Admin',
  admin: 'Super Admin',
};

export default function AdminBlockedScreen() {
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const theme = useTheme();

  const openAdminPanel = () => {
    if (ADMIN_CONSOLE_URL) Linking.openURL(ADMIN_CONSOLE_URL).catch(() => {});
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  const roleLabel = ROLE_LABELS[user?.role] || user?.role || 'Admin';

  return (
    <AuthLayout title="Admin Access Detected">
      <View style={styles.intro}>
        <IconTile icon="shield-check" tone="primary" size={56} />
        <Text style={[theme.type.body, styles.flex, { color: theme.colors['ink-muted'] }]}>
          You&apos;re signed in as <Text style={[theme.fonts.bold, { color: theme.colors.primary }]}>{roleLabel}</Text>.
        </Text>
      </View>
      <Text style={[theme.type.body, { color: theme.colors['ink-muted'] }]}>
        The mobile app is for citizens and field workers only. Please use the{' '}
        <Text style={[theme.fonts.semibold, { color: theme.colors.primary }]}>Civic Seva admin console</Text> to manage
        issues, workers, and analytics.
      </Text>

      {ADMIN_CONSOLE_URL ? (
        <Button icon="external-link" size="lg" onPress={openAdminPanel}>
          Open Admin Panel
        </Button>
      ) : null}
      <Button icon="log-out" variant="secondary" size="lg" onPress={handleLogout}>
        Sign Out
      </Button>

      {user?.name && (
        <Text style={[theme.type.caption, styles.footer, { color: theme.colors['ink-subtle'] }]}>
          Signed in as {user.name}
        </Text>
      )}
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  intro: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  flex: { flex: 1 },
  footer: { textAlign: 'center' },
});
