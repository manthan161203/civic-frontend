'use client';
import { useState } from 'react';
import { CircleCheck, KeyRound } from 'lucide-react';
import Link from 'next/link';
import { useAuthStore } from '@/store/authStore';
import { useUiStore } from '@/store/uiStore';
import { profileApi } from '@/features/profile/profile.api';
import { useLocationTree } from '@/features/locations/locations.queries';
import { getErrorMessage } from '@/lib/apiError';
import { findScopeName, formatDate, toE164IndianPhone } from '@civic/domain';

import PageHeader from '@/components/ui/PageHeader';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import Avatar from '@/components/ui/Avatar';
import { StatusBadge } from '@/components/ui/Badge';
import Field, { CONTROL_CLASSES, borderClass, FormError } from '@/components/ui/Field';

/** A success line under a form, the counterpart of FormError. */
function FormSuccess({ message }) {
  if (!message) return null;
  return (
    <p role="status" className="flex items-start gap-2 rounded-control bg-success-soft px-3.5 py-2.5 text-sm text-success-strong">
      <CircleCheck size={16} strokeWidth={2} aria-hidden="true" className="mt-px shrink-0" />
      {message}
    </p>
  );
}

// ── Profile Info Section ───────────────────────────────────────────────────────
function ProfileInfo() {
  const { user, updateUser } = useAuthStore();
  const { addToast } = useUiStore();
  const [name, setName] = useState(user?.name || '');
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  // The admin's own district, taluka or ward, by name.
  const isScopedAdmin = Boolean(user) && user.role !== 'admin';
  const { tree, isPending: isTreePending } = useLocationTree({ enabled: isScopedAdmin });
  const scope = !user
    ? null
    : !isScopedAdmin
      ? 'State-wide'
      : isTreePending
        ? null
        : (findScopeName(tree, user) ?? 'State-wide');

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) { 
      const msg = 'Name cannot be empty.';
      setError(msg);
      addToast(msg, 'error');
      return; 
    }
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const data = await profileApi.updateMyProfile({ name: name.trim() });
      updateUser({ name: data.name });
      setSuccess('Profile updated successfully.');
      addToast('Profile updated successfully!', 'success');
    } catch (err) {
      const errorMsg = getErrorMessage(err, 'Failed to update profile.');
      setError(errorMsg);
      addToast(errorMsg, 'error');
    }
    setSaving(false);
  };

  return (
    <Card title="Profile">
      {/* Avatar + role */}
      <div className="mb-5 flex items-center gap-4 border-b border-divider pb-5">
        <Avatar name={user?.name || 'Admin'} tone="saffron" size="lg" />
        <div className="min-w-0">
          <p className="truncate text-heading font-bold text-ink">{user?.name || '—'}</p>
          <p className="tabular text-sm text-ink-subtle">{user?.phone}</p>
          <div className="mt-1.5">
            <StatusBadge kind="adminRole" value={user?.role} size="md" />
          </div>
        </div>
      </div>

      {/* Read-only fields */}
      <dl className="mb-6 grid gap-3 sm:grid-cols-3">
        {[
          ['Phone', user?.phone || '—'],
          ['Area', scope ?? '—'],
          ['Joined', user?.created_at ? formatDate(user.created_at, 'en-IN') : '—'],
        ].map(([label, value]) => (
          <div key={label} className="rounded-control border border-divider px-3.5 py-2.5">
            <dt className="text-caption text-ink-subtle">{label}</dt>
            <dd className="mt-0.5 truncate text-sm font-bold text-ink">{value}</dd>
          </div>
        ))}
      </dl>

      {/* Editable name */}
      <form onSubmit={handleSave} className="space-y-4">
        <Field label="Display name" htmlFor="profile-name">
          {({ describedBy, invalid }) => (
            <input
              id="profile-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              aria-describedby={describedBy}
              aria-invalid={Boolean(error) || invalid}
              className={`${CONTROL_CLASSES} ${borderClass(Boolean(error))}`}
            />
          )}
        </Field>

        <FormError message={error} />
        <FormSuccess message={success} />

        <div className="flex justify-end">
          <Button type="submit" isLoading={saving} loadingText="Saving…">
            Save changes
          </Button>
        </div>
      </form>
    </Card>
  );
}

// ── Change Phone Section ───────────────────────────────────────────────────────
function ChangePhone() {
  const { user, updateUser } = useAuthStore();
  const { addToast } = useUiStore();
  const [step, setStep] = useState('input'); // 'input' | 'otp'
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const sendOtp = async (e) => {
    e.preventDefault();
    const e164Phone = toE164IndianPhone(phone);
    if (!e164Phone) {
      const msg = 'Enter a valid 10-digit mobile number.';
      setError(msg);
      addToast(msg, 'error');
      return; 
    }
    setLoading(true);
    setError('');
    try {
      await profileApi.sendPhoneChangeCode(e164Phone);
      setPhone(e164Phone);
      setStep('otp');
      addToast('OTP sent successfully!', 'success');
    } catch (err) {
      const errorMsg = getErrorMessage(err, 'Failed to send OTP.');
      setError(errorMsg);
      addToast(errorMsg, 'error');
    }
    setLoading(false);
  };

  const verifyOtp = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) { 
      const msg = 'Enter the 6-digit OTP.';
      setError(msg);
      addToast(msg, 'error');
      return; 
    }
    setLoading(true);
    setError('');
    try {
      const data = await profileApi.changeMyPhone(phone, otp);
      updateUser({ phone: data.phone });
      setSuccess(`Phone updated to ${data.phone}`);
      addToast(`Phone updated to ${data.phone}!`, 'success');
      setStep('input');
      setPhone('');
      setOtp('');
    } catch (err) {
      const errorMsg = getErrorMessage(err, 'Invalid OTP.');
      setError(errorMsg);
      addToast(errorMsg, 'error');
    }
    setLoading(false);
  };

  return (
    <Card
      title="Phone number"
      subtitle={
        <>
          Current number: <span className="tabular font-semibold text-ink-muted">{user?.phone}</span>
        </>
      }
    >
      {step === 'input' ? (
        <form onSubmit={sendOtp} className="max-w-sm space-y-4">
          <Field label="New phone number" htmlFor="profile-new-phone" hint="We send a code to the new number.">
            {({ describedBy }) => (
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-ink-muted">
                  +91
                </span>
                <input
                  id="profile-new-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10-digit number"
                  inputMode="numeric"
                  type="tel"
                  aria-describedby={describedBy}
                  aria-invalid={Boolean(error)}
                  className={`tabular ${CONTROL_CLASSES} ${borderClass(Boolean(error))} pl-12`}
                />
              </div>
            )}
          </Field>
          <FormError message={error} />
          <FormSuccess message={success} />
          <Button type="submit" isLoading={loading} loadingText="Sending code…">
            Send code
          </Button>
        </form>
      ) : (
        <form onSubmit={verifyOtp} className="max-w-sm space-y-4">
          <p className="text-sm text-ink-muted">
            Code sent to <strong className="tabular text-ink">{phone}</strong>
          </p>
          <Field label="Code" htmlFor="profile-otp">
            {({ describedBy }) => (
              <input
                id="profile-otp"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="6-digit code"
                maxLength={6}
                inputMode="numeric"
                autoComplete="one-time-code"
                aria-describedby={describedBy}
                aria-invalid={Boolean(error)}
                className={`tabular ${CONTROL_CLASSES} ${borderClass(Boolean(error))} text-center text-lg font-bold tracking-[0.4em]`}
                autoFocus
              />
            )}
          </Field>
          <FormError message={error} />
          <div className="flex gap-2.5">
            <Button
              variant="secondary"
              onClick={() => { setStep('input'); setOtp(''); setError(''); }}
            >
              Back
            </Button>
            <Button type="submit" isLoading={loading} loadingText="Verifying…">
              Verify and save
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────────
export default function ProfilePage() {
  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader
        title="My profile"
        subtitle="Your name, phone number and the area you look after."
        actions={
          <Link
            href="/change-password"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-surface px-4 text-sm font-semibold text-ink shadow-elevation-1 transition-colors hover:border-border-strong hover:bg-surface-alt"
          >
            <KeyRound size={16} strokeWidth={1.75} aria-hidden="true" />
            Change password
          </Link>
        }
      />
      <ProfileInfo />
      <ChangePhone />
    </div>
  );
}
