/**
 * Sign in with Aadhaar: the 12-digit number, then the code sent to the mobile registered with
 * it. The number is grouped in fours as it is typed and never shown in full afterwards.
 */

import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Redirect, useRouter } from 'expo-router';
import { getErrorMessage } from '@civic/api-client';

import OtpInput, { emptyOtp } from '../../src/components/ui/OtpInput';
import Button from '../../src/components/ui/Button';
import TextField from '../../src/components/ui/TextField';
import { AADHAAR_SIGN_IN_ENABLED } from '../../src/config/env';
import { authApi } from '../../src/features/auth/auth.api';
import AuthLayout from '../../src/features/auth/AuthLayout';
import { useT } from '../../src/i18n';
import { notify } from '../../src/lib/notify';
import { useAuthStore } from '../../src/store/authStore';
import { useTheme } from '../../src/theme';

const AADHAAR_DIGITS = 12;
const RESEND_COOLDOWN_SECONDS = 60;

/** "1234 5678 9012" while typing. */
function groupInFours(text: string): string {
  return text
    .replace(/\D/g, '')
    .slice(0, AADHAAR_DIGITS)
    .replace(/(\d{4})(?=\d)/g, '$1 ');
}

/*
 * While Aadhaar sign-in is switched off (production, until there is a KYC contract) the login
 * screen hides its button, and the page itself sends anyone who types /aadhar to sign-in:
 * every request from its form would be refused with 503 (B11).
 */
export default function AadhaarRoute() {
  if (!AADHAAR_SIGN_IN_ENABLED) return <Redirect href="/(auth)/login" />;
  return <AadhaarScreen />;
}

function AadhaarScreen() {
  const router = useRouter();
  const theme = useTheme();
  const t = useT();
  const { setSession } = useAuthStore();
  const [aadhaar, setAadhaar] = useState('');
  const [isCodeSent, setIsCodeSent] = useState(false);
  // The provider's id for this code; verification must send it back.
  const [transactionId, setTransactionId] = useState('');
  const [digits, setDigits] = useState(emptyOtp);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (secondsLeft <= 0) return undefined;
    const timer = setInterval(() => setSecondsLeft((seconds) => seconds - 1), 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const aadhaarDigits = aadhaar.replace(/\D/g, '');

  const sendCode = async () => {
    if (aadhaarDigits.length !== AADHAAR_DIGITS) {
      setError(t('auth.aadhaar.numberInvalid'));
      return;
    }
    setError(null);
    setIsBusy(true);
    try {
      const sent = await authApi.sendAadhaarCode(aadhaarDigits);
      setTransactionId(sent.client_id);
      setIsCodeSent(true);
      setSecondsLeft(RESEND_COOLDOWN_SECONDS);
    } catch (failure) {
      setError(getErrorMessage(failure, t('auth.common.codeNotSent')));
    } finally {
      setIsBusy(false);
    }
  };

  const check = async (code: string) => {
    setIsBusy(true);
    setError(null);
    try {
      const tokens = await authApi.signInWithAadhaar(aadhaarDigits, code, transactionId);
      await setSession(tokens.access_token, tokens.refresh_token);
      notify.success(t('auth.common.signedIn'));
    } catch (failure) {
      setError(getErrorMessage(failure, t('auth.common.codeWrong')));
      setDigits(emptyOtp());
    } finally {
      setIsBusy(false);
    }
  };

  if (!isCodeSent) {
    return (
      <AuthLayout
        title={t('auth.aadhaar.title')}
        subtitle={t('auth.aadhaar.subtitle')}
        onBack={() => router.back()}
      >
        <TextField
          label={t('auth.aadhaar.numberLabel')}
          placeholder="1234 5678 9012"
          keyboardType="number-pad"
          maxLength={AADHAAR_DIGITS + 2}
          value={aadhaar}
          onChangeText={(text) => {
            setAadhaar(groupInFours(text));
            setError(null);
          }}
          onSubmitEditing={sendCode}
          error={error}
        />
        <Button isLoading={isBusy} onPress={sendCode} size="lg" loadingText={t('auth.common.sending')}>
          {t('auth.common.sendCode')}
        </Button>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title={t('auth.common.enterCodeTitle')}
      subtitle={t('auth.aadhaar.codeSentTo', { lastDigits: aadhaarDigits.slice(-4) })}
      onBack={() => {
        setIsCodeSent(false);
        setDigits(emptyOtp());
        setError(null);
      }}
      backLabel={t('auth.aadhaar.changeNumber')}
    >
      <OtpInput
        digits={digits}
        onChange={(next) => {
          setDigits(next);
          if (error) setError(null);
        }}
        onComplete={check}
        hasError={Boolean(error)}
        isDisabled={isBusy}
      />
      {error ? (
        <Text style={[theme.type.body, styles.center, { color: theme.colors.danger }]} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      <View style={styles.resend}>
        {secondsLeft > 0 ? (
          <Text style={[theme.type.body, { color: theme.colors['ink-muted'] }]}>
            {t('auth.common.resendCountdown', { seconds: secondsLeft })}
          </Text>
        ) : (
          <Pressable onPress={sendCode} style={styles.resendButton} accessibilityRole="button">
            <Text style={[theme.type.label, { color: theme.colors.primary }]}>{t('auth.common.sendNewCode')}</Text>
          </Pressable>
        )}
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  resend: { alignItems: 'center', minHeight: 48, justifyContent: 'center' },
  resendButton: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 12 },
});
