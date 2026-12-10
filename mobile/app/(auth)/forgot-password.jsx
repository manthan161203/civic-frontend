import { useState } from 'react';
import { StyleSheet, View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import Button from '../../src/components/ui/Button';
import OtpInput, { emptyOtp } from '../../src/components/ui/OtpInput';
import TextField from '../../src/components/ui/TextField';
import { useUiStore } from '../../src/store/uiStore';
import { authApi } from '../../src/features/auth/auth.api';
import AuthLayout from '../../src/features/auth/AuthLayout';
import { useTheme } from '../../src/theme';
import { toE164IndianPhone } from '@civic/domain';

export default function ForgotPasswordScreen() {
  const [step, setStep] = useState('input'); // 'input' or 'otp'
  const [phone, setPhone] = useState(''); // always phone — reset OTP is sent to phone
  const [otp, setOtp] = useState(emptyOtp);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const router = useRouter();
  const { addToast } = useUiStore();
  const theme = useTheme();

  const handleSendOtp = async () => {
    const normalizedPhone = toE164IndianPhone(phone);
    if (!normalizedPhone) {
      setErrors({ phone: 'Enter a valid 10-digit mobile number' });
      return;
    }

    setLoading(true);
    try {
      await authApi.requestPasswordReset(normalizedPhone);
      addToast('OTP sent! Check your phone.', 'success');
      setStep('otp');
      setCountdown(60);
      setErrors({});

      // Countdown timer
      const timer = setInterval(() => {
        setCountdown((c) => {
          if (c <= 1) clearInterval(timer);
          return c - 1;
        });
      }, 1000);
    } catch {
      addToast('Failed to send OTP. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  // The boxes call this with the whole code once the sixth digit lands; the button without one.
  const handleVerifyOtp = async (completedCode) => {
    const code = typeof completedCode === 'string' ? completedCode : otp.join('');
    if (code.length !== 6) {
      setErrors({ otp: 'Enter all 6 digits' });
      return;
    }

    // Navigate to reset-password screen with phone and code
    const normalizedPhone = toE164IndianPhone(phone);
    router.push({
      pathname: '/(auth)/reset-password',
      params: { phone: normalizedPhone, code },
    });
  };

  const handleResend = async () => {
    setLoading(true);
    const normalizedPhone = toE164IndianPhone(phone);
    try {
      await authApi.requestPasswordReset(normalizedPhone);
      addToast('OTP resent!', 'success');
      setCountdown(60);
      setOtp(emptyOtp());

      const timer = setInterval(() => {
        setCountdown((c) => {
          if (c <= 1) clearInterval(timer);
          return c - 1;
        });
      }, 1000);
    } catch {
      addToast('Failed to resend OTP. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Reset your password"
      subtitle={
        step === 'input'
          ? 'Enter your registered mobile number to receive an OTP.'
          : 'Enter the 6-digit code we sent you, by text or to your email.'
      }
      onBack={() => router.back()}
      backLabel="Back to Login"
    >
      {step === 'input' ? (
        <>
          <TextField
            label="Mobile number"
            prefix="+91"
            placeholder="10-digit number"
            value={phone}
            onChangeText={(text) => {
              setPhone(text.replace(/\D/g, '').slice(0, 10));
              setErrors({});
            }}
            keyboardType="phone-pad"
            autoComplete="tel"
            maxLength={10}
            onSubmitEditing={handleSendOtp}
            returnKeyType="send"
            error={errors.phone}
          />
          <Button onPress={handleSendOtp} isLoading={loading} size="lg" loadingText="Sending…">
            Send OTP
          </Button>
        </>
      ) : (
        <>
          <OtpInput
            digits={otp}
            onChange={(next) => {
              setOtp(next);
              if (errors.otp) setErrors({});
            }}
            onComplete={handleVerifyOtp}
            hasError={Boolean(errors.otp)}
            isDisabled={loading}
          />
          {errors.otp && (
            <Text style={[theme.type.body, styles.center, { color: theme.colors.danger }]} accessibilityRole="alert">
              {errors.otp}
            </Text>
          )}

          <Button onPress={handleVerifyOtp} isLoading={loading} size="lg">
            Verify OTP
          </Button>

          <View style={styles.resend}>
            <Text style={[theme.type.body, { color: theme.colors['ink-muted'] }]}>Didn&apos;t receive the code? </Text>
            {countdown > 0 ? (
              <Text style={[theme.type.body, theme.fonts.semibold, { color: theme.colors['ink-subtle'] }]}>
                Resend in {countdown}s
              </Text>
            ) : (
              <Pressable
                onPress={handleResend}
                disabled={loading}
                style={[styles.resendButton, loading && styles.dimmed]}
                accessibilityRole="button"
              >
                <Text style={[theme.type.label, { color: theme.colors.primary }]}>Resend OTP</Text>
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
  resend: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  resendButton: { minHeight: 48, justifyContent: 'center' },
  dimmed: { opacity: 0.5 },
});
