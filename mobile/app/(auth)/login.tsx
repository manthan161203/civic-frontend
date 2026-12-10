/**
 * Sign in: a one-time code to a mobile number (new or returning citizens), a password, Aadhaar,
 * or Google. Mistakes are shown under the field they belong to, not in a toast that disappears.
 */

import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { ReduceMotion, ZoomIn } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { getErrorMessage } from '@civic/api-client';
import { toE164IndianPhone } from '@civic/domain';
import { spring } from '@civic/ui-tokens';

import CivicLogo from '../../src/components/CivicLogo';
import LoadingButton from '../../src/components/LoadingButton';
import { AADHAAR_SIGN_IN_ENABLED } from '../../src/config/env';
import TextField from '../../src/components/ui/TextField';
import { authApi } from '../../src/features/auth/auth.api';
import GoogleSignInButton from '../../src/features/auth/GoogleSignInButton';
import { enterFadeUp } from '../../src/lib/motion';
import { notify } from '../../src/lib/notify';
import { useAuthStore } from '../../src/store/authStore';
import { useOtpHandoffStore } from '../../src/store/otpHandoffStore';
import { useTheme } from '../../src/theme';

// The logo settles in on a spatial spring, then the form rises in (docs/DESIGN-SYSTEM.md).
const LOGO_ENTERING = ZoomIn.springify()
  .stiffness(spring.spatialDefault.stiffness)
  .damping(spring.spatialDefault.damping)
  .mass(spring.spatialDefault.mass)
  .reduceMotion(ReduceMotion.System);
const FORM_ENTERING = enterFadeUp.delay(150);
// Native only: on web Reanimated left the animated views absolutely positioned, so the logo
// vanished and the footer slid under the form.
const IS_ENTERING_ANIMATED = Platform.OS !== 'web';

type Method = 'code' | 'password';

const METHODS: { key: Method; label: string }[] = [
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
    <KeyboardAvoidingView
      style={[styles.fill, { backgroundColor: theme.colors.canvas }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
        <Animated.View entering={IS_ENTERING_ANIMATED ? LOGO_ENTERING : undefined} style={styles.logo}>
          <CivicLogo size="lg" showText darkMode={theme.scheme === 'dark'} />
          <Text style={[theme.type.body, { color: theme.colors['ink-muted'] }]}>Report. Track. Resolve.</Text>
        </Animated.View>

        <Animated.View
          entering={IS_ENTERING_ANIMATED ? FORM_ENTERING : undefined}
          style={[
            styles.card,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.border, borderRadius: theme.radius.xl },
            theme.elevation[2],
          ]}
        >
          <View
            style={[styles.tabs, { backgroundColor: theme.colors['neutral-soft'], borderRadius: theme.radius.lg }]}
            accessibilityRole="tablist"
          >
            {METHODS.map(({ key, label }) => {
              const isChosen = method === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => chooseMethod(key)}
                  style={[
                    styles.tab,
                    { borderRadius: theme.radius.md },
                    isChosen && [{ backgroundColor: theme.colors.surface }, theme.elevation[1]],
                  ]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isChosen }}
                >
                  <Text style={[theme.type.label, { color: isChosen ? theme.colors.primary : theme.colors['ink-muted'] }]}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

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
              <LoadingButton isLoading={isSending} onPress={sendCode} size="lg" loadingText="Sending…">
                Send code
              </LoadingButton>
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
              <LoadingButton isLoading={isSending} onPress={signInWithPassword} size="lg" loadingText="Signing in…">
                Sign in
              </LoadingButton>
              <Pressable onPress={() => router.push('/(auth)/register')} style={styles.link} accessibilityRole="link">
                <Text style={[theme.type.body, { color: theme.colors['ink-muted'] }]}>
                  New here? <Text style={{ color: theme.colors.primary, fontWeight: '700' }}>Create a password account</Text>
                </Text>
              </Pressable>
            </View>
          )}

          <View style={styles.divider}>
            <View style={[styles.line, { backgroundColor: theme.colors.divider }]} />
            <Text style={[theme.type.caption, { color: theme.colors['ink-subtle'] }]}>or</Text>
            <View style={[styles.line, { backgroundColor: theme.colors.divider }]} />
          </View>

          {AADHAAR_SIGN_IN_ENABLED ? (
            <LoadingButton variant="outline" size="lg" onPress={() => router.push('/(auth)/aadhar')}>
              Sign in with Aadhaar
            </LoadingButton>
          ) : null}

          <GoogleSignInButton onIdToken={signInWithGoogle} onError={setGoogleError} isDisabled={isSending} />
          {googleError ? (
            <Text style={[theme.type.caption, { color: theme.colors.danger }]} accessibilityRole="alert">
              {googleError}
            </Text>
          ) : null}
        </Animated.View>

        <Text style={[theme.type.caption, styles.footer, { color: theme.colors['ink-subtle'] }]}>
          By continuing you agree to the Terms of Service.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  inner: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 24, maxWidth: 480, width: '100%', alignSelf: 'center' },
  logo: { alignItems: 'center', gap: 6 },
  card: { padding: 20, gap: 16, borderWidth: StyleSheet.hairlineWidth },
  tabs: { flexDirection: 'row', padding: 4 },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  form: { gap: 14 },
  link: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  line: { flex: 1, height: StyleSheet.hairlineWidth },
  footer: { textAlign: 'center' },
});
