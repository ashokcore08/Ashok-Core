import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { AdminUser } from '@/types/database';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  adminProfile: AdminUser | null;
  isAdmin: boolean;
  loading: boolean;
  signInAdmin: (email: string, password: string) => Promise<{ error: string | null }>;
  signOutAdmin: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  async function verifyAdminRecord(
    currentSession: Session | null
  ): Promise<{ profile: AdminUser | null; dbError: string | null }> {
    if (!currentSession?.user || !supabase) {
      setAdminProfile(null);
      return { profile: null, dbError: null };
    }

    const { data, error } = await supabase
      .from('admin_users')
      .select('*')
      .eq('id', currentSession.user.id)
      .eq('is_active', true)
      .maybeSingle();

    if (error) {
      setAdminProfile(null);
      return { profile: null, dbError: error.message };
    }

    if (!data) {
      setAdminProfile(null);
      return { profile: null, dbError: null };
    }

    const profile = data as AdminUser;
    setAdminProfile(profile);
    return { profile, dbError: null };
  }

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setUser(data.session?.user ?? null);
      await verifyAdminRecord(data.session);
      if (mounted) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      verifyAdminRecord(nextSession).finally(() => {
        if (mounted) setLoading(false);
      });
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function signInAdmin(email: string, password: string): Promise<{ error: string | null }> {
    if (!isSupabaseConfigured || !supabase) {
      return {
        error: 'Supabase environment variables are not configured. Please check .env setup.',
      };
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error || !data.session) {
      return { error: error?.message || 'Invalid administrator credentials.' };
    }

    const { profile, dbError } = await verifyAdminRecord(data.session);
    if (!profile) {
      await supabase.auth.signOut();
      return {
        error: dbError
          ? `Admin verification error: ${dbError}`
          : 'Access denied. Only the single authorized administrator account is permitted to sign in.',
      };
    }

    return { error: null };
  }

  async function signOutAdmin() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setUser(null);
    setAdminProfile(null);
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        adminProfile,
        isAdmin: Boolean(session && user && adminProfile?.is_active),
        loading,
        signInAdmin,
        signOutAdmin,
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
