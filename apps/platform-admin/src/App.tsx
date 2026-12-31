import React, { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { BotIcon, BuildingIcon, ChartIcon, LayoutIcon, Loading, ZielShell } from '@residual/ui';
import type { ZielNavSection } from '@residual/ui';
import { api } from './api';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import TenantsPage from './pages/TenantsPage';
import TenantDetailPage from './pages/TenantDetailPage';
import TypesPage from './pages/TypesPage';
import TypeDetailPage from './pages/TypeDetailPage';
import MetricsPage from './pages/MetricsPage';

const NAV_SECTIONS: ZielNavSection[] = [
  {
    label: 'Overview',
    items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutIcon }],
  },
  {
    label: 'Operations',
    items: [
      { to: '/tenants', label: 'Tenants', icon: BuildingIcon },
      { to: '/types', label: 'Assistant types', icon: BotIcon },
    ],
  },
  {
    label: 'Insights',
    items: [{ to: '/metrics', label: 'Metrics', icon: ChartIcon }],
  },
];

// Auth is an httpOnly cookie now (see @residual/api-client) — there's nothing left for this
// app to read synchronously to know whether it's logged in, so this asks the backend via
// GET /auth/me (which the browser attaches the session cookie to automatically) instead of
// checking localStorage.
function RequireAuth({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const [status, setStatus] = useState<'checking' | 'authed' | 'anon'>('checking');

  useEffect(() => {
    let cancelled = false;
    api
      .me()
      .then(() => {
        if (!cancelled) setStatus('authed');
      })
      .catch(() => {
        if (!cancelled) setStatus('anon');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (status === 'checking') return <Loading />;
  if (status === 'anon') {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  return <>{children}</>;
}

function Protected({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  return (
    <RequireAuth>
      <ZielShell
        badge="Platform admin"
        home="/dashboard"
        sections={NAV_SECTIONS}
        user={{ title: 'Platform owner', subtitle: 'Full cross-tenant access' }}
        status="Cross-tenant boundary"
        onLogout={() => {
          api.logout().catch(() => undefined).finally(() => navigate('/login'));
        }}
      >
        {children}
      </ZielShell>
    </RequireAuth>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/dashboard" element={<Protected><DashboardPage /></Protected>} />
      <Route path="/tenants" element={<Protected><TenantsPage /></Protected>} />
      <Route path="/tenants/:id" element={<Protected><TenantDetailPage /></Protected>} />
      <Route path="/types" element={<Protected><TypesPage /></Protected>} />
      <Route path="/types/:id" element={<Protected><TypeDetailPage /></Protected>} />
      <Route path="/metrics" element={<Protected><MetricsPage /></Protected>} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
