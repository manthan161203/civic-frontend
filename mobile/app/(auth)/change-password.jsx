import { useState, useEffect } from 'react';
import { StyleSheet, View, Text, BackHandler, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import Button from '../../src/components/ui/Button';
import Icon from '../../src/components/ui/Icon';
import TextField from '../../src/components/ui/TextField';
import AuthLayout from '../../src/features/auth/AuthLayout';
import { useTheme } from '../../src/theme';
import { useUiStore } from '../../src/store/uiStore';
import { useAuthStore } from '../../src/store/authStore';
import { authApi } from '../../src/features/auth/auth.api';
import { notify } from '../../src/lib/notify';
import { getErrorMessage } from '@civic/api-client';

export default function ChangePasswordScreen() {
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { addToast } = useUiStore();
  const { mustChangePassword, setSession, user } = useAuthStore();
  const theme = useTheme();
  // A forced first change, or an account made with a code or Google, has no current password to type.
  const hasPassword = user?.has_password !== false;
  const needsCurrentPassword = !mustChangePassword && hasPassword;
  const isSettingFirstPassword = mustChangePassword || !hasPassword;

  // Prevent back navigation if this is forced change
  // Only Android has a hardware back button; react-native-web reports BackHandler as unsupported.
  useEffect(() => {
    if (!mustChangePassword || Platform.OS !== 'android') return undefined;

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      notify.info('Set a new password to continue.');
      return true;
    });

    return () => subscription.remove();
  }, [mustChangePassword]);

  const validateForm = () => {
    const newErrors = {};

    if (needsCurrentPassword && !form.currentPassword) {
      newErrors.currentPassword = 'Current password is required';
    }

    // New password
    if (form.newPassword.length < 8) {
      newErrors.newPassword = 'Password must be at least 8 characters';
    }

    // Confirm password
    if (form.newPassword !== form.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChangePassword = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const tokens = await authApi.changePassword(
        needsCurrentPassword ? form.currentPassword : null,
        form.newPassword,
        form.confirmPassword
      );

      /*
       * The change ends every session and clears the device's push token. The answer carries new
       * tokens for this device: storing them keeps the user signed in (they used to land on the
       * sign-in screen), reloads the profile and registers the push token again.
       */
      await setSession(tokens.access_token, tokens.refresh_token);
      addToast(isSettingFirstPassword ? 'Password set.' : 'Password changed.', 'success');
      // The root layout leaves this screen alone, so it moves on itself.
      if (!mustChangePassword && router.canGoBack()) router.back();
      else router.replace(user?.role === 'worker' ? '/(worker)/' : '/(citizen)/');
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to change password. Please try again.');
      addToast(message, 'error');
      if (message.includes('Current password')) {
        setErrors({ currentPassword: 'Current password is incorrect' });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title={mustChangePassword ? 'Set Your Password' : hasPassword ? 'Change password' : 'Set a password'}
      subtitle={
        mustChangePassword
          ? 'Welcome! Please set a secure password to activate your account.'
          : hasPassword
            ? 'You stay signed in here. Other devices are signed out.'
            : 'Then you can also sign in with your mobile number or email and this password.'
      }
      // A forced change has no way back: the account is not usable until it is done.
      onBack={!mustChangePassword && router.canGoBack() ? () => router.back() : undefined}
    >
      {mustChangePassword && (
        <View
          style={[styles.notice, { backgroundColor: theme.colors['warning-soft'], borderRadius: theme.radius.md }]}
          accessibilityRole="alert"
        >
          <Icon name="alert-triangle" size={20} color={theme.colors['warning-strong']} />
          <Text style={[theme.type.label, styles.noticeText, { color: theme.colors['warning-strong'] }]}>
            You must set a password before you can access your account.
          </Text>
        </View>
      )}

      {needsCurrentPassword && (
        <TextField
          label="Current password"
          placeholder="Enter current password"
          isSecret
          autoComplete="current-password"
          textContentType="password"
          value={form.currentPassword}
          onChangeText={(text) => setForm((f) => ({ ...f, currentPassword: text }))}
          error={errors.currentPassword}
        />
      )}
      <TextField
        label="New password"
        hint="At least 8 characters."
        placeholder="Min. 8 characters"
        isSecret
        autoComplete="new-password"
        textContentType="newPassword"
        value={form.newPassword}
        onChangeText={(text) => setForm((f) => ({ ...f, newPassword: text }))}
        error={errors.newPassword}
      />
      <TextField
        label="Confirm password"
        placeholder="Re-enter password"
        isSecret
        autoComplete="new-password"
        textContentType="newPassword"
        value={form.confirmPassword}
        onChangeText={(text) => setForm((f) => ({ ...f, confirmPassword: text }))}
        onSubmitEditing={handleChangePassword}
        returnKeyType="go"
        error={errors.confirmPassword}
      />

      <Button onPress={handleChangePassword} isLoading={loading} size="lg" loadingText="Saving…">
        {mustChangePassword ? 'Activate Account' : hasPassword ? 'Change password' : 'Set password'}
      </Button>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  notice: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  noticeText: { flex: 1 },
});
