import { View, Text, StyleSheet, Linking } from 'react-native';
import { useAuthStore } from '../src/store/authStore';
import { useRouter } from 'expo-router';
import { getRoleLabel } from '@civic/domain';
import Button from '../src/components/ui/Button';
import IconTile from '../src/components/ui/IconTile';
import AuthLayout from '../src/features/auth/AuthLayout';
import { ADMIN_CONSOLE_URL } from '../src/config/env';
import { splitAtPlaceholder, useLanguage, useT } from '../src/i18n';
import { useTheme } from '../src/theme';

export default function AdminBlockedScreen() {
  const { user, logout } = useAuthStore();
  const router = useRouter();
  const theme = useTheme();
  const t = useT();
  const language = useLanguage();

  const openAdminPanel = () => {
    if (ADMIN_CONSOLE_URL) Linking.openURL(ADMIN_CONSOLE_URL).catch(() => {});
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  const roleLabel = getRoleLabel(user?.role, language) || t('common.adminBlocked.fallbackRole');
  // The role and the console name are drawn in bold inside the sentence, wherever each
  // language's grammar puts them.
  const [beforeRole, afterRole] = splitAtPlaceholder(t('common.adminBlocked.signedInAsRole'), 'role');
  const [beforeConsole, afterConsole] = splitAtPlaceholder(t('common.adminBlocked.useConsole'), 'console');

  return (
    <AuthLayout title={t('common.adminBlocked.title')}>
      <View style={styles.intro}>
        <IconTile icon="shield-check" tone="primary" size={56} />
        <Text style={[theme.type.body, styles.flex, { color: theme.colors['ink-muted'] }]}>
          {beforeRole}
          <Text style={[theme.fonts.bold, { color: theme.colors.primary }]}>{roleLabel}</Text>
          {afterRole}
        </Text>
      </View>
      <Text style={[theme.type.body, { color: theme.colors['ink-muted'] }]}>
        {beforeConsole}
        <Text style={[theme.fonts.semibold, { color: theme.colors.primary }]}>
          {t('common.adminBlocked.consoleName')}
        </Text>
        {afterConsole}
      </Text>

      {ADMIN_CONSOLE_URL ? (
        <Button icon="external-link" size="lg" onPress={openAdminPanel}>
          {t('common.adminBlocked.openConsole')}
        </Button>
      ) : null}
      <Button icon="log-out" variant="secondary" size="lg" onPress={handleLogout}>
        {t('common.actions.signOut')}
      </Button>

      {user?.name && (
        <Text style={[theme.type.caption, styles.footer, { color: theme.colors['ink-subtle'] }]}>
          {t('common.adminBlocked.signedInAsName', { name: user.name })}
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
