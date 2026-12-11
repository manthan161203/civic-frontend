'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FormProvider } from 'react-hook-form';
import { CircleCheck, Info } from 'lucide-react';

import { authApi } from '@/features/auth/auth.api';
import { useApiForm } from '@/hooks/useApiForm';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { logger } from '@/lib/logger';

import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import { TextField, FormError } from '@/components/ui/form';
import CivicLogo from '@/components/ui/CivicLogo';

/**
 * Change the password, set a first one, or the forced change after an invitation.
 *
 * `POST /api/v1/auth/change-password` skips the current-password check when
 * `must_change_password` is true or the account has no password yet
 * (`has_password` false: admins who sign in with a code or Google). Asking those
 * admins for a current password they never had made the page a dead end.
 *
 * ── The behaviour that shapes this screen ────────────────────────────────────
 *
 * On success the backend ends every other session and returns new tokens for
 * this one (in cookie mode as new cookies, the CSRF cookie included, which the
 * API client reads on every write). So the admin stays signed in and carries on.
 */
export default function ChangePasswordPage() {
  const router = useRouter();
  const { user, setSession } = useAuthStore();
  const addToast = useUiStore((s) => s.addToast);
  // The heading of the success card. Kept in state because the saved user no longer has the
  // flags that chose it.
  const [doneTitle, setDoneTitle] = useState(null);

  // `must_change_password` is the reason this route exists; anyone who lands
  // here without it is changing their password voluntarily, or setting a first
  // one, which is also fine.
  const forced = Boolean(user?.must_change_password);
  const isFirstPassword = !forced && user?.has_password === false;
  const needsCurrentPassword = !forced && !isFirstPassword;

  const form = useApiForm({
    defaultValues: { current_password: '', new_password: '', confirm_password: '' },
    onSubmit: (values) =>
      authApi.changePassword(
        needsCurrentPassword ? values.current_password : undefined,
        values.new_password,
        values.confirm_password,
      ),
    onSuccess: (tokens) => {
      logger.info('ChangePassword', 'Password changed; other sessions ended');
      // Bearer mode stores the new pair; cookie mode stores nothing (the cookies are already
      // set) and only takes the fresh user, whose flags are now cleared.
      if (tokens?.user) setSession(tokens.access_token, tokens.refresh_token, tokens.user);
      setDoneTitle(isFirstPassword ? 'Password set' : 'Password changed');
      addToast(
        isFirstPassword ? 'Password set. Other devices were signed out.' : 'Password changed. Other devices were signed out.',
        'success',
        5000,
      );
      router.replace('/dashboard');
    },
  });

  const newPassword = form.watch('new_password');

  // Someone who is not forced and did not come here deliberately has no reason
  // to be on this screen.
  useEffect(() => {
    if (!user) router.replace('/login');
  }, [user, router]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-5 text-center">
          <CivicLogo size="lg" />
          <div>
            <h1 className="text-[1.75rem] font-extrabold tracking-tight text-ink">
              {forced ? 'Set a new password' : isFirstPassword ? 'Set a password' : 'Change your password'}
            </h1>
            <p className="mt-1.5 text-sm text-ink-muted">
              {forced
                ? 'Your account was created with a temporary password. Choose your own to continue.'
                : isFirstPassword
                  ? 'You sign in with a code today. Choose a password for your account.'
                  : 'Your other devices will be signed out afterwards.'}
            </p>
          </div>
        </div>

        <Card padding="lg">
          {doneTitle ? (
            <div className="flex flex-col items-center py-6 text-center">
              <span className="mb-3 flex size-12 items-center justify-center rounded-control bg-success-soft text-success">
                <CircleCheck size={24} strokeWidth={2} aria-hidden="true" />
              </span>
              <p className="text-base font-bold text-ink">{doneTitle}</p>
              <p className="mt-1 text-sm text-ink-muted">
                Taking you to the dashboard…
              </p>
            </div>
          ) : (
            <FormProvider {...form}>
              <form onSubmit={form.submit} className="space-y-4" noValidate>
                <FormError message={form.serverError} />

                {/* Omitted when forced or for a first password: the backend
                    does not check it then, and an admin who signs in with a
                    code has no current password to give. */}
                {needsCurrentPassword && (
                  <TextField
                    name="current_password"
                    label="Current password"
                    type="password"
                    autoComplete="current-password"
                    rules={{ required: 'Enter your current password' }}
                  />
                )}

                <TextField
                  name="new_password"
                  label="New password"
                  type="password"
                  autoComplete="new-password"
                  hint="At least 8 characters."
                  rules={{
                    required: 'Choose a new password',
                    minLength: { value: 8, message: 'Use at least 8 characters' },
                  }}
                />

                <TextField
                  name="confirm_password"
                  label="Confirm new password"
                  type="password"
                  autoComplete="new-password"
                  rules={{
                    required: 'Type the new password again',
                    // Checked here as well as server-side so the mismatch is
                    // caught on blur rather than after a round trip.
                    validate: (value) =>
                      value === newPassword || 'The two passwords do not match',
                  }}
                />

                <p className="flex items-start gap-2 rounded-control bg-surface-alt px-3.5 py-2.5 text-caption font-normal text-ink-muted">
                  <Info size={16} strokeWidth={1.75} aria-hidden="true" className="mt-px shrink-0 text-primary" />
                  Saving signs you out on every other device. You stay signed in here.
                </p>

                <Button
                  type="submit"
                  fullWidth
                  size="lg"
                  isLoading={form.formState.isSubmitting}
                  loadingText="Saving…"
                >
                  {forced ? 'Set password and continue' : isFirstPassword ? 'Set password' : 'Change password'}
                </Button>
              </form>
            </FormProvider>
          )}
        </Card>
      </div>
    </main>
  );
}
