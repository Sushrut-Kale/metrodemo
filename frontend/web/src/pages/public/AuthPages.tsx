import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PublicLayout } from '@/layouts/PublicLayout';
import { Badge, Button, Card, Input, Select, StatusNotice } from '@/components/ui/Primitives';
import { DEMO_USERS, isFirebaseConfigured, isFirebaseEmulatorMode } from '@/lib/firebase';
import { useAuth } from '@/stores/authStore';
import { isBackendConfigured, nirbhayaApi } from '@/services/api';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const registerSchema = z.object({
  fullName: z.string().min(2, 'Enter your full name'),
  username: z.string().min(3, 'Minimum 3 characters').regex(/^[a-zA-Z0-9_]+$/, 'Letters, numbers, and underscore only'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Minimum 8 characters'),
  preferredLanguage: z.enum(['en', 'mr', 'hi']),
  privacyPreset: z.enum(['friends_first', 'private_outing', 'family_emergency_only']),
});

export function LoginPage() {
  const navigate = useNavigate();
  const { signInWithEmail, signInDemoAccount } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [busyDemo, setBusyDemo] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: z.infer<typeof loginSchema>) => {
    setError(null);
    try {
      await signInWithEmail(values.email, values.password);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    }
  };

  const handleDemo = async (kind: keyof typeof DEMO_USERS) => {
    setError(null);
    setBusyDemo(kind);
    try {
      await signInDemoAccount(kind);
      navigate(kind === 'civic' ? '/institution/dashboard' : '/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in with local emulator account.');
    } finally {
      setBusyDemo(null);
    }
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-xl px-4 py-14">
        <Card className="p-7 md:p-9 space-y-6">
          <div>
            <Badge tone="magenta">Firebase Authentication</Badge>
            <h1 className="mt-2 font-display text-3xl font-extrabold">Sign in to Nirbhaya</h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Access your journeys, trusted circles, community threads, and private vault.
            </p>
          </div>

          {(!isFirebaseConfigured || !isBackendConfigured) && (
            <StatusNotice tone="amber">
              {!isFirebaseConfigured
                ? 'Firebase Web Auth is not configured for this deployment (VITE_FIREBASE_API_KEY / VITE_FIREBASE_PROJECT_ID missing). Public pages remain accessible.'
                : 'Backend API is not connected (VITE_API_BASE_URL missing). Sign-in may succeed via Firebase Auth, but profile, journey, and SOS endpoints remain unavailable.'}
            </StatusNotice>
          )}
          {error && <StatusNotice tone="emergency">{error}</StatusNotice>}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-semibold">Email</label>
              <Input id="login-email" type="email" {...register('email')} className="mt-1.5" placeholder="you@example.com" />
              {errors.email && <p className="mt-1 text-xs text-[var(--emergency)]">{errors.email.message}</p>}
            </div>
            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold">Password</label>
              <Input id="login-password" type="password" {...register('password')} className="mt-1.5" placeholder="••••••••" />
              {errors.password && <p className="mt-1 text-xs text-[var(--emergency)]">{errors.password.message}</p>}
            </div>
            <Button type="submit" variant="primary" size="lg" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>

          {isFirebaseEmulatorMode && (
            <div className="border-t border-[var(--border)] pt-5 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Local Firebase Emulator Demo Accounts
              </p>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <Button
                  variant="plum"
                  size="sm"
                  disabled={busyDemo !== null}
                  onClick={() => handleDemo('commuter')}
                >
                  {busyDemo === 'commuter' ? 'Signing in…' : 'Demo Commuter'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busyDemo !== null}
                  onClick={() => handleDemo('civic')}
                >
                  {busyDemo === 'civic' ? 'Signing in…' : 'Demo Civic Officer'}
                </Button>
              </div>
            </div>
          )}

          <p className="text-center text-xs text-[var(--text-muted)]">
            New here?{' '}
            <Link to="/register" className="font-semibold text-[var(--primary)]">
              Create an account
            </Link>{' '}
            or try the{' '}
            <Link to="/demo" className="font-semibold text-[var(--primary)]">
              isolated sandbox
            </Link>
            .
          </p>
        </Card>
      </div>
    </PublicLayout>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const { registerWithEmail } = useAuth();
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { preferredLanguage: 'en', privacyPreset: 'friends_first' },
  });

  const onSubmit = async (values: z.infer<typeof registerSchema>) => {
    setError(null);
    try {
      await registerWithEmail(values);
      navigate('/onboarding');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    }
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-xl px-4 py-14">
        <Card className="p-7 md:p-9 space-y-6">
          <div>
            <Badge tone="sage">Join Nirbhaya</Badge>
            <h1 className="mt-2 font-display text-3xl font-extrabold">Create your account</h1>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Backed by Firebase Auth + Firestore user profiles with strict owner-only privacy defaults.
            </p>
          </div>
          {(!isFirebaseConfigured || !isBackendConfigured) && (
            <StatusNotice tone="amber">
              {!isFirebaseConfigured
                ? 'Firebase Web Auth is not configured for this deployment (VITE_FIREBASE_API_KEY / VITE_FIREBASE_PROJECT_ID missing). Public pages remain accessible.'
                : 'Backend API is not connected (VITE_API_BASE_URL missing). Sign-in may succeed via Firebase Auth, but profile, journey, and SOS endpoints remain unavailable.'}
            </StatusNotice>
          )}
          {error && <StatusNotice tone="emergency">{error}</StatusNotice>}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-name" className="block text-xs font-semibold">Full Name</label>
                <Input id="reg-name" {...register('fullName')} className="mt-1.5" placeholder="Aarohi Deshmukh" />
                {errors.fullName && <p className="mt-1 text-xs text-[var(--emergency)]">{errors.fullName.message}</p>}
              </div>
              <div>
                <label htmlFor="reg-username" className="block text-xs font-semibold">Username</label>
                <Input id="reg-username" {...register('username')} className="mt-1.5" placeholder="aarohi_pune" />
                {errors.username && <p className="mt-1 text-xs text-[var(--emergency)]">{errors.username.message}</p>}
              </div>
            </div>
            <div>
              <label htmlFor="reg-email" className="block text-xs font-semibold">Email</label>
              <Input id="reg-email" type="email" {...register('email')} className="mt-1.5" placeholder="you@example.com" />
              {errors.email && <p className="mt-1 text-xs text-[var(--emergency)]">{errors.email.message}</p>}
            </div>
            <div>
              <label htmlFor="reg-pass" className="block text-xs font-semibold">Password</label>
              <Input id="reg-pass" type="password" {...register('password')} className="mt-1.5" placeholder="At least 8 characters" />
              {errors.password && <p className="mt-1 text-xs text-[var(--emergency)]">{errors.password.message}</p>}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-lang" className="block text-xs font-semibold">Preferred Language</label>
                <Select id="reg-lang" {...register('preferredLanguage')} className="mt-1.5">
                  <option value="en">English</option>
                  <option value="mr">मराठी</option>
                  <option value="hi">हिन्दी</option>
                </Select>
              </div>
              <div>
                <label htmlFor="reg-preset" className="block text-xs font-semibold">Privacy Preset</label>
                <Select id="reg-preset" {...register('privacyPreset')} className="mt-1.5">
                  <option value="friends_first">Friends First</option>
                  <option value="private_outing">Private Outing</option>
                  <option value="family_emergency_only">Family Emergency Only</option>
                </Select>
              </div>
            </div>
            <Button type="submit" variant="primary" size="lg" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Creating profile…' : 'Create Account & Continue'}
            </Button>
          </form>
        </Card>
      </div>
    </PublicLayout>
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
      if (firebaseUser) {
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
