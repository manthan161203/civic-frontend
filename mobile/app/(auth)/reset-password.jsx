import { useState } from 'react';
import { StyleSheet, Text, Pressable } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import Button from '../../src/components/ui/Button';
import TextField from '../../src/components/ui/TextField';
import AuthLayout from '../../src/features/auth/AuthLayout';
import { useTheme } from '../../src/theme';
import { useUiStore } from '../../src/store/uiStore';
import { useAuthStore } from '../../src/store/authStore';
import { getErrorMessage } from '@civic/api-client';
import { authApi } from '../../src/features/auth/auth.api';
import { useT } from '../../src/i18n';

const MIN_PASSWORD_LENGTH = 8;

export default function ResetPasswordScreen() {
  const { phone, code } = useLocalSearchParams();
  const [form, setForm] = useState({
    newPassword: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { addToast } = useUiStore();
  const { setSession } = useAuthStore();
  const theme = useTheme();
  const t = useT();

  const validateForm = () => {
    const newErrors = {};

    if (form.newPassword.length < MIN_PASSWORD_LENGTH) {
      newErrors.newPassword = t('auth.common.passwordTooShort', { min: MIN_PASSWORD_LENGTH });
    }

    if (form.newPassword !== form.confirmPassword) {
      newErrors.confirmPassword = t('auth.common.passwordsDiffer');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleResetPassword = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const response = await authApi.resetPassword(phone, code, form.newPassword, form.confirmPassword);

      // Auto-login — root layout will route to the correct home based on role
      await setSession(response.access_token, response.refresh_token);
      addToast(t('auth.reset.done'), 'success');
    } catch (err) {
      const message = getErrorMessage(err, t('auth.reset.failed'));
      addToast(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Only the forgot-password screen sends a user here, with a code it has already checked.
  if (!phone || !code) return <Redirect href="/(auth)/forgot-password" />;

  return (
    <AuthLayout
      title={t('auth.reset.title')}
      subtitle={t('auth.reset.subtitle')}
      footer={
        <Pressable onPress={() => router.push('/(auth)/login')} style={styles.link} accessibilityRole="link">
          <Text style={[theme.type.label, { color: theme.colors.primary }]}>{t('auth.common.backToSignIn')}</Text>
        </Pressable>
      }
    >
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
        onSubmitEditing={handleResetPassword}
        returnKeyType="go"
        error={errors.confirmPassword}
      />
      <Button onPress={handleResetPassword} isLoading={loading} size="lg" loadingText={t('common.words.saving')}>
        {t('auth.reset.submit')}
      </Button>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  link: { minHeight: 48, justifyContent: 'center', alignItems: 'center' },
});
