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

function findErrors(form: RegisterForm): FormErrors {
  const errors: FormErrors = {};
  if (form.phone.length !== PHONE_DIGITS) errors.phone = 'Enter your 10-digit mobile number.';
  if (!form.name.trim()) errors.name = 'Enter your name.';
  if (!isValidEmail(form.email.trim())) errors.email = 'Enter an email address like name@example.com.';
  if (form.password.length < MIN_PASSWORD_LENGTH) errors.password = `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (form.confirmPassword !== form.password) errors.confirmPassword = 'The two passwords do not match.';
  return errors;
}

export default function RegisterScreen() {
  const router = useRouter();
  const theme = useTheme();
  const [form, setForm] = useState<RegisterForm>({ phone: '', name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSending, setIsSending] = useState(false);

  const update = (key: keyof RegisterForm, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors(({ [key]: _cleared, ...rest }) => rest);
  };

  const register = async () => {
    const found = findErrors(form);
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
      notify.success('Account created. Sign in with your password.');
      router.replace('/(auth)/login');
    } catch (error) {
      const message = getErrorMessage(error, 'The account could not be created. Try again.');
      const lower = message.toLowerCase();
      if (lower.includes('phone')) setErrors({ phone: message });
      else if (lower.includes('email')) setErrors({ email: message });
      else setErrors({ confirmPassword: message });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <AuthLayout
      title="Create an account"
      subtitle="Sign in later with your mobile number or email and this password. Sign-in codes come to your email."
      onBack={() => router.back()}
      footer={
        <Pressable onPress={() => router.replace('/(auth)/login')} style={styles.link} accessibilityRole="link">
          <Text style={[theme.type.body, { color: theme.colors['ink-muted'] }]}>
            Already registered? <Text style={[theme.fonts.bold, { color: theme.colors.primary }]}>Sign in</Text>
          </Text>
        </Pressable>
      }
    >
      <TextField
        label="Mobile number"
        prefix="+91"
        placeholder="10-digit number"
        keyboardType="phone-pad"
        autoComplete="tel"
        maxLength={PHONE_DIGITS}
        value={form.phone}
        onChangeText={(text) => update('phone', text.replace(/\D/g, '').slice(0, PHONE_DIGITS))}
        error={errors.phone}
      />
      <TextField
        label="Full name"
        autoComplete="name"
        textContentType="name"
        value={form.name}
        onChangeText={(text) => update('name', text)}
        error={errors.name}
      />
      <TextField
        label="Email"
        placeholder="name@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        value={form.email}
        onChangeText={(text) => update('email', text)}
        error={errors.email}
      />
      <TextField
        label="Password"
        hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
        isSecret
        autoComplete="new-password"
        textContentType="newPassword"
        value={form.password}
        onChangeText={(text) => update('password', text)}
        error={errors.password}
      />
      <TextField
        label="Password again"
        isSecret
        autoComplete="new-password"
        textContentType="newPassword"
        value={form.confirmPassword}
        onChangeText={(text) => update('confirmPassword', text)}
        onSubmitEditing={register}
        returnKeyType="go"
        error={errors.confirmPassword}
      />
      <Button isLoading={isSending} onPress={register} size="lg" loadingText="Creating…">
        Create account
      </Button>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  link: { minHeight: 48, justifyContent: 'center', alignItems: 'center' },
});
