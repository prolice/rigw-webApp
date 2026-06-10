import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { fetchMe, login as apiLogin, validateToken } from '@/api/auth';
import { clearToken, setToken } from '@/config';
import type { SessionUser } from '@/types';

interface AuthState {
  user: SessionUser | null;
  loading: boolean; // restauration de session au démarrage
  signIn: (username: string, password: string, baseOverride?: string) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Restauration : si un token persiste et reste valide, on recharge l'utilisateur.
  useEffect(() => {
    (async () => {
      try {
        if (await validateToken()) {
          setUser(await fetchMe());
        }
      } catch {
        await clearToken();
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const signIn = useCallback(
    async (username: string, password: string, baseOverride?: string) => {
      const token = await apiLogin(username, password, baseOverride);
      await setToken(token);
      setUser(await fetchMe());
    },
    []
  );

  const signOut = useCallback(async () => {
    await clearToken();
    setUser(null);
  }, []);

  const refresh = useCallback(async () => {
    setUser(await fetchMe());
  }, []);

  const value = useMemo<AuthState>(
    () => ({ user, loading, signIn, signOut, refresh }),
    [user, loading, signIn, signOut, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans <AuthProvider>');
  return ctx;
}
