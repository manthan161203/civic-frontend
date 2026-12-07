/**
 * Enter the six-digit code sent by text. It is checked as soon as the sixth digit lands; a
 * wrong code is said under the boxes, which clear for another try. "Send a new code" waits
 * out the cooldown, with the seconds counting down.
 */

import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@react-native-vector-icons/ionicons';
import { useRouter } from 'expo-router';
import { getErrorMessage } from '@civic/api-client';

import OtpInput, { emptyOtp } from '../../src/components/ui/OtpInput';
import { authApi } from '../../src/features/auth/auth.api';
import { notify } from '../../src/lib/notify';
import { useAuthStore } from '../../src/store/authStore';
import { useOtpHandoffStore } from '../../src/store/otpHandoffStore';
import { useTheme } from '../../src/theme';

const RESEND_COOLDOWN_SECONDS = 60;

/** "+91******1203": enough to recognise, not enough to read aloud across a room. */
function maskPhone(phone: string): string {
  return phone ? `${phone.slice(0, 3)}******${phone.slice(-4)}` : '';
}

export default function OtpScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { phone, devOtp, deliveryMessage, clear: clearHandoff } = useOtpHandoffStore();
  // The backend emails the code while SMS sender registration is pending (OTP_DELIVERY); its
  // message then names the masked address, which is where the user has to look.
  const wasEmailed = /email/i.test(deliveryMessage ?? '');
  const { setSession, isAuthenticated } = useAuthStore();
  const [digits, setDigits] = useState(emptyOtp);
  const [error, setError] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_COOLDOWN_SECONDS);

  // Opened without a phone (a web reload, or a typed URL): start over at sign-in. A successful
  // check clears the phone too; then the root layout is already routing the user on, and a
  // detour back to sign-in here would fight it.
  useEffect(() => {
    if (!phone && !isAuthenticated) router.replace('/(auth)/login');
  }, [phone, isAuthenticated, router]);

  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const timer = setInterval(() => setSecondsLeft((seconds) => seconds - 1), 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const check = async (code: string) => {
    if (!phone) return;
    setIsChecking(true);
    setError(null);
    try {
      const tokens = await authApi.signInWithCode(phone, code);
      await setSession(tokens.access_token, tokens.refresh_token);
      clearHandoff();
      notify.success('Signed in.');
      // The root layout routes on to the right home for the role.
    } catch (failure) {
      setError(getErrorMessage(failure, 'That code is not right. Check it and try again.'));
      setDigits(emptyOtp());
    } finally {
      setIsChecking(false);
    }
  };

  const resend = async () => {
    if (!phone) return;
    try {
      const sent = await authApi.sendSignInCode(phone);
      useOtpHandoffStore.getState().start(phone, sent?.dev_otp, sent?.message);
      setSecondsLeft(RESEND_COOLDOWN_SECONDS);
      setError(null);
      notify.success(
        /email/i.test(sent?.message ?? '')
          ? 'A new code is on its way to your email.'
          : `A new code is on its way to ${maskPhone(phone)}.`,
      );
    } catch (failure) {
      setError(getErrorMessage(failure, 'A new code could not be sent. Try again in a minute.'));
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.fill, { backgroundColor: theme.colors.canvas }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.inner}>
        <Pressable onPress={() => router.back()} style={styles.back} accessibilityRole="button" accessibilityLabel="Change number">
          <Ionicons name="arrow-back" size={20} color={theme.colors.primary} />
          <Text style={[theme.type.label, { color: theme.colors.primary }]}>Change number</Text>
        </Pressable>

        <Text style={[theme.type.display, { color: theme.colors.ink }]} accessibilityRole="header">
          Enter the code
        </Text>
        <Text style={[theme.type.body, { color: theme.colors['ink-muted'] }]}>
          {wasEmailed ? (
            <>
              {deliveryMessage}. Check your inbox, and the spam folder if it is not there.
            </>
          ) : (
            <>
              We sent a 6-digit code to <Text style={{ color: theme.colors.ink, fontWeight: '700' }}>{maskPhone(phone)}</Text>.
            </>
          )}
        </Text>

        {devOtp ? (
          <Text
            style={[
              theme.type.label,
              styles.devCode,
              { backgroundColor: theme.colors['warning-soft'], color: theme.colors['warning-strong'], borderRadius: theme.radius.md },
            ]}
          >
            [DEV] OTP: {devOtp}
          </Text>
        ) : null}

        <OtpInput
          digits={digits}
          onChange={(next) => {
            setDigits(next);
            if (error) setError(null);
          }}
          onComplete={check}
          hasError={Boolean(error)}
          isDisabled={isChecking}
        />
        {error ? (
          <Text style={[theme.type.body, styles.center, { color: theme.colors.danger }]} accessibilityRole="alert">
            {error}
          </Text>
        ) : null}
        {isChecking ? (
          <Text style={[theme.type.body, styles.center, { color: theme.colors['ink-muted'] }]} accessibilityLiveRegion="polite">
            Checking…
          </Text>
        ) : null}

        <View style={styles.resend}>
          {secondsLeft > 0 ? (
            <Text style={[theme.type.body, { color: theme.colors['ink-muted'] }]} accessibilityLiveRegion="polite">
              You can ask for a new code in {secondsLeft}s
            </Text>
          ) : (
            <Pressable onPress={resend} style={styles.resendButton} accessibilityRole="button">
              <Text style={[theme.type.label, { color: theme.colors.primary }]}>Send a new code</Text>
            </Pressable>
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  inner: { flex: 1, padding: 24, gap: 16, maxWidth: 480, width: '100%', alignSelf: 'center' },
  back: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, alignSelf: 'flex-start' },
  devCode: { textAlign: 'center', paddingVertical: 8 },
  center: { textAlign: 'center' },
  resend: { alignItems: 'center', minHeight: 48, justifyContent: 'center' },
  resendButton: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 12 },
});
