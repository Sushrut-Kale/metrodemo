import type { AuthChangeEvent, Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, requireSupabaseClient, setRememberSession, supabase } from '@/lib/supabase';
import type { SupportedLocale } from '@/types/api';

export interface SignUpParams {
  email: string;
  password: string;
  fullName: string;
  username: string;
  preferredLanguage: SupportedLocale;
  privacyPreset?: string;
}

export interface SignUpResult {
  user: User | null;
  session: Session | null;
  needsEmailVerification: boolean;
}

/**
 * Compatibility shape preserving `.uid`, `.email`, `.emailVerified`, and `.displayName`
 * for existing workspace components alongside the full Supabase User.
 */
export interface AuthCompatUser {
  uid: string;
  id: string;
  email: string | null;
  emailVerified: boolean;
  displayName: string | null;
  user: User;
}

export function toCompatUser(user: User | null): AuthCompatUser | null {
  if (!user) return null;
  const fullName =
    typeof user.user_metadata?.full_name === 'string' && user.user_metadata.full_name.trim()
      ? user.user_metadata.full_name.trim()
      : null;
  return {
    uid: user.id,
    id: user.id,
    email: user.email ?? null,
    emailVerified: Boolean(user.email_confirmed_at),
    displayName: fullName,
    user,
  };
}

function getRedirectOrigin(): string {
  if (typeof window === 'undefined') return '';
  return window.location.origin;
}

function normalizeAuthError(error: { message?: string; status?: number; code?: string }, fallback: string): Error {
  const raw = error.message?.trim() || fallback;
  const err = new Error(raw) as Error & { code?: string; status?: number };
  if (error.code) err.code = error.code;
  if (error.status) err.status = error.status;
  return err;
}

export const authService = {
  isConfigured(): boolean {
    return isSupabaseConfigured;
  },

  async signUp(params: SignUpParams): Promise<SignUpResult> {
    const client = requireSupabaseClient();
    const origin = getRedirectOrigin();
    const { data, error } = await client.auth.signUp({
      email: params.email.trim(),
      password: params.password,
      options: {
        emailRedirectTo: origin ? `${origin}/onboarding` : undefined,
        data: {
          full_name: params.fullName.trim(),
          username: params.username.trim(),
          preferred_language: params.preferredLanguage,
          privacy_preset: params.privacyPreset ?? 'friends_first',
        },
      },
    });

    if (error) {
      throw normalizeAuthError(error, 'Account creation failed.');
    }

    // Supabase returns an empty identities array when email already exists and email enumeration protection is active
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      const duplicateErr = new Error(
        'This email is already registered. Sign in or request a password reset.'
      ) as Error & { code?: string };
      duplicateErr.code = 'EMAIL_ALREADY_REGISTERED';
      throw duplicateErr;
    }

    return {
      user: data.user,
      session: data.session,
      needsEmailVerification: Boolean(data.user && !data.session),
    };
  },

  async signIn(email: string, password: string, remember = true): Promise<{ user: User; session: Session }> {
    const client = requireSupabaseClient();
    setRememberSession(remember);

    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      throw normalizeAuthError(error, 'Sign-in failed. Check your email and password, then try again.');
    }

    if (!data.user || !data.session) {
      throw new Error('Authentication did not return an active session.');
    }

    return { user: data.user, session: data.session };
  },

  async resendVerificationEmail(email: string): Promise<void> {
    const client = requireSupabaseClient();
    const origin = getRedirectOrigin();
    const { error } = await client.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: {
        emailRedirectTo: origin ? `${origin}/onboarding` : undefined,
      },
    });
    if (error) {
      throw normalizeAuthError(error, 'Unable to resend verification email.');
    }
  },

  async signOut(): Promise<void> {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw normalizeAuthError(error, 'Failed to sign out.');
    }
  },

  async sendPasswordReset(email: string): Promise<void> {
    const client = requireSupabaseClient();
    const origin = getRedirectOrigin();
    const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: origin ? `${origin}/reset-password` : undefined,
    });
    if (error) {
      throw normalizeAuthError(error, 'The reset email could not be requested.');
    }
  },

  async updatePassword(newPassword: string): Promise<User> {
    const client = requireSupabaseClient();
    const { data, error } = await client.auth.updateUser({
      password: newPassword,
    });
    if (error) {
      throw normalizeAuthError(error, 'Unable to update password.');
    }
    if (!data.user) {
      throw new Error('Password update did not return a user.');
    }
    return data.user;
  },

  async getSession(): Promise<Session | null> {
    if (!supabase) return null;
    const { data, error } = await supabase.auth.getSession();
    if (error) return null;
    return data.session;
  },

  async refreshSession(): Promise<Session | null> {
    if (!supabase) return null;
    const { data, error } = await supabase.auth.refreshSession();
    if (error) return null;
    return data.session;
  },

  async getAccessToken(forceRefresh = false): Promise<string | null> {
    if (!supabase) return null;
    if (forceRefresh) {
      const refreshed = await this.refreshSession();
      return refreshed?.access_token ?? null;
    }
    const session = await this.getSession();
    if (!session) return null;
    const expiresAtMs = (session.expires_at ?? 0) * 1000;
    if (expiresAtMs && expiresAtMs - Date.now() < 30_000) {
      const refreshed = await this.refreshSession();
      return refreshed?.access_token ?? session.access_token;
    }
    return session.access_token;
  },

  onAuthStateChange(callback: (event: AuthChangeEvent, session: Session | null) => void): () => void {
    if (!supabase) return () => undefined;
    const { data } = supabase.auth.onAuthStateChange(callback);
    return () => data.subscription.unsubscribe();
  },
};
