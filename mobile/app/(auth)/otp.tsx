/**
 * Enter the six-digit code sent by text. It is checked as soon as the sixth digit lands; a
 * wrong code is said under the boxes, which clear for another try. "Send a new code" waits
 * out the cooldown, with the seconds counting down.
 */

import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { getErrorMessage } from '@civic/api-client';

import OtpInput, { emptyOtp } from '../../src/components/ui/OtpInput';
import { authApi } from '../../src/features/auth/auth.api';
import AuthLayout from '../../src/features/auth/AuthLayout';
import { splitAtPlaceholder, useT } from '../../src/i18n';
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
  const t = useT();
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
      notify.success(t('auth.common.signedIn'));
      // The root layout routes on to the right home for the role.
    } catch (failure) {
      setError(getErrorMessage(failure, t('auth.common.codeWrong')));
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
          ? t('auth.otp.resentToEmail')
          : t('auth.otp.resentToPhone', { phone: maskPhone(phone) }),
      );
    } catch (failure) {
      setError(getErrorMessage(failure, t('auth.otp.resendFailed')));
    }
  };

  // The server's own words name the masked address (and the backend may localise them).
  const subtitle = wasEmailed ? t('auth.otp.emailedSubtitle', { message: deliveryMessage }) : undefined;
  const [beforePhone, afterPhone] = splitAtPlaceholder(t('auth.otp.sentTo'), 'phone');

  return (
    <AuthLayout
      title={t('auth.common.enterCodeTitle')}
      subtitle={subtitle}
      onBack={() => router.back()}
      backLabel={t('auth.otp.changeNumber')}
    >
      {wasEmailed ? null : (
        <Text style={[theme.type.body, { color: theme.colors['ink-muted'] }]}>
          {beforePhone}
          <Text style={[theme.fonts.bold, { color: theme.colors.ink }]}>{maskPhone(phone)}</Text>
          {afterPhone}
        </Text>
      )}

      {devOtp ? (
        <Text
          style={[
            theme.type.label,
            styles.devCode,
            { backgroundColor: theme.colors['warning-soft'], color: theme.colors['warning-strong'], borderRadius: theme.radius.md },
          ]}
        >
          {t('auth.otp.devCode', { code: devOtp })}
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
          {t('auth.common.checking')}
        </Text>
      ) : null}

      <View style={styles.resend}>
        {secondsLeft > 0 ? (
          <Text style={[theme.type.body, { color: theme.colors['ink-muted'] }]} accessibilityLiveRegion="polite">
            {t('auth.common.resendCountdown', { seconds: secondsLeft })}
          </Text>
        ) : (
          <Pressable onPress={resend} style={styles.resendButton} accessibilityRole="button">
            <Text style={[theme.type.label, { color: theme.colors.primary }]}>{t('auth.common.sendNewCode')}</Text>
          </Pressable>
        )}
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  devCode: { textAlign: 'center', paddingVertical: 8 },
  center: { textAlign: 'center' },
  resend: { alignItems: 'center', minHeight: 48, justifyContent: 'center' },
  resendButton: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 12 },
});
