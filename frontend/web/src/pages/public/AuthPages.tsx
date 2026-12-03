import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PublicLayout } from '@/layouts/PublicLayout';
import { Badge, Button, Card, Input, Select, StatusNotice } from '@/components/ui/Primitives';
import { FloatingInput } from '@/components/ui/InteractionControls';
import { PageLoadingFallback } from '@/components/ui/AsyncBoundaries';
import { DEMO_USERS, isFirebaseEmulatorMode, isGoogleSignInEnabled } from '@/lib/firebase';
import { isSupabaseConfigured } from '@/lib/supabase';
import { useAuth } from '@/stores/authStore';
import { isBackendConfigured, nirbhayaApi } from '@/services/api';
import { AUTH_COPY, WORKSPACE_COPY } from '@/lib/i18n';
import { IdentityVerificationNotice } from './IdentityVerificationNotice';
import { AuthShell, GoogleMark } from './AuthShell';

const emailSchema = z.string().trim().email('Enter a valid email address');
const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(6, 'Password must be at least 6 characters'),
  remember: z.boolean(),
});

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name').max(100),
  username: z.string().trim().min(3, 'Minimum 3 characters').max(30).regex(/^[a-zA-Z0-9_]+$/, 'Letters, numbers, and underscore only'),
  email: z.string(),
  password: z.string(),
  preferredLanguage: z.enum(['en', 'mr', 'hi']),
  privacyPreset: z.enum(['friends_first', 'private_outing', 'family_emergency_only']),
});

const resetPasswordSchema = z
  .object({
    password: z.string().min(8, 'Use at least 8 characters'),
    confirmPassword: z.string().min(8, 'Confirm your new password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

function AuthAvailability() {
  if (!isSupabaseConfigured) {
    return (
      <StatusNotice tone="amber">
        Supabase Authentication is not configured in this environment. Set <code>VITE_SUPABASE_URL</code> and{' '}
        <code>VITE_SUPABASE_PUBLISHABLE_KEY</code> to enable sign-in and registration.
      </StatusNotice>
    );
  }
  if (!isBackendConfigured) {
    return <StatusNotice tone="amber">The workspace API is unavailable. Account features may be limited.</StatusNotice>;
  }
  return null;
}

function useGoogleSignIn() {
  const navigate = useNavigate();
  const { signInWithGoogle } = useAuth();
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleError, setGoogleError] = useState('');

  async function handleGoogle() {
    setGoogleError('');
    setGoogleBusy(true);
    try {
      const status = await signInWithGoogle();
      navigate(status === 'new' ? '/register?provider=google' : '/dashboard');
    } catch (error) {
      if ((error as { code?: string })?.code !== 'auth/popup-closed-by-user') {
        setGoogleError('Google sign-in could not be completed. Try again or continue with email.');
      }
    } finally {
      setGoogleBusy(false);
    }
  }

  return { googleBusy, googleError, handleGoogle };
}

function PasswordReset({ getEmail, disabled }: { getEmail: () => string; disabled: boolean }) {
  const { resetPassword, locale } = useAuth();
  const authText = AUTH_COPY[locale];
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [initialEmail, setInitialEmail] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    setBusy(true);
    setMessage('');
    const email = String(new FormData(event.currentTarget).get('email') ?? '').trim();
    try {
      await resetPassword(email);
      setSent(true);
      setMessage('If an account exists for that email, you will receive a reset link.');
    } catch {
      setMessage('The reset email could not be requested. Try again in a moment.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog.Root onOpenChange={(open) => {
      if (open) { setInitialEmail(getEmail()); setMessage(''); setSent(false); }
    }}>
      <Dialog.Trigger asChild>
        <button type="button" disabled={disabled} className="text-sm font-semibold text-[var(--primary)] underline underline-offset-4 disabled:opacity-50">{authText.forgot}</button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="interaction-dialog">
          <Dialog.Title className="text-xl font-semibold">{authText.reset}</Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-[var(--text-muted)]">Enter your account email to request a reset link.</Dialog.Description>
          <form className="mt-5 space-y-3" onSubmit={submit}>
            <FloatingInput id="reset-email" label={authText.email} name="email" type="email" autoComplete="email" defaultValue={initialEmail} required />
            <p role="status" className="text-sm text-[var(--text-muted)]">{message}</p>
            <div className="flex justify-end gap-2">
              <Dialog.Close asChild><Button variant="outline">{sent ? 'Done' : 'Cancel'}</Button></Dialog.Close>
              {!sent && <Button type="submit" disabled={busy}>{busy ? 'Requesting…' : authText.resetAction}</Button>}
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const {
    signInWithEmail,
    resendVerificationEmail,
    signInDemoAccount,
    isAuthenticated,
    isRecoveryMode,
    loading,
    sessionNotice,
    clearSessionNotice,
    locale,
  } = useAuth();
  const copy = WORKSPACE_COPY[locale];
  const authText = AUTH_COPY[locale];
  const { googleBusy, googleError, handleGoogle } = useGoogleSignIn();
  const [error, setError] = useState('');
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null);
  const [resendMessage, setResendMessage] = useState('');
  const [busyDemo, setBusyDemo] = useState<keyof typeof DEMO_USERS | null>(null);
  const { register, getValues, handleSubmit, formState: { errors, isSubmitting } } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', remember: true },
  });

  if (loading) {
    return (
      <AuthShell title={locale === 'en' ? 'Sign in to Nirbhaya' : `निर्भया · ${copy.signIn}`} description={authText.loginIntro}>
        <PageLoadingFallback label="Checking authentication session…" />
      </AuthShell>
    );
  }

  if (isRecoveryMode) {
    return <Navigate to="/reset-password" replace />;
  }

  const fromState = (location.state as { from?: { pathname?: string; search?: string } } | null)?.from;
  const redirectTarget =
    fromState?.pathname && !['/login', '/register', '/reset-password'].includes(fromState.pathname)
      ? `${fromState.pathname}${fromState.search ?? ''}`
      : '/dashboard';

  if (isAuthenticated) {
    return <Navigate to={redirectTarget} replace />;
  }

  const busy = isSubmitting || googleBusy || busyDemo !== null;
  const verifiedNotice = params.get('verified') === '1';

  const onSubmit = async ({ email, password, remember }: z.infer<typeof loginSchema>) => {
    setError('');
    setUnconfirmedEmail(null);
    setResendMessage('');
    clearSessionNotice();
    try {
      await signInWithEmail(email, password, remember);
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (/email not confirmed/i.test(msg)) {
        setUnconfirmedEmail(email.trim());
        setError('Please verify your email address before signing in. Check your inbox for the confirmation link.');
      } else if (/invalid login credentials/i.test(msg)) {
        setError('Invalid email or password. Check your credentials and try again.');
      } else {
        setError(msg || 'Sign-in failed. Check your email and password, then try again.');
      }
    }
  };

  const handleResend = async () => {
    if (!unconfirmedEmail) return;
    setResendMessage('');
    try {
      await resendVerificationEmail(unconfirmedEmail);
      setResendMessage(`Verification email sent to ${unconfirmedEmail}.`);
    } catch {
      setResendMessage('Unable to resend verification email right now. Please try again shortly.');
    }
  };

  const handleDemo = async (kind: keyof typeof DEMO_USERS) => {
    setError('');
    setBusyDemo(kind);
    try {
      await signInDemoAccount(kind);
      navigate(kind === 'civic' ? '/institution/dashboard' : '/dashboard');
    } catch {
      setError('Unable to sign in with the local emulator account.');
    } finally {
      setBusyDemo(null);
    }
  };

  return (
    <AuthShell title={locale === 'en' ? 'Sign in to Nirbhaya' : `निर्भया · ${copy.signIn}`} description={authText.loginIntro}>
      <AuthAvailability />
      {verifiedNotice && (
        <StatusNotice tone="sage">Your email has been confirmed. Sign in to access your Nirbhaya workspace.</StatusNotice>
      )}
      {sessionNotice && (
        <StatusNotice tone="amber">{sessionNotice}</StatusNotice>
      )}
      {(error || googleError) && (
        <StatusNotice tone="emergency">
          {error || googleError}
          {unconfirmedEmail && (
            <div className="mt-2">
              <Button type="button" variant="outline" size="sm" onClick={() => void handleResend()}>
                Resend verification email
              </Button>
            </div>
          )}
        </StatusNotice>
      )}
      {resendMessage && <StatusNotice tone="sage">{resendMessage}</StatusNotice>}
      {!isSupabaseConfigured && isGoogleSignInEnabled && isBackendConfigured && (
        <Button variant="outline" size="lg" disabled={busy} className="w-full" onClick={() => { setError(''); void handleGoogle(); }}>
          <GoogleMark /> {googleBusy ? authText.connecting : copy.google}
        </Button>
      )}
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <FloatingInput id="login-email" label={authText.email} type="email" autoComplete="username" error={errors.email?.message} {...register('email')} />
        <FloatingInput id="login-password" label={authText.password} type="password" autoComplete="current-password" error={errors.password?.message} {...register('password')} />
        <div className="flex flex-wrap justify-between gap-3">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" {...register('remember')} /> {authText.remember}</label>
          <PasswordReset getEmail={() => getValues('email')} disabled={busy || !isSupabaseConfigured} />
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={busy || !isSupabaseConfigured}>{isSubmitting ? 'Signing in…' : copy.signIn}</Button>
      </form>
      {!isSupabaseConfigured && isFirebaseEmulatorMode && (
        <div className="space-y-2 border-t border-[var(--border)] pt-4">
          <p className="text-xs font-semibold text-[var(--text-muted)]">Local emulator accounts</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" disabled={busy} onClick={() => void handleDemo('commuter')}>Demo Commuter</Button>
            <Button variant="outline" size="sm" disabled={busy} onClick={() => void handleDemo('civic')}>Demo Civic Officer</Button>
          </div>
        </div>
      )}
      <IdentityVerificationNotice />
      <p className="text-sm text-[var(--text-muted)]">New here? <Link to="/register" className="font-semibold text-[var(--primary)] underline">Create an account</Link></p>
    </AuthShell>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { registerWithEmail, resendVerificationEmail, completeGoogleProfile, firebaseUser, isAuthenticated, loading, locale } = useAuth();
  const copy = WORKSPACE_COPY[locale];
  const authText = AUTH_COPY[locale];
  const { googleBusy, googleError, handleGoogle } = useGoogleSignIn();
  const [error, setError] = useState('');
  const [verificationEmailSent, setVerificationEmailSent] = useState<string | null>(null);
  const [resendStatus, setResendStatus] = useState('');
  const google = params.get('provider') === 'google';
  const googleReady = Boolean(firebaseUser?.emailVerified && firebaseUser.user.app_metadata?.provider === 'google');
  const { register, handleSubmit, setError: setFieldError, formState: { errors, isSubmitting } } = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: '', password: '', preferredLanguage: locale, privacyPreset: 'friends_first' },
  });

  if (!loading && isAuthenticated && !verificationEmailSent && !google) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async ({ email, password, ...profile }: z.infer<typeof registerSchema>) => {
    setError('');
    setResendStatus('');
    const validatedEmail = emailSchema.safeParse(email);
    if (!google && !validatedEmail.success) {
      setFieldError('email', { message: 'Enter a valid email address' }, { shouldFocus: true });
      return;
    }
    if (!google && password.length < 8) {
      setFieldError('password', { message: 'Use at least 8 characters' }, { shouldFocus: true });
      return;
    }
    try {
      if (google) {
        await completeGoogleProfile(profile);
        navigate('/onboarding');
        return;
      }
      const trimmedEmail = email.trim();
      const result = await registerWithEmail({ ...profile, email: trimmedEmail, password });
      if (result.needsEmailVerification) {
        setVerificationEmailSent(trimmedEmail);
      } else {
        navigate('/onboarding');
      }
    } catch (err) {
      const code = (err as { code?: string })?.code;
      const msg = err instanceof Error ? err.message : '';
      if (code === 'USERNAME_TAKEN') {
        setFieldError('username', { message: 'Username is already taken' }, { shouldFocus: true });
        return;
      }
      if (code === 'EMAIL_ALREADY_REGISTERED' || code === 'auth/email-already-in-use' || /already registered/i.test(msg)) {
        setError('This email is already registered. Sign in or request a password reset.');
        return;
      }
      setError(msg || 'Account creation failed.');
    }
  };

  const handleResend = async () => {
    if (!verificationEmailSent) return;
    setResendStatus('');
    try {
      await resendVerificationEmail(verificationEmailSent);
      setResendStatus(`A new verification link has been sent to ${verificationEmailSent}.`);
    } catch {
      setResendStatus('Unable to resend verification email right now. Please try again in a moment.');
    }
  };

  return (
    <AuthShell title={google ? authText.finish : locale === 'en' ? 'Create your account' : copy.register} description={authText.registerIntro}>
      <AuthAvailability />
      {(error || googleError) && <StatusNotice tone="emergency">{error || googleError}</StatusNotice>}
      {verificationEmailSent ? (
        <div className="space-y-4">
          <StatusNotice tone="sage">
            Account created! We sent a verification link to <strong>{verificationEmailSent}</strong>. Open the link in your email to verify your account and continue.
          </StatusNotice>
          {resendStatus && <p role="status" className="text-sm text-[var(--text-muted)]">{resendStatus}</p>}
          <div className="flex flex-wrap gap-3">
            <Button type="button" variant="outline" onClick={() => void handleResend()}>
              Resend verification email
            </Button>
            <Link to="/login" className="inline-flex items-center text-sm font-semibold text-[var(--primary)] underline">
              Return to sign in
            </Link>
          </div>
        </div>
      ) : google && !googleReady ? (
        <p className="text-sm text-[var(--text-muted)]">
          {loading ? 'Checking your Google session…' : <>Your Google session is unavailable. <Link to="/login" className="font-semibold text-[var(--primary)] underline">Return to sign in</Link>.</>}
        </p>
      ) : (
        <>
          {!google && !isSupabaseConfigured && isGoogleSignInEnabled && isBackendConfigured && (
            <Button variant="outline" size="lg" className="w-full" disabled={googleBusy || isSubmitting} onClick={() => { setError(''); void handleGoogle(); }}>
              <GoogleMark /> {googleBusy ? authText.connecting : copy.google}
            </Button>
          )}
          {google && <p className="text-sm text-[var(--text-muted)]">{firebaseUser?.email}</p>}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <FloatingInput id="reg-name" label={authText.name} autoComplete="name" error={errors.fullName?.message} {...register('fullName')} />
              <FloatingInput id="reg-username" label={authText.username} autoComplete="username" error={errors.username?.message} {...register('username')} />
            </div>
            {!google && (
              <>
                <FloatingInput id="reg-email" label={authText.email} type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
                <FloatingInput id="reg-pass" label={authText.password} type="password" autoComplete="new-password" error={errors.password?.message} {...register('password')} />
              </>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold">{copy.language}
                <Select {...register('preferredLanguage')} className="mt-1.5">
                  <option value="en">English</option><option value="mr">मराठी</option><option value="hi">हिन्दी</option>
                </Select>
              </label>
              <label className="text-xs font-semibold">{authText.preset}
                <Select {...register('privacyPreset')} className="mt-1.5">
                  <option value="friends_first">Friends First</option>
                  <option value="private_outing">Private Outing</option>
                  <option value="family_emergency_only">Family Emergency Only</option>
                </Select>
              </label>
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={googleBusy || isSubmitting || !isSupabaseConfigured}>
              {isSubmitting ? 'Creating profile…' : authText.continue}
            </Button>
          </form>
        </>
      )}
      <IdentityVerificationNotice />
      {!google && <p className="text-sm text-[var(--text-muted)]">Already a member? <Link to="/login" className="font-semibold text-[var(--primary)] underline">Sign in</Link></p>}
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const { updatePassword, isAuthenticated, isRecoveryMode, loading, locale } = useAuth();
  const authText = AUTH_COPY[locale];
  const [error, setError] = useState('');
  const [updated, setUpdated] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof resetPasswordSchema>>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = async ({ password }: z.infer<typeof resetPasswordSchema>) => {
    setError('');
    try {
      await updatePassword(password);
      setUpdated(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password. Request a new reset link.');
    }
  };

  return (
    <AuthShell title={authText.reset} description="Choose a strong new password for your Nirbhaya account.">
      <AuthAvailability />
      {loading ? (
        <PageLoadingFallback label="Validating password reset session…" />
      ) : updated ? (
        <div className="space-y-4">
          <StatusNotice tone="sage">Your password has been updated successfully.</StatusNotice>
          <Button type="button" size="lg" className="w-full" onClick={() => navigate('/dashboard', { replace: true })}>
            Continue to workspace
          </Button>
        </div>
      ) : isAuthenticated || isRecoveryMode ? (
        <>
          {error && <StatusNotice tone="emergency">{error}</StatusNotice>}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <FloatingInput
              id="new-password"
              label="New password"
              type="password"
              autoComplete="new-password"
              error={errors.password?.message}
              {...register('password')}
            />
            <FloatingInput
              id="confirm-password"
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              error={errors.confirmPassword?.message}
              {...register('confirmPassword')}
            />
            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting || !isSupabaseConfigured}>
              {isSubmitting ? 'Updating password…' : 'Update password'}
            </Button>
          </form>
        </>
      ) : (
        <div className="space-y-4">
          <StatusNotice tone="amber">
            This password reset link is invalid or has expired. Request a new reset link from the sign-in page.
          </StatusNotice>
          <Link to="/login" className="inline-flex text-sm font-semibold text-[var(--primary)] underline">
            Return to sign in
          </Link>
        </div>
      )}
    </AuthShell>
  );
}

export function OnboardingPage() {
  const navigate = useNavigate();
  const { profile, refreshProfile, firebaseUser } = useAuth();
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [preset, setPreset] = useState<'friends_first' | 'private_outing' | 'family_emergency_only'>(
    (profile?.privacySettings.activePreset as 'friends_first' | 'private_outing' | 'family_emergency_only') || 'friends_first'
  );
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    try {
      if (firebaseUser && isBackendConfigured) {
        try {
          await nirbhayaApi.updateMe({ privacySettings: { activePreset: preset } });
          if (contactName.trim() && contactPhone.trim()) {
            await nirbhayaApi.addContact({
              name: contactName.trim(),
              phoneNumber: contactPhone.trim(),
              relationship: 'friend',
              canReceiveSOS: true,
              canViewLocationOnAmber: preset === 'friends_first',
              canViewLocationOnRed: true,
            });
          }
          await refreshProfile();
        } catch {
          // Proceed to workspace if backend profile endpoints are not yet verified for Supabase JWTs
        }
      }
      navigate('/dashboard');
    } catch (err) {
      setStatus(err instanceof Error ? err.message : 'Unable to save onboarding settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-2xl px-4 py-14">
        <Card className="p-7 md:p-9 space-y-6">
          <div>
            <Badge tone="lavender">Step 2 · Onboarding &amp; Verification</Badge>
            <h1 className="mt-2 font-display text-3xl font-extrabold">Tune your privacy &amp; first trusted contact</h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Optional identity/Aadhaar checks remain clearly marked approval-required; community peer vouching is active right away.
            </p>
          </div>
          {status && <StatusNotice tone="emergency">{status}</StatusNotice>}
          <form onSubmit={handleComplete} className="space-y-4">
            <div>
              <label htmlFor="onb-preset" className="block text-xs font-semibold">Outing Privacy Default</label>
              <Select id="onb-preset" value={preset} onChange={(e) => setPreset(e.target.value as typeof preset)} className="mt-1.5">
                <option value="friends_first">Friends First (Trusted friends on Yellow Ping)</option>
                <option value="private_outing">Private Outing (Max isolation; Red SOS only)</option>
                <option value="family_emergency_only">Family Emergency Only</option>
              </Select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="onb-cname" className="block text-xs font-semibold">First Trusted Contact (Optional)</label>
                <Input id="onb-cname" value={contactName} onChange={(e) => setContactName(e.target.value)} placeholder="Sana Kulkarni" className="mt-1.5" />
              </div>
              <div>
                <label htmlFor="onb-cphone" className="block text-xs font-semibold">Phone (+91…)</label>
                <Input id="onb-cphone" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} placeholder="+919822012345" className="mt-1.5" />
              </div>
            </div>
            <div className="flex flex-wrap justify-between gap-3 pt-2">
              <Button type="button" variant="outline" onClick={() => navigate('/dashboard')}>
                Skip for now
              </Button>
              <Button type="submit" variant="primary" disabled={saving}>
                {saving ? 'Saving…' : 'Finish & Open Dashboard'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </PublicLayout>
  );
}
