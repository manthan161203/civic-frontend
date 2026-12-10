/**
 * Sign in: a one-time code to a mobile number (new or returning citizens), a password, Aadhaar,
 * or Google. Mistakes are shown under the field they belong to, not in a toast that disappears.
 */

import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { getErrorMessage } from '@civic/api-client';
import { toE164IndianPhone } from '@civic/domain';

import { AADHAAR_SIGN_IN_ENABLED } from '../../src/config/env';
import Button from '../../src/components/ui/Button';
import SegmentedControl from '../../src/components/ui/SegmentedControl';
import TextField from '../../src/components/ui/TextField';
import { authApi } from '../../src/features/auth/auth.api';
import AuthLayout from '../../src/features/auth/AuthLayout';
import GoogleSignInButton from '../../src/features/auth/GoogleSignInButton';
import { notify } from '../../src/lib/notify';
import { useAuthStore } from '../../src/store/authStore';
import { useOtpHandoffStore } from '../../src/store/otpHandoffStore';
import { useTheme } from '../../src/theme';

type Method = 'code' | 'password';

const METHODS: readonly { key: Method; label: string }[] = [
  { key: 'code', label: 'Mobile code' },
  { key: 'password', label: 'Password' },
];

export default function LoginScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { setSession } = useAuthStore();
  const [method, setMethod] = useState<Method>('code');
  const [phone, setPhone] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ phone?: string; identifier?: string; password?: string }>({});
  const [isSending, setIsSending] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);

  const sendCode = async () => {
    const e164Phone = toE164IndianPhone(phone);
    if (!e164Phone) {
      setErrors({ phone: 'Enter your 10-digit mobile number.' });
      return;
    }
    setErrors({});
    setIsSending(true);
    try {
      const sent = await authApi.sendSignInCode(e164Phone);
      useOtpHandoffStore.getState().start(e164Phone, sent?.dev_otp, sent?.message);
      router.push('/(auth)/otp');
    } catch (error) {
      setErrors({ phone: getErrorMessage(error, 'The code could not be sent. Try again.') });
    } finally {
      setIsSending(false);
    }
  };

  const signInWithPassword = async () => {
    const found: typeof errors = {};
    if (!identifier.trim()) found.identifier = 'Enter your email or mobile number.';
    if (!password) found.password = 'Enter your password.';
    setErrors(found);
    if (Object.keys(found).length) return;

    // A phone number signs in as +91XXXXXXXXXX; anything with an @ is an email.
    const trimmed = identifier.trim();
    const e164Phone = trimmed.includes('@') ? null : toE164IndianPhone(trimmed);
    setIsSending(true);
    try {
      const tokens = await authApi.signInWithPassword(e164Phone ?? trimmed, password);
      await setSession(tokens.access_token, tokens.refresh_token);
      notify.success('Signed in.');
      // The root layout routes on from here (password change, profile completion, role).
    } catch (error) {
      setErrors({ password: getErrorMessage(error, 'That email or number and password do not match.') });
    } finally {
      setIsSending(false);
    }
  };

  const signInWithGoogle = async (idToken: string) => {
    setGoogleError(null);
    setIsSending(true);
    try {
      const tokens = await authApi.signInWithGoogle(idToken);
      await setSession(tokens.access_token, tokens.refresh_token);
      notify.success('Signed in.');
    } catch (error) {
      setGoogleError(getErrorMessage(error, 'Google sign-in did not work. Try again.'));
    } finally {
      setIsSending(false);
    }
  };

  const chooseMethod = (next: Method) => {
    setMethod(next);
    setErrors({});
  };

  return (
    <AuthLayout
      isIntro
      tagline="Report. Track. Resolve."
      title={'Fix your street,\ntogether.'}
      subtitle={
        method === 'code'
          ? "Sign in with your mobile number. We'll send you a 6-digit code."
          : 'Sign in with your email or mobile number and your password.'
      }
      footer={
        <Text style={[theme.type.caption, styles.footer, { color: theme.colors['ink-subtle'] }]}>
          By continuing you agree to the Terms of Service.
        </Text>
      }
    >
      <SegmentedControl
        segments={METHODS}
        value={method}
        onChange={chooseMethod}
        accessibilityLabel="How to sign in"
      />

      {method === 'code' ? (
        <View style={styles.form}>
          <TextField
            label="Mobile number"
            hint="New here or coming back, we text you a code."
            prefix="+91"
            placeholder="10-digit number"
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            maxLength={10}
            value={phone}
            onChangeText={(text) => {
              setPhone(text);
              setErrors({});
            }}
            onSubmitEditing={sendCode}
            returnKeyType="send"
            error={errors.phone}
          />
          <Button isLoading={isSending} onPress={sendCode} size="lg" loadingText="Sending…" trailingIcon="arrow-right">
            Send code
          </Button>
        </View>
      ) : (
        <View style={styles.form}>
          <TextField
            label="Email or mobile number"
            placeholder="email@example.com or 10-digit number"
            autoCapitalize="none"
            autoComplete="username"
            textContentType="username"
            value={identifier}
            onChangeText={setIdentifier}
            error={errors.identifier}
          />
          <TextField
            label="Password"
            isSecret
            autoComplete="current-password"
            textContentType="password"
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={signInWithPassword}
            returnKeyType="go"
            error={errors.password}
          />
          <Pressable
            onPress={() => router.push('/(auth)/forgot-password')}
            style={styles.link}
            accessibilityRole="link"
          >
            <Text style={[theme.type.label, { color: theme.colors.primary }]}>Forgot your password?</Text>
          </Pressable>
          <Button isLoading={isSending} onPress={signInWithPassword} size="lg" loadingText="Signing in…">
            Sign in
          </Button>
          <Pressable onPress={() => router.push('/(auth)/register')} style={styles.link} accessibilityRole="link">
            <Text style={[theme.type.body, { color: theme.colors['ink-muted'] }]}>
              New here? <Text style={[theme.fonts.bold, { color: theme.colors.primary }]}>Create a password account</Text>
            </Text>
          </Pressable>
        </View>
      )}

      <View style={styles.divider}>
        <View style={[styles.line, { backgroundColor: theme.colors.border }]} />
        <Text style={[theme.type.caption, { color: theme.colors['ink-subtle'] }]}>or</Text>
        <View style={[styles.line, { backgroundColor: theme.colors.border }]} />
      </View>

      {AADHAAR_SIGN_IN_ENABLED ? (
        <Button variant="secondary" size="lg" icon="id-card" onPress={() => router.push('/(auth)/aadhar')}>
          Sign in with Aadhaar
        </Button>
      ) : null}

      <GoogleSignInButton onIdToken={signInWithGoogle} onError={setGoogleError} isDisabled={isSending} />
      {googleError ? (
        <Text style={[theme.type.caption, { color: theme.colors.danger }]} accessibilityRole="alert">
          {googleError}
        </Text>
      ) : null}
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  form: { gap: 14 },
  link: { minHeight: 48, justifyContent: 'center', alignItems: 'center' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
  footer: { textAlign: 'center', marginTop: 4 },
});
