import { useState } from 'react';
import { StyleSheet, Text, Pressable } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import Button from '../../src/components/ui/Button';
import TextField from '../../src/components/ui/TextField';
import AuthLayout from '../../src/features/auth/AuthLayout';
import { useTheme } from '../../src/theme';
import { useUiStore } from '../../src/store/uiStore';
import { useAuthStore } from '../../src/store/authStore';
import { getErrorMessage } from '@civic/api-client';
import { authApi } from '../../src/features/auth/auth.api';

export default function ResetPasswordScreen() {
  const { phone, code } = useLocalSearchParams();
  const [form, setForm] = useState({
    newPassword: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { addToast } = useUiStore();
  const { setSession } = useAuthStore();
  const theme = useTheme();

  const validateForm = () => {
    const newErrors = {};

    if (form.newPassword.length < 8) {
      newErrors.newPassword = 'Password must be at least 8 characters';
    }

    if (form.newPassword !== form.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleResetPassword = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      const response = await authApi.resetPassword(phone, code, form.newPassword, form.confirmPassword);

      // Auto-login — root layout will route to the correct home based on role
      await setSession(response.access_token, response.refresh_token);
      addToast('Password reset successfully!', 'success');
    } catch (err) {
      const message = getErrorMessage(err, 'Failed to reset password. Please try again.');
      addToast(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Only the forgot-password screen sends a user here, with a code it has already checked.
  if (!phone || !code) return <Redirect href="/(auth)/forgot-password" />;

  return (
    <AuthLayout
      title="Create a new password"
      subtitle="Code checked. Choose a new password; you are signed in when it is saved."
      footer={
        <Pressable onPress={() => router.push('/(auth)/login')} style={styles.link} accessibilityRole="link">
          <Text style={[theme.type.label, { color: theme.colors.primary }]}>Back to Login</Text>
        </Pressable>
      }
    >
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
        onSubmitEditing={handleResetPassword}
        returnKeyType="go"
        error={errors.confirmPassword}
      />
      <Button onPress={handleResetPassword} isLoading={loading} size="lg" loadingText="Saving…">
        Reset Password
      </Button>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  link: { minHeight: 48, justifyContent: 'center', alignItems: 'center' },
});
