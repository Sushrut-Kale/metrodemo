import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { DEMO_USERS, firebaseAuth, isFirebaseConfigured, isFirebaseEmulatorMode } from '@/lib/firebase';
import { ApiClientError, isBackendConfigured, nirbhayaApi, registerSessionExpiredHandler } from '@/services/api';
import type { SupportedLocale, UserProfile } from '@/types/api';

interface AuthContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  loading: boolean;
  sessionNotice: string | null;
  locale: SupportedLocale;
  darkMode: boolean;
  setLocale: (loc: SupportedLocale) => void;
  toggleDarkMode: () => void;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (params: {
    email: string;
    password: string;
    fullName: string;
    username: string;
    preferredLanguage: SupportedLocale;
    privacyPreset?: string;
  }) => Promise<void>;
  signInDemoAccount: (kind: keyof typeof DEMO_USERS) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  clearSessionNotice: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);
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

  const loadProfile = useCallback(async (user: User | null) => {
    if (!user || !isBackendConfigured) {
      setProfile(null);
      return;
    }
    try {
      const me = await nirbhayaApi.getMe();
      setProfile(me);
      if (me.preferredLanguage === 'en' || me.preferredLanguage === 'mr' || me.preferredLanguage === 'hi') {
        setLocaleState(me.preferredLanguage);
      }
    } catch {
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    registerSessionExpiredHandler(() => {
      setSessionNotice('Your authentication session expired. Please sign in again.');
      setProfile(null);
    });
    const unsub = onAuthStateChanged(firebaseAuth, async (user) => {
      setFirebaseUser(user);
      await loadProfile(user);
      setLoading(false);
    });
    return () => unsub();
  }, [loadProfile]);

  const signInWithEmail = async (email: string, password: string) => {
    if (!isFirebaseConfigured) {
      throw new Error(
        'Firebase Authentication is not configured for this deployment. Set VITE_FIREBASE_API_KEY and VITE_FIREBASE_PROJECT_ID.'
      );
    }
    setSessionNotice(null);
    const cred = await signInWithEmailAndPassword(firebaseAuth, email, password);
    await loadProfile(cred.user);
  };

  const registerWithEmail: AuthContextValue['registerWithEmail'] = async (params) => {
    if (!isFirebaseConfigured) {
      throw new Error(
        'Firebase Authentication is not configured for this deployment. Set VITE_FIREBASE_API_KEY and VITE_FIREBASE_PROJECT_ID.'
      );
    }
    if (!isBackendConfigured) {
      throw new Error(
        'Account registration requires a connected NIRBHAYA backend (VITE_API_BASE_URL) to create your Firestore profile.'
      );
    }
    setSessionNotice(null);
    const cred = await createUserWithEmailAndPassword(firebaseAuth, params.email, params.password);
    try {
      const created = await nirbhayaApi.createProfile({
        fullName: params.fullName,
        username: params.username,
        email: params.email,
        preferredLanguage: params.preferredLanguage,
        privacyPreset: params.privacyPreset || 'friends_first',
      });
      setProfile(created);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 409) {
        await loadProfile(cred.user);
        return;
      }
      throw err;
    }
  };

  const signInDemoAccount = async (kind: keyof typeof DEMO_USERS) => {
    if (!isFirebaseEmulatorMode) {
      throw new Error('Demo emulator sign-in is only enabled in local Firebase Emulator mode.');
    }
    const account = DEMO_USERS[kind];
    setSessionNotice(null);
    const cred = await signInWithEmailAndPassword(firebaseAuth, account.email, account.password);
    await loadProfile(cred.user);
  };

  const logout = async () => {
    await signOut(firebaseAuth);
    setProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        sessionNotice,
        locale,
        darkMode,
        setLocale: setLocaleState,
        toggleDarkMode: () => setDarkMode((prev) => !prev),
        signInWithEmail,
        registerWithEmail,
        signInDemoAccount,
        logout,
        refreshProfile: () => loadProfile(firebaseAuth.currentUser),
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
