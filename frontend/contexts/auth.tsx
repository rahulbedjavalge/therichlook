'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';

interface User {
  id: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
  phone?: string;
}

interface SignupDetails {
  email: string;
  password: string;
  name: string;
  phone: string;
  next: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  /** Resolves to true when the person must first confirm their email address. */
  signup: (details: SignupDetails) => Promise<boolean>;
  logout: () => Promise<void>;
  updateProfile: (name: string, phone: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

async function loadUser(id: string): Promise<User> {
  const { data, error } = await supabase()
    .from('profiles')
    .select('id, email, full_name, role, phone')
    .eq('id', id)
    .single();
  if (error) throw error;
  return { id: data.id, email: data.email, name: data.full_name, role: data.role, phone: data.phone };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // undefined until we know whether someone is logged in
  const [userId, setUserId] = useState<string | null | undefined>(undefined);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    try {
      const { data } = supabase().auth.onAuthStateChange((_event, session) => {
        setUserId(session?.user.id ?? null);
      });
      return () => data.subscription.unsubscribe();
    } catch (error) {
      console.error(error);
      setUserId(null);
    }
  }, []);

  useEffect(() => {
    if (!userId) {
      setUser(null);
      return;
    }
    let current = true;
    loadUser(userId)
      .then((loaded) => current && setUser(loaded))
      .catch((error) => {
        console.error(error);
        if (current) setUserId(null);
      });
    return () => {
      current = false;
    };
  }, [userId]);

  const loading = userId === undefined || (userId !== null && user?.id !== userId);

  const login = useCallback(async (email: string, password: string) => {
    const { data, error } = await supabase().auth.signInWithPassword({ email, password });
    if (error) throw error;
    setUserId(data.user.id);
  }, []);

  const signup = useCallback(async ({ email, password, name, phone, next }: SignupDetails) => {
    const { data, error } = await supabase().auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name, phone },
        emailRedirectTo: `${window.location.origin}${next}`,
      },
    });
    if (error) throw error;
    return !data.session;
  }, []);

  const logout = useCallback(async () => {
    await supabase().auth.signOut({ scope: 'local' });
    setUserId(null);
  }, []);

  const updateProfile = useCallback(
    async (name: string, phone: string) => {
      if (!userId) return;
      const { error } = await supabase()
        .from('profiles')
        .update({ full_name: name, phone })
        .eq('id', userId);
      if (error) throw error;
      setUser((previous) => previous && { ...previous, name, phone });
    },
    [userId]
  );

  const value = useMemo(
    () => ({ user: loading ? null : user, loading, login, signup, logout, updateProfile }),
    [user, loading, login, signup, logout, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
