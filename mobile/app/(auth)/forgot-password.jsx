import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { getErrorMessage } from '@civic/api-client';
import Button from '../../src/components/ui/Button';
import OtpInput, { emptyOtp } from '../../src/components/ui/OtpInput';
import TextField from '../../src/components/ui/TextField';
import { useUiStore } from '../../src/store/uiStore';
import { authApi } from '../../src/features/auth/auth.api';
import AuthLayout from '../../src/features/auth/AuthLayout';
import { useT } from '../../src/i18n';
import { useTheme } from '../../src/theme';
import { toE164IndianPhone } from '@civic/domain';

const RESEND_WAIT_SECONDS = 60;
const CODE_DIGITS = 6;

/**
 * Forgot password, in two steps: the number, then the emailed code. The code is checked with the
 * server here (`verify-reset-code`, which does not use it up), so a wrong code is reported on this
 * step and only a verified code reaches the reset screen, which sends it again with the new password.
 */
export default function ForgotPasswordScreen() {
  const [step, setStep] = useState('input'); // 'input' or 'otp'
  const [phone, setPhone] = useState(''); // the reset code is requested for the account's mobile number
  const [otp, setOtp] = useState(emptyOtp);
  const [errors, setErrors] = useState({});
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [countdown, setCountdown] = useState(0);
  // A tap while a request is out does nothing: a second send would email a second code.
  const isBusyRef = useRef(false);
  const router = useRouter();
  const { addToast } = useUiStore();
  const theme = useTheme();
  const t = useT();

  useEffect(() => {
    if (countdown <= 0) return undefined;
    const timer = setTimeout(() => setCountdown((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const sendCode = async ({ isResend }) => {
    const normalizedPhone = toE164IndianPhone(phone);
    if (!normalizedPhone) {
      setErrors({ phone: t('auth.common.phoneInvalid') });
      return;
    }
    if (isBusyRef.current) return;
    isBusyRef.current = true;
    setIsSending(true);
    setErrors({});
    try {
      await authApi.requestPasswordReset(normalizedPhone);
      addToast(isResend ? t('auth.forgot.codeResent') : t('auth.forgot.codeSent'), 'success');
      setStep('otp');
      setOtp(emptyOtp());
      setCountdown(RESEND_WAIT_SECONDS);
    } catch (error) {
      // The server says why (no account, no email on it, too many tries); show that, where it stays.
      const message = getErrorMessage(error, t('auth.common.codeNotSent'));
      setErrors(isResend ? { otp: message } : { phone: message });
    } finally {
      isBusyRef.current = false;
      setIsSending(false);
    }
  };

  // The boxes call this with the whole code once the sixth digit lands; the button without one.
  const verifyCode = async (completedCode) => {
    const code = typeof completedCode === 'string' ? completedCode : otp.join('');
    if (code.length !== CODE_DIGITS) {
      setErrors({ otp: t('auth.forgot.codeIncomplete') });
      return;
    }
    if (isBusyRef.current) return;
    isBusyRef.current = true;
    setIsVerifying(true);
    setErrors({});
    const normalizedPhone = toE164IndianPhone(phone);
    try {
      await authApi.verifyResetCode(normalizedPhone, code);
      router.push({
        pathname: '/(auth)/reset-password',
        params: { phone: normalizedPhone, code },
      });
    } catch (error) {
      setErrors({ otp: getErrorMessage(error, t('auth.forgot.codeRejected')) });
    } finally {
      isBusyRef.current = false;
      setIsVerifying(false);
    }
  };

  const isBusy = isSending || isVerifying;

  return (
    <AuthLayout
      title={t('auth.forgot.title')}
      subtitle={step === 'input' ? t('auth.forgot.subtitlePhone') : t('auth.forgot.subtitleCode')}
      onBack={() => router.back()}
      backLabel={t('auth.common.backToSignIn')}
    >
      {step === 'input' ? (
        <>
          <TextField
            label={t('auth.common.mobileNumber')}
            prefix="+91"
            placeholder={t('auth.common.phonePlaceholder')}
            value={phone}
            onChangeText={(text) => {
              setPhone(text.replace(/\D/g, '').slice(0, 10));
              setErrors({});
            }}
            keyboardType="phone-pad"
            autoComplete="tel"
            maxLength={10}
            editable={!isSending}
            onSubmitEditing={() => sendCode({ isResend: false })}
            returnKeyType="send"
            error={errors.phone}
          />
          <Button
            onPress={() => sendCode({ isResend: false })}
            isLoading={isSending}
            size="lg"
            loadingText={t('auth.forgot.sendingCode')}
          >
            {t('auth.common.sendCode')}
          </Button>
          {isSending ? (
            <View style={styles.progress} accessibilityLiveRegion="polite">
              <ActivityIndicator size="small" color={theme.colors.primary} />
              <Text style={[theme.type.caption, styles.progressText, { color: theme.colors['ink-muted'] }]}>
                {t('auth.forgot.sendingNote')}
              </Text>
            </View>
          ) : null}
        </>
      ) : (
        <>
          <OtpInput
            digits={otp}
            onChange={(next) => {
              setOtp(next);
              if (errors.otp) setErrors({});
            }}
            onComplete={verifyCode}
            hasError={Boolean(errors.otp)}
            isDisabled={isBusy}
          />
          {errors.otp && (
            <Text style={[theme.type.body, styles.center, { color: theme.colors.danger }]} accessibilityRole="alert">
              {errors.otp}
            </Text>
          )}

          <Button onPress={verifyCode} isLoading={isVerifying} disabled={isSending} size="lg" loadingText={t('auth.common.checking')}>
            {t('auth.forgot.verify')}
          </Button>

          <View style={styles.resend}>
            <Text style={[theme.type.body, { color: theme.colors['ink-muted'] }]}>
              {`${t('auth.forgot.notReceived')} `}
            </Text>
            {isSending ? (
              <Text style={[theme.type.body, theme.fonts.semibold, { color: theme.colors['ink-subtle'] }]}>
                {t('auth.common.sending')}
              </Text>
            ) : countdown > 0 ? (
              <Text style={[theme.type.body, theme.fonts.semibold, { color: theme.colors['ink-subtle'] }]}>
                {t('auth.forgot.resendIn', { seconds: countdown })}
              </Text>
            ) : (
              <Pressable
                onPress={() => sendCode({ isResend: true })}
                disabled={isBusy}
                style={[styles.resendButton, isBusy && styles.dimmed]}
                accessibilityRole="button"
              >
                <Text style={[theme.type.label, { color: theme.colors.primary }]}>{t('auth.forgot.resend')}</Text>
              </Pressable>
            )}
          </View>
        </>
      )}
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  progressText: { flex: 1 },
  resend: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  resendButton: { minHeight: 48, justifyContent: 'center' },
  dimmed: { opacity: 0.5 },
});
