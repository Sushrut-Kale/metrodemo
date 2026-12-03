import { createClient, type SupabaseClient, type SupportedStorage } from '@supabase/supabase-js';

const rawSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const rawSupabaseKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim();

const isPlaceholderValue = (value: string) =>
  !value || /^(your[_-]|placeholder|example|changeme)/i.test(value);

const isValidHttpUrl = (value: string) => {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
};

export const isSupabaseConfigured = Boolean(
  !isPlaceholderValue(rawSupabaseUrl) &&
    !isPlaceholderValue(rawSupabaseKey) &&
    isValidHttpUrl(rawSupabaseUrl)
);

const REMEMBER_PREF_KEY = 'nirbhaya_supabase_remember';

/**
 * Sets whether the Supabase auth session should persist across browser restarts
 * (localStorage) or remain scoped to the current browser tab/session (sessionStorage).
 */
export function setRememberSession(remember: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(REMEMBER_PREF_KEY, remember ? 'true' : 'false');
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function shouldRememberSession(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(REMEMBER_PREF_KEY) !== 'false';
  } catch {
    return true;
  }
}

const dualStorageAdapter: SupportedStorage = {
  getItem(key: string): string | null {
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage.getItem(key) ?? window.sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key: string, value: string): void {
    if (typeof window === 'undefined') return;
    try {
      if (shouldRememberSession()) {
        window.localStorage.setItem(key, value);
        window.sessionStorage.removeItem(key);
      } else {
        window.sessionStorage.setItem(key, value);
        window.localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage errors
    }
  },
  removeItem(key: string): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(key);
      window.sessionStorage.removeItem(key);
    } catch {
      // Ignore storage errors
    }
  },
};

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawSupabaseUrl, rawSupabaseKey, {
      auth: {
        storage: dualStorageAdapter,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function requireSupabaseClient(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Supabase Authentication is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in frontend/web/.env.local.'
    );
  }
  return supabase;
}
