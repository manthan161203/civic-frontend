/**
 * Create a password account: mobile number, name, email and a password typed twice. Every
 * mistake is shown under its field at once, and a number or email already in use is put on
 * that field rather than in a toast.
 */

import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { getErrorMessage } from '@civic/api-client';
import { isValidEmail } from '@civic/domain';

import Button from '../../src/components/ui/Button';
import TextField from '../../src/components/ui/TextField';
import { authApi } from '../../src/features/auth/auth.api';
import AuthLayout from '../../src/features/auth/AuthLayout';
import { splitAtPlaceholder, useT, type Translate } from '../../src/i18n';
import { notify } from '../../src/lib/notify';
import { useTheme } from '../../src/theme';

const MIN_PASSWORD_LENGTH = 8;
const PHONE_DIGITS = 10;

interface RegisterForm {
  phone: string;
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
}

type FormErrors = Partial<Record<keyof RegisterForm, string>>;

function findErrors(form: RegisterForm, t: Translate): FormErrors {
  const errors: FormErrors = {};
  if (form.phone.length !== PHONE_DIGITS) errors.phone = t('auth.common.phoneInvalid');
  if (!form.name.trim()) errors.name = t('auth.register.nameRequired');
  if (!isValidEmail(form.email.trim())) errors.email = t('auth.register.emailInvalid');
  if (form.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = t('auth.common.passwordTooShort', { min: MIN_PASSWORD_LENGTH });
  }
  if (form.confirmPassword !== form.password) errors.confirmPassword = t('auth.common.passwordsDiffer');
  return errors;
}

export default function RegisterScreen() {
  const router = useRouter();
  const theme = useTheme();
  const t = useT();
  const [form, setForm] = useState<RegisterForm>({ phone: '', name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSending, setIsSending] = useState(false);

  const update = (key: keyof RegisterForm, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors(({ [key]: _cleared, ...rest }) => rest);
  };

  const register = async () => {
    const found = findErrors(form, t);
    setErrors(found);
    if (Object.keys(found).length) return;
    setIsSending(true);
    try {
      await authApi.register({
        phone: `+91${form.phone}`,
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        confirm_password: form.confirmPassword,
      });
      notify.success(t('auth.register.created'));
      router.replace('/(auth)/login');
    } catch (error) {
      const message = getErrorMessage(error, t('auth.register.failed'));
      const lower = message.toLowerCase();
      if (lower.includes('phone')) setErrors({ phone: message });
      else if (lower.includes('email')) setErrors({ email: message });
      else setErrors({ confirmPassword: message });
    } finally {
      setIsSending(false);
    }
  };

  const [beforeLink, afterLink] = splitAtPlaceholder(t('auth.register.alreadyRegistered'), 'link');

  return (
    <AuthLayout
      title={t('auth.register.title')}
      subtitle={t('auth.register.subtitle')}
      onBack={() => router.back()}
      footer={
        <Pressable onPress={() => router.replace('/(auth)/login')} style={styles.link} accessibilityRole="link">
          <Text style={[theme.type.body, { color: theme.colors['ink-muted'] }]}>
            {beforeLink}
            <Text style={[theme.fonts.bold, { color: theme.colors.primary }]}>{t('auth.login.signIn')}</Text>
            {afterLink}
          </Text>
        </Pressable>
      }
    >
      <TextField
        label={t('auth.common.mobileNumber')}
        prefix="+91"
        placeholder={t('auth.common.phonePlaceholder')}
        keyboardType="phone-pad"
        autoComplete="tel"
        maxLength={PHONE_DIGITS}
        value={form.phone}
        onChangeText={(text) => update('phone', text.replace(/\D/g, '').slice(0, PHONE_DIGITS))}
        error={errors.phone}
      />
      <TextField
        label={t('auth.register.nameLabel')}
        autoComplete="name"
        textContentType="name"
        value={form.name}
        onChangeText={(text) => update('name', text)}
        error={errors.name}
      />
      <TextField
        label={t('auth.register.emailLabel')}
        placeholder={t('auth.register.emailPlaceholder')}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        value={form.email}
        onChangeText={(text) => update('email', text)}
        error={errors.email}
      />
      <TextField
        label={t('auth.common.password')}
        hint={t('auth.common.passwordHint', { min: MIN_PASSWORD_LENGTH })}
        isSecret
        autoComplete="new-password"
        textContentType="newPassword"
        value={form.password}
        onChangeText={(text) => update('password', text)}
        error={errors.password}
      />
      <TextField
        label={t('auth.register.passwordAgain')}
        isSecret
        autoComplete="new-password"
        textContentType="newPassword"
        value={form.confirmPassword}
        onChangeText={(text) => update('confirmPassword', text)}
        onSubmitEditing={register}
        returnKeyType="go"
        error={errors.confirmPassword}
      />
      <Button isLoading={isSending} onPress={register} size="lg" loadingText={t('auth.register.creating')}>
        {t('auth.register.submit')}
      </Button>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  link: { minHeight: 48, justifyContent: 'center', alignItems: 'center' },
});
