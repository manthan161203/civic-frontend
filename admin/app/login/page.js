'use client';
import { useState } from 'react';
import { ArrowLeft, BellRing, CircleCheck, ShieldCheck, Timer, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { isAdminUser, getErrorMessage } from '../../src/api/index';
import { AUTH_MODE } from '@/api/http';
import { authApi } from '@/features/auth/auth.api';
import GoogleSignInButton, { GOOGLE_CLIENT_ID } from '@/features/auth/GoogleSignInButton';
import { useAuthStore } from '../../src/store/authStore';
import { useUiStore } from '../../src/store/uiStore';
import CivicLogo from '@/components/ui/CivicLogo';
import Button from '@/components/ui/Button';
import { CONTROL_CLASSES, borderClass, FormError } from '@/components/ui/Field';
import { toE164IndianPhone } from '@civic/domain';

export default function LoginPage() {
  const router = useRouter();
  const { setSession } = useAuthStore();
  const { addToast } = useUiStore();
  const [step, setStep] = useState('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [countdown, setCountdown] = useState(0);
  // Where the code went, in the server's words. While SMS sender registration is pending the
  // backend may email it instead (OTP_DELIVERY), and the admin has to know to check their inbox.
  const [deliveryMessage, setDeliveryMessage] = useState('');
  const wasEmailed = /email/i.test(deliveryMessage);

  const maskPhone = (phoneNumber) => {
    if (!phoneNumber) return '';
    // Show only last 4 digits, e.g., "+91****1203"
    return phoneNumber.slice(0, 3) + '****' + phoneNumber.slice(-4);
  };

  const startCountdown = () => {
    setCountdown(60);
    const t = setInterval(() => {
      setCountdown((c) => { if (c <= 1) { clearInterval(t); return 0; } return c - 1; });
    }, 1000);
  };

  const sendOtp = async (e) => {
    e.preventDefault();
    setError('');
    const e164Phone = toE164IndianPhone(phone);
    if (!e164Phone) { setError('Enter a valid 10-digit mobile number.'); return; }
    setLoading(true);
    try {
      const sent = await authApi.sendSignInCode(e164Phone);
      setPhone(e164Phone);
      setDeliveryMessage(sent?.message ?? '');
      setStep('otp');
      addToast(sent?.message || 'OTP sent successfully', 'success');
      startCountdown();
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to send OTP.');
      setError(msg);
      addToast(msg, 'error');
    }
    setLoading(false);
  };

  const verifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    if (otp.length !== 6) { setError('Enter the 6-digit OTP.'); return; }
    setLoading(true);
    try {
      finishSignIn(await authApi.signInWithCode(phone, otp));
    } catch (err) {
      const msg = getErrorMessage(err, 'Invalid OTP.');
      setError(msg);
      addToast(msg, 'error');
    }
    setLoading(false);
  };

  const signInWithGoogle = async (idToken) => {
    setError('');
    setLoading(true);
    try {
      finishSignIn(await authApi.signInWithGoogle(idToken));
    } catch (err) {
      const msg = getErrorMessage(err, 'Google sign-in failed.');
      setError(msg);
      addToast(msg, 'error');
    }
    setLoading(false);
  };

  // The steps after any sign-in. `TokenResponse` already carries the user, so there is no
  // second round-trip to /auth/me.
  const finishSignIn = (data) => {
    const user = data.user;
    if (!isAdminUser(user)) {
      // A cookie sign-in already set the cookies; end that session so none are left behind.
      if (AUTH_MODE === 'cookie') authApi.signOut().catch(() => {});
      setError('Access denied. Administrator accounts only.');
      return;
    }
    setSession(data.access_token, data.refresh_token, user);
    // The backend returns this when an account was bootstrapped or reset and
    // the password has not been rotated yet. The console's own change-password
    // screen takes it from here (the guard holds every other page until then).
    if (data.must_change_password) {
      addToast('Choose a new password to continue.', 'warning');
      router.push('/change-password');
    } else {
      addToast('Signed in successfully', 'success');
      router.push('/dashboard');
    }
  };

  // The art panel describes what the console does in words. It never shows figures: anything
  // that looks like live numbers on a sign-in page would be made up.
  const artPanelStyle = {
    backgroundImage:
      'radial-gradient(420px 260px at 90% 0%, color-mix(in srgb, var(--color-saffron) 40%, transparent), transparent 70%), var(--gradient-brand)',
  };
  const gridStyle = {
    backgroundImage:
      'linear-gradient(color-mix(in srgb, var(--color-on-brand) 8%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in srgb, var(--color-on-brand) 8%, transparent) 1px, transparent 1px)',
    backgroundSize: '48px 48px',
  };

  const resetToPhone = () => { setStep('phone'); setPhone(''); setOtp(''); setError(''); };

  return (
    <div className="flex min-h-screen flex-wrap bg-surface">
      <div className="flex flex-[1_1_480px] items-center justify-center px-6 py-12">
        <div className="w-full max-w-[400px]">
          <CivicLogo size="lg" />

          {step === 'phone' ? (
            <>
              <h1 className="mb-2 mt-10 text-[2.125rem] font-extrabold leading-tight tracking-tight text-ink">
                Welcome back
              </h1>
              <p className="mb-7 text-body text-ink-muted">
                Sign in to manage issues across your area.
              </p>

              <form onSubmit={sendOtp} className="space-y-5" noValidate>
                <div>
                  <label htmlFor="login-phone" className="mb-1.5 block text-label text-ink">
                    Mobile number
                  </label>
                  <div className="flex gap-2">
                    <span className="flex h-12 shrink-0 items-center rounded-control border border-border bg-surface-alt px-3.5 text-sm font-semibold text-ink-muted">
                      +91
                    </span>
                    <input
                      id="login-phone"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="10-digit number"
                      className={`${CONTROL_CLASSES} ${borderClass(Boolean(error))} h-12 min-w-0 flex-1 text-body`}
                      aria-invalid={Boolean(error)}
                      aria-describedby={error ? 'login-error' : 'login-phone-hint'}
                      maxLength={10}
                      required
                      autoFocus
                    />
                  </div>
                  <p id="login-phone-hint" className="mt-2 text-caption font-normal text-ink-subtle">
                    We send a 6-digit code to sign you in.
                  </p>
                </div>

                {error && (
                  <div id="login-error">
                    <FormError message={error} />
                  </div>
                )}

                <Button type="submit" size="lg" fullWidth isLoading={loading} loadingText="Sending…">
                  Send code
                </Button>

                {GOOGLE_CLIENT_ID && (
                  <>
                    <div className="flex items-center gap-3" aria-hidden="true">
                      <div className="h-px flex-1 bg-border" />
                      <span className="text-caption text-ink-subtle">or</span>
                      <div className="h-px flex-1 bg-border" />
                    </div>
                    <GoogleSignInButton onIdToken={signInWithGoogle} onError={setError} />
                  </>
                )}
              </form>
            </>
          ) : (
            <>
              <h1 className="mb-2 mt-10 text-[2.125rem] font-extrabold leading-tight tracking-tight text-ink">
                Enter your code
              </h1>
              <p className="mb-7 text-body text-ink-muted">
                {wasEmailed ? deliveryMessage : `We sent a 6-digit code to ${maskPhone(phone)}.`}
              </p>

              <form onSubmit={verifyOtp} className="space-y-5" noValidate>
                <div>
                  <label htmlFor="login-otp" className="mb-1.5 block text-label text-ink">
                    6-digit code
                  </label>
                  <input
                    id="login-otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="••••••"
                    className={`${CONTROL_CLASSES} ${borderClass(Boolean(error))} tabular h-14 text-center text-[1.75rem] font-bold tracking-[0.5em]`}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? 'login-error' : undefined}
                    autoFocus
                    maxLength={6}
                  />
                </div>

                {error && (
                  <div id="login-error">
                    <FormError message={error} />
                  </div>
                )}

                <Button type="submit" size="lg" fullWidth isLoading={loading} loadingText="Verifying…">
                  Verify and sign in
                </Button>

                <div className="flex items-center justify-between gap-3 text-sm text-ink-muted">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={resetToPhone}
                    leadingIcon={<ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />}
                  >
                    Change number
                  </Button>
                  {countdown > 0 ? (
                    <p aria-live="polite">
                      Resend code in <span className="tabular font-semibold text-ink">{countdown}s</span>
                    </p>
                  ) : (
                    <Button variant="ghost" size="sm" onClick={sendOtp}>
                      Resend code
                    </Button>
                  )}
                </div>
              </form>
            </>
          )}

          <p className="mt-7 flex items-center gap-2 text-caption text-ink-subtle">
            <ShieldCheck size={16} strokeWidth={1.75} aria-hidden="true" />
            Admin access only. Every action is logged.
          </p>
        </div>
      </div>

      <div
        aria-hidden="true"
        style={artPanelStyle}
        className="relative m-4 hidden min-h-[calc(100vh-2rem)] flex-[1_1_560px] flex-col justify-end overflow-hidden rounded-[28px] p-14 text-on-brand lg:flex"
      >
        <div className="absolute inset-0" style={gridStyle} />
        <div className="absolute inset-x-14 top-16 flex flex-col gap-3.5">
          <div className="grid grid-cols-3 gap-3 rounded-card bg-surface p-4 text-ink shadow-elevation-3">
            {[
              { icon: Users, label: 'Assign the right worker' },
              { icon: Timer, label: 'Watch every deadline' },
              { icon: BellRing, label: 'Keep citizens updated' },
            ].map(({ icon: FeatureIcon, label }) => (
              <div key={label} className="flex flex-col gap-2">
                <span className="flex size-9 items-center justify-center rounded-control bg-primary-soft text-primary">
                  <FeatureIcon size={18} strokeWidth={1.75} />
                </span>
                <span className="text-sm font-semibold leading-snug">{label}</span>
              </div>
            ))}
          </div>
          <div className="flex w-[62%] items-center gap-3 self-end rounded-[18px] bg-surface px-4 py-3.5 text-ink shadow-elevation-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-control bg-success-soft text-success">
              <CircleCheck size={18} strokeWidth={2} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold">Fixes checked against the photo</p>
              <p className="text-caption text-ink-subtle">The after-photo is compared with the report</p>
            </div>
          </div>
        </div>
        <h2 className="relative mb-2.5 text-[2.375rem] font-extrabold leading-[1.1] tracking-tight">
          Every ward, every issue,
          <br />
          one calm console.
        </h2>
        <p className="relative max-w-[440px] text-[1.0625rem] opacity-85">
          Assign the right crew, watch deadlines and keep citizens updated automatically.
        </p>
      </div>
    </div>
  );
}
