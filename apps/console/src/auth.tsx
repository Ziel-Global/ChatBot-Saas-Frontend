import React, { createContext, useContext, useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loading } from '@residual/ui';
import type { AdminRole, AuthenticatedUser } from '@residual/api-client';
import { api } from './api';

// Where each role lands after login, and what it is allowed to reach. One app serves both
// roles now, so the role on the session — never a client-side guess — decides which half of
// the console renders. The backend is the real boundary (every /tenant/* handler reads
// tenantId from the verified JWT); this only keeps a signed-in user out of screens that
// would 403 at them anyway.
export const ROLE_HOME: Record<AdminRole, string> = {
  platform_admin: '/platform-admin/dashboard',
  tenant_admin: '/admin/conversations',
};

interface AuthState {
  user: AuthenticatedUser | null;
  status: 'checking' | 'authed' | 'anon';
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

// Fetched once at the top of the tree rather than per guarded route: the two apps this
// replaces each called GET /auth/me on every route change, which meant a redundant
// round-trip (and a Loading flash) on every navigation.
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthenticatedUser | null>(null);
  const [status, setStatus] = useState<AuthState['status']>('checking');

  const refresh = async () => {
    try {
      const me = await api.me();
      setUser(me);
      setStatus('authed');
    } catch {
      setUser(null);
      setStatus('anon');
    }
  };

  const signOut = async () => {
    try {
      await api.logout();
    } catch {
      // A failed logout call still means this browser should forget the session.
    }
    setUser(null);
    setStatus('anon');
  };

  useEffect(() => {
    void refresh();
  }, []);

  return (
    <AuthContext.Provider value={{ user, status, refresh, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

// Mirrors the school project's <AuthGuard role="..."> wrapping each portal's layout:
// anonymous goes to the login page, and a signed-in user on the wrong portal is sent to
// their own home rather than shown an empty screen or a wall of 403s.
export function AuthGuard({
  role,
  children,
}: {
  role: AdminRole;
  children: React.ReactNode;
}) {
  const { user, status } = useAuth();
  const location = useLocation();

  if (status === 'checking') return <Loading />;
  if (status === 'anon' || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  if (user.role !== role) {
    return <Navigate to={ROLE_HOME[user.role]} replace />;
  }
  return <>{children}</>;
}
