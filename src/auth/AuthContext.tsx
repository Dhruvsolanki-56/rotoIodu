/**
 * Auth context — login/logout, persisted session, permission checks.
 * Backed by Bearer token in SecureStore. Super admins implicitly have all perms.
 */
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authService } from '../api/services';
import { onSessionExpired } from '../api/client';
import {
  getToken,
  setToken,
  setStoredUser,
  getStoredUser,
  clearAuth,
} from '../api/storage';
import type { BackendUser } from '../types';

interface AuthState {
  user: BackendUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithSession: (token: string, user: BackendUser, expiry?: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  hasPermission: (key: string) => boolean;
}

const AuthCtx = createContext<AuthState | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<BackendUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Restore session on launch
  useEffect(() => {
    (async () => {
      const token = await getToken();
      if (!token) {
        setLoading(false);
        return;
      }
      // Show cached user immediately, then verify with the server.
      const cached = await getStoredUser();
      if (cached) setUser(cached);
      try {
        const fresh = await authService.me();
        setUser(fresh);
        await setStoredUser(fresh);
      } catch {
        // 401 handled by listener; otherwise keep cached user (offline tolerance)
        if (!cached) await clearAuth();
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Force logout when any request returns 401
  useEffect(() => {
    return onSessionExpired(() => {
      setUser(null);
    });
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await authService.login(email, password);
    await setToken(res.access_token, res.token_expiry);
    const fresh = await authService.me().catch(() => res.user);
    await setStoredUser(fresh);
    setUser(fresh);
  }, []);

  const loginWithSession = useCallback(
    async (token: string, u: BackendUser, expiry?: string) => {
      await setToken(token, expiry);
      await setStoredUser(u);
      setUser(u);
    },
    [],
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      /* ignore network errors on logout */
    }
    await clearAuth();
    setUser(null);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const fresh = await authService.me();
      setUser(fresh);
      await setStoredUser(fresh);
    } catch {
      /* keep current */
    }
  }, []);

  const hasPermission = useCallback(
    (key: string) => {
      if (!user) return false;
      if (user.role === 'super_admin') return true;
      return Boolean(user.permissions?.[key]);
    },
    [user],
  );

  return (
    <AuthCtx.Provider
      value={{
        user,
        loading,
        isAuthenticated: !!user,
        login,
        loginWithSession,
        logout,
        refresh,
        hasPermission,
      }}
    >
      {children}
    </AuthCtx.Provider>
  );
};

export function useAuth(): AuthState {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
