import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { useQuery } from '@tanstack/react-query';
import { supabase, rpc } from './supabase';
import type { Context, Role } from './types';

interface AuthState {
  session: Session | null;
  loading: boolean;
  context: Context | undefined;
  role: Role | null;
  isAdmin: boolean;
  agencyId: string | null;
  contextLoading: boolean;
  recovering: boolean;
  endRecovery: () => void;
}
const AuthCtx = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  // True after the user opens a password-reset email link: show "set a new password" before the app.
  const [recovering, setRecovering] = useState(() => window.location.hash.includes('type=recovery'));
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false); });
    const { data } = supabase.auth.onAuthStateChange((e, s) => { setSession(s); if (e === 'PASSWORD_RECOVERY') setRecovering(true); });
    return () => data.subscription.unsubscribe();
  }, []);
  const ctx = useQuery({
    queryKey: ['context', session?.user.id],
    queryFn: () => rpc<Context>('my_context'),
    enabled: !!session,
  });
  const m = ctx.data?.memberships[0];
  return (
    <AuthCtx.Provider value={{
      session, loading, context: ctx.data, role: m?.role ?? null, isAdmin: m?.role === 'agency_admin',
      agencyId: m?.agency_id ?? null, contextLoading: ctx.isLoading,
      recovering, endRecovery: () => setRecovering(false),
    }}>
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth() {
  const v = useContext(AuthCtx);
  if (!v) throw new Error('useAuth outside AuthProvider');
  return v;
}
