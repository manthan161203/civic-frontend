import { useState, useEffect } from 'react';
import { StyleSheet, View, Text, BackHandler, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import Button from '../../src/components/ui/Button';
import Icon from '../../src/components/ui/Icon';
import TextField from '../../src/components/ui/TextField';
import AuthLayout from '../../src/features/auth/AuthLayout';
import { useTheme } from '../../src/theme';
import { useUiStore } from '../../src/store/uiStore';
import { useAuthStore } from '../../src/store/authStore';
import { authApi } from '../../src/features/auth/auth.api';
import { notify } from '../../src/lib/notify';
import { t as translateNow, useT } from '../../src/i18n';
import { getErrorMessage } from '@civic/api-client';

const MIN_PASSWORD_LENGTH = 8;

export default function ChangePasswordScreen() {
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { addToast } = useUiStore();
  const { mustChangePassword, setSession, user } = useAuthStore();
  const theme = useTheme();
  const t = useT();
  // A forced first change, or an account made with a code or Google, has no current password to type.
  const hasPassword = user?.has_password !== false;
  const needsCurrentPassword = !mustChangePassword && hasPassword;
  const isSettingFirstPassword = mustChangePassword || !hasPassword;

  // Prevent back navigation if this is forced change
  // Only Android has a hardware back button; react-native-web reports BackHandler as unsupported.
  useEffect(() => {
    if (!mustChangePassword || Platform.OS !== 'android') return undefined;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      notify.info(translateNow('auth.changePassword.backBlocked'));
      return true;
    });

    return () => subscription.remove();
  }, [mustChangePassword]);

  const validateForm = () => {
    const newErrors = {};

    if (needsCurrentPassword && !form.currentPassword) {
      newErrors.currentPassword = t('auth.changePassword.currentRequired');
    }

    // New password
    if (form.newPassword.length < MIN_PASSWORD_LENGTH) {
      newErrors.newPassword = t('auth.common.passwordTooShort', { min: MIN_PASSWORD_LENGTH });
    }

    // Confirm password
    if (form.newPassword !== form.confirmPassword) {
      newErrors.confirmPassword = t('auth.common.passwordsDiffer');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChangePassword = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const tokens = await authApi.changePassword(
        needsCurrentPassword ? form.currentPassword : null,
        form.newPassword,
        form.confirmPassword
      );

      /*
       * The change ends every session and clears the device's push token. The answer carries new
       * tokens for this device: storing them keeps the user signed in (they used to land on the
       * sign-in screen), reloads the profile and registers the push token again.
       */
      await setSession(tokens.access_token, tokens.refresh_token);
      addToast(
        isSettingFirstPassword ? t('auth.changePassword.doneSet') : t('auth.changePassword.doneChanged'),
        'success',
      );
      // The root layout leaves this screen alone, so it moves on itself.
      if (!mustChangePassword && router.canGoBack()) router.back();
      else router.replace(user?.role === 'worker' ? '/(worker)/' : '/(citizen)/');
    } catch (err) {
      const message = getErrorMessage(err, t('auth.changePassword.failed'));
      addToast(message, 'error');
      if (message.includes('Current password')) {
        setErrors({ currentPassword: t('auth.changePassword.currentWrong') });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title={
        mustChangePassword
          ? t('auth.changePassword.titleForced')
          : hasPassword
            ? t('auth.changePassword.titleChange')
            : t('auth.changePassword.titleFirst')
      }
      subtitle={
        mustChangePassword
          ? t('auth.changePassword.subtitleForced')
          : hasPassword
            ? t('auth.changePassword.subtitleChange')
            : t('auth.changePassword.subtitleFirst')
      }
      // A forced change has no way back: the account is not usable until it is done.
      onBack={!mustChangePassword && router.canGoBack() ? () => router.back() : undefined}
    >
      {mustChangePassword && (
        <View
          style={[styles.notice, { backgroundColor: theme.colors['warning-soft'], borderRadius: theme.radius.md }]}
          accessibilityRole="alert"
        >
          <Icon name="alert-triangle" size={20} color={theme.colors['warning-strong']} />
          <Text style={[theme.type.label, styles.noticeText, { color: theme.colors['warning-strong'] }]}>
            {t('auth.changePassword.forcedNotice')}
          </Text>
        </View>
      )}

      {needsCurrentPassword && (
        <TextField
          label={t('auth.changePassword.currentLabel')}
          placeholder={t('auth.changePassword.currentPlaceholder')}
          isSecret
          autoComplete="current-password"
          textContentType="password"
          value={form.currentPassword}
          onChangeText={(text) => setForm((f) => ({ ...f, currentPassword: text }))}
          error={errors.currentPassword}
        />
      )}
      <TextField
        label={t('auth.common.newPassword')}
        hint={t('auth.common.passwordHint', { min: MIN_PASSWORD_LENGTH })}
        placeholder={t('auth.common.passwordPlaceholder', { min: MIN_PASSWORD_LENGTH })}
        isSecret
        autoComplete="new-password"
        textContentType="newPassword"
        value={form.newPassword}
        onChangeText={(text) => setForm((f) => ({ ...f, newPassword: text }))}
        error={errors.newPassword}
      />
      <TextField
        label={t('auth.common.confirmPassword')}
        placeholder={t('auth.common.confirmPasswordPlaceholder')}
        isSecret
        autoComplete="new-password"
        textContentType="newPassword"
        value={form.confirmPassword}
        onChangeText={(text) => setForm((f) => ({ ...f, confirmPassword: text }))}
        onSubmitEditing={handleChangePassword}
        returnKeyType="go"
        error={errors.confirmPassword}
      />

      <Button onPress={handleChangePassword} isLoading={loading} size="lg" loadingText={t('common.words.saving')}>
        {mustChangePassword
          ? t('auth.changePassword.submitForced')
          : hasPassword
            ? t('auth.changePassword.titleChange')
            : t('auth.changePassword.submitFirst')}
      </Button>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  notice: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  noticeText: { flex: 1 },
});
