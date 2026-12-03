import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Session, User as SupabaseUser } from '@supabase/supabase-js';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { DEMO_USERS, firebaseAuth, isFirebaseEmulatorMode } from '@/lib/firebase';
import { ApiClientError, isBackendConfigured, nirbhayaApi, registerSessionExpiredHandler } from '@/services/api';
import { authService, toCompatUser, type AuthCompatUser } from '@/services/authService';
import type { PrivacyPreset, SupportedLocale, UserProfile } from '@/types/api';

interface NewProfile {
  fullName: string;
  username: string;
  preferredLanguage: SupportedLocale;
  privacyPreset?: string;
}

const VALID_PRESETS: readonly PrivacyPreset[] = [
  'friends_first',
  'family_emergency_only',
  'private_outing',
  'party_mode',
  'travel_mode',
  'campus_mode',
  'custom_mode',
];

function buildMetadataProfile(user: SupabaseUser): UserProfile {
  const meta = user.user_metadata ?? {};
  const fullName =
    typeof meta.full_name === 'string' && meta.full_name.trim()
      ? meta.full_name.trim()
      : user.email?.split('@')[0] || 'Nirbhaya Member';
  const username =
    typeof meta.username === 'string' && meta.username.trim()
      ? meta.username.trim()
      : (user.email?.split('@')[0] || 'member').replace(/[^a-zA-Z0-9_]/g, '_');
  const preferredLanguage: SupportedLocale =
    meta.preferred_language === 'mr' || meta.preferred_language === 'hi' ? meta.preferred_language : 'en';
  const rawPreset = typeof meta.privacy_preset === 'string' ? meta.privacy_preset : 'friends_first';
  const activePreset: PrivacyPreset = VALID_PRESETS.includes(rawPreset as PrivacyPreset)
    ? (rawPreset as PrivacyPreset)
    : 'friends_first';

  return {
    userId: user.id,
    fullName,
    username,
    email: user.email,
    preferredLanguage,
    accountStatus: 'active',
    verificationStatus: user.email_confirmed_at ? 'verified' : 'unverified',
    roles: ['user'],
    karmaPoints: 0,
    blockedUserIds: [],
    privacySettings: {
      activePreset,
      allowLocationSharingWithCircles: [],
      allowActivityStatus: true,
      allowPublicAnonymousPosts: true,
      maskContactInfoInCommunity: true,
      autoEscalationDelayMinutes: 5,
      emergencySeverityThreshold: 'medium',
      requireExplicitConsentForTracking: true,
    },
  };
}

interface AuthContextValue {
  user: SupabaseUser | null;
  session: Session | null;
  /** Compatibility user projection (uid/email/emailVerified/displayName) backed by Supabase Auth */
  firebaseUser: AuthCompatUser | null;
  profile: UserProfile | null;
  loading: boolean;
  isAuthenticated: boolean;
  isRecoveryMode: boolean;
  sessionNotice: string | null;
  locale: SupportedLocale;
  darkMode: boolean;
  setLocale: (loc: SupportedLocale) => void;
  toggleDarkMode: () => void;
  signInWithEmail: (email: string, password: string, remember?: boolean) => Promise<void>;
  signInWithGoogle: () => Promise<'existing' | 'new'>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  resendVerificationEmail: (email: string) => Promise<void>;
  completeGoogleProfile: (params: NewProfile) => Promise<void>;
  registerWithEmail: (params: NewProfile & { email: string; password: string }) => Promise<{ needsEmailVerification: boolean }>;
  signInDemoAccount: (kind: keyof typeof DEMO_USERS) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  clearSessionNotice: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const activeUserIdRef = useRef<string | null>(null);
  const hadSessionRef = useRef(false);
  const explicitSignOutRef = useRef(false);
  const creatingProfileForRef = useRef<string | null>(null);
  const profileRequest = useRef(0);
  const localeChosen = useRef(localStorage.getItem('nirbhaya_locale_override') === 'true');
  const [locale, setLocaleState] = useState<SupportedLocale>(() => {
    const saved = localStorage.getItem('nirbhaya_locale');
    return saved === 'mr' || saved === 'hi' ? saved : 'en';
  });
  const [darkMode, setDarkMode] = useState<boolean>(() => localStorage.getItem('nirbhaya_theme') === 'dark');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('nirbhaya_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.lang = locale;
    localStorage.setItem('nirbhaya_locale', locale);
  }, [locale]);

  const loadProfile = useCallback(async (sbUser: SupabaseUser | null) => {
    const request = ++profileRequest.current;
    if (!sbUser) {
      setProfile(null);
      return;
    }

    const fallback = buildMetadataProfile(sbUser);
    if (!isBackendConfigured) {
      setProfile(fallback);
      if (!localeChosen.current) setLocaleState(fallback.preferredLanguage);
      return;
    }

    if (creatingProfileForRef.current === sbUser.id) {
      return;
    }

    try {
      const me = await nirbhayaApi.getMe();
      if (profileRequest.current !== request || activeUserIdRef.current !== sbUser.id) return;
      setProfile(me);
      if (!localeChosen.current && ['en', 'mr', 'hi'].includes(me.preferredLanguage)) {
        setLocaleState(me.preferredLanguage);
      }
    } catch (err) {
      if (profileRequest.current !== request || activeUserIdRef.current !== sbUser.id) return;
      if (err instanceof ApiClientError && err.status === 404 && sbUser.email) {
        try {
          const created = await nirbhayaApi.createProfile({
            fullName: fallback.fullName,
            username: fallback.username,
            preferredLanguage: fallback.preferredLanguage,
            privacyPreset: fallback.privacySettings.activePreset,
            email: sbUser.email,
          });
          if (profileRequest.current !== request || activeUserIdRef.current !== sbUser.id) return;
          setProfile(created);
          return;
        } catch {
          // Fall back to metadata profile if backend profile sync is unavailable
        }
      }
      setProfile(fallback);
      if (!localeChosen.current) setLocaleState(fallback.preferredLanguage);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    registerSessionExpiredHandler(() => {
      explicitSignOutRef.current = true;
      setSessionNotice('Your authentication session expired. Please sign in again.');
      setSession(null);
      setUser(null);
      setProfile(null);
      activeUserIdRef.current = null;
      void authService.signOut();
    });

    const syncSessionState = async (nextSession: Session | null) => {
      if (!mounted) return;
      let resolvedSession = nextSession;

      if (resolvedSession?.expires_at && resolvedSession.expires_at * 1000 <= Date.now()) {
        const refreshed = await authService.refreshSession();
        if (!mounted) return;
        if (!refreshed) {
          resolvedSession = null;
          explicitSignOutRef.current = true;
          setSessionNotice('Your authentication session expired. Please sign in again.');
          await authService.signOut();
        } else {
          resolvedSession = refreshed;
        }
      }

      const nextUser = resolvedSession?.user ?? null;
      activeUserIdRef.current = nextUser?.id ?? null;
      if (resolvedSession) {
        hadSessionRef.current = true;
      }

      setSession(resolvedSession);
      setUser(nextUser);
      setProfile((current) => (current?.userId === nextUser?.id ? current : null));
      await loadProfile(nextUser);
      if (mounted) {
        setLoading(false);
      }
    };

    const unsubscribe = authService.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoveryMode(true);
      } else if (event === 'SIGNED_OUT') {
        setIsRecoveryMode(false);
        if (!explicitSignOutRef.current && hadSessionRef.current) {
          setSessionNotice('Your authentication session expired or ended. Please sign in again.');
        }
        explicitSignOutRef.current = false;
        hadSessionRef.current = false;
      } else if (event === 'USER_UPDATED') {
        setIsRecoveryMode(false);
      }
      void syncSessionState(nextSession);
    });

    void authService.getSession().then((initialSession) => {
      void syncSessionState(initialSession);
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [loadProfile]);

  const signInWithEmail = async (email: string, password: string, remember = true) => {
    setSessionNotice(null);
    const { user: signedInUser, session: signedInSession } = await authService.signIn(email, password, remember);
    activeUserIdRef.current = signedInUser.id;
    hadSessionRef.current = true;
    setIsRecoveryMode(false);
    setSession(signedInSession);
    setUser(signedInUser);
    await loadProfile(signedInUser);
  };

  const signInWithGoogle: AuthContextValue['signInWithGoogle'] = async () => {
    throw new Error('Google sign-in is not enabled with Supabase in this configuration. Continue with email.');
  };

  const resetPassword = async (email: string) => {
    await authService.sendPasswordReset(email);
  };

  const updatePassword = async (newPassword: string) => {
    const updatedUser = await authService.updatePassword(newPassword);
    setIsRecoveryMode(false);
    setUser(updatedUser);
  };

  const resendVerificationEmail = async (email: string) => {
    await authService.resendVerificationEmail(email);
  };

  const completeGoogleProfile: AuthContextValue['completeGoogleProfile'] = async () => {
    throw new Error('Google profile completion is unavailable.');
  };

  const registerWithEmail: AuthContextValue['registerWithEmail'] = async (params) => {
    setSessionNotice(null);
    const result = await authService.signUp(params);

    if (result.user && result.session) {
      creatingProfileForRef.current = result.user.id;
      activeUserIdRef.current = result.user.id;
      hadSessionRef.current = true;
      setSession(result.session);
      setUser(result.user);

      try {
        if (isBackendConfigured) {
          try {
            const created = await nirbhayaApi.createProfile({
              fullName: params.fullName,
              username: params.username,
              preferredLanguage: params.preferredLanguage,
              privacyPreset: params.privacyPreset,
              email: result.user.email ?? params.email,
            });
            ++profileRequest.current;
            setProfile(created);
            if (!localeChosen.current) setLocaleState(created.preferredLanguage);
          } catch (err) {
            if (err instanceof ApiClientError && err.code === 'USERNAME_TAKEN') {
              throw err;
            }
            const fallback = buildMetadataProfile(result.user);
            setProfile(fallback);
            if (!localeChosen.current) setLocaleState(fallback.preferredLanguage);
          }
        } else {
          const fallback = buildMetadataProfile(result.user);
          setProfile(fallback);
          if (!localeChosen.current) setLocaleState(fallback.preferredLanguage);
        }
      } finally {
        creatingProfileForRef.current = null;
      }
    }

    return { needsEmailVerification: result.needsEmailVerification };
  };

  const signInDemoAccount = async (kind: keyof typeof DEMO_USERS) => {
    if (!isFirebaseEmulatorMode) {
      throw new Error('Demo emulator sign-in is only enabled in local Firebase Emulator mode.');
    }
    const account = DEMO_USERS[kind];
    setSessionNotice(null);
    await signInWithEmailAndPassword(firebaseAuth, account.email, account.password);
  };

  const logout = async () => {
    explicitSignOutRef.current = true;
    await authService.signOut();
    activeUserIdRef.current = null;
    hadSessionRef.current = false;
    setIsRecoveryMode(false);
    setSessionNotice(null);
    setSession(null);
    setUser(null);
    setProfile(null);
  };

  const firebaseUser = useMemo(() => toCompatUser(user), [user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        firebaseUser,
        profile,
        loading,
        isAuthenticated: Boolean(user && session),
        isRecoveryMode,
        sessionNotice,
        locale,
        darkMode,
        setLocale: (next) => {
          localeChosen.current = true;
          localStorage.setItem('nirbhaya_locale_override', 'true');
          setLocaleState(next);
        },
        toggleDarkMode: () => setDarkMode((prev) => !prev),
        signInWithEmail,
        signInWithGoogle,
        resetPassword,
        updatePassword,
        resendVerificationEmail,
        completeGoogleProfile,
        registerWithEmail,
        signInDemoAccount,
        logout,
        refreshProfile: () => loadProfile(user),
        clearSessionNotice: () => setSessionNotice(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
