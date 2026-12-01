import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { env } from '../config/env';
import { isSupabaseConfigured, supabase } from '../services/supabase';
import { DEMO_USER_ID } from '../data/mock/seed';

/** Minimal authenticated-user shape shared by mock and Supabase modes. */
export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

export interface SignUpResult {
  /** True when Supabase requires the user to confirm their email before signing in. */
  needsConfirmation: boolean;
}

interface AuthContextValue {
  session: Session | null;
  user: AuthUser | null;
  /** True until the initial session has been resolved. */
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name?: string) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const MOCK_USER: AuthUser = { id: DEMO_USER_ID, email: 'martin@example.com', name: 'Martín S.' };
const isMock = env.dataSource === 'mock';

function toAuthUser(session: Session | null): AuthUser | null {
  const u = session?.user;
  if (!u) return null;
  const email = u.email ?? '';
  const metaName = typeof u.user_metadata?.name === 'string' ? u.user_metadata.name.trim() : '';
  return { id: u.id, email, name: metaName || email.split('@')[0] || 'Usuario' };
}

function requireConfigured() {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase no está configurado (SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY).');
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(!isMock);

  useEffect(() => {
    if (isMock) return;
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (isMock) return;
    requireConfigured();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }, []);

  const signUp = useCallback(async (email: string, password: string, name?: string): Promise<SignUpResult> => {
    if (isMock) return { needsConfirmation: false };
    requireConfigured();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: name ? { data: { name } } : undefined,
    });
    if (error) throw error;
    return { needsConfirmation: !data.session };
  }, []);

  const signOut = useCallback(async () => {
    if (isMock) return;
    if (isSupabaseConfigured) await supabase.auth.signOut();
    setSession(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: isMock ? MOCK_USER : toAuthUser(session),
      loading,
      signIn,
      signUp,
      signOut,
    }),
    [session, loading, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within <AuthProvider>');
  return ctx;
}
