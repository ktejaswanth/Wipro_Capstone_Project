import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { api, sessionStore } from '../lib/api';
import type { Account, Role, Session } from '../lib/types';

interface AuthValue {
  user: Account | null;
  login: (email: string, password: string) => Promise<void>;
  /** Resolves to the message to show: the account cannot be used until approved. */
  register: (fullName: string, email: string, password: string) => Promise<string>;
  logout: () => Promise<void>;
  hasRole: (...roles: Role[]) => boolean;
}

/** Set on sign-in so the app shell plays the welcome animation once. */
export const WELCOME_KEY = 'stockpilot.welcome';

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(() => sessionStore.get());
  const queryClient = useQueryClient();

  useEffect(() => {
    const unsubscribe = sessionStore.subscribe(setSession);
    // Keeps several open tabs signed in and out together.
    const onStorage = () => setSession(sessionStore.get());
    window.addEventListener('storage', onStorage);
    return () => {
      unsubscribe();
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const userId = session?.user.id;
  // Cached data belongs to one person and must not survive a change of user.
  useEffect(() => {
    if (userId === undefined) queryClient.clear();
  }, [userId, queryClient]);

  const value = useMemo<AuthValue>(
    () => ({
      user: session?.user ?? null,
      async login(email, password) {
        const next = await api<Session>('/api/auth/login', { method: 'POST', body: { email, password } });
        sessionStorage.setItem(WELCOME_KEY, 'yes');
        sessionStore.set(next);
      },
      async register(fullName, email, password) {
        const result = await api<{ message: string }>('/api/auth/register',
          { method: 'POST', body: { fullName, email, password } });
        return result.message;
      },
      async logout() {
        const current = sessionStore.get();
        if (current) {
          await api('/api/auth/logout', { method: 'POST', body: { refreshToken: current.refreshToken } })
            .catch(() => undefined);
        }
        sessionStore.set(null);
      },
      hasRole: (...roles) => !!session && roles.includes(session.user.role),
    }),
    [session],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
