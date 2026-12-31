import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Loading } from '@residual/ui';
import { AuthGuard, AuthProvider, ROLE_HOME, useAuth } from './auth';
import { PortalShell } from './components/PortalShell';
import LoginPage from './pages/LoginPage';

import DashboardPage from './pages/platform/DashboardPage';
import TenantsPage from './pages/platform/TenantsPage';
import TenantDetailPage from './pages/platform/TenantDetailPage';
import TypesPage from './pages/platform/TypesPage';
import TypeDetailPage from './pages/platform/TypeDetailPage';
import MetricsPage from './pages/platform/MetricsPage';

import ConversationsPage from './pages/tenant/ConversationsPage';
import ConversationDetailPage from './pages/tenant/ConversationDetailPage';
import HandoffsPage from './pages/tenant/HandoffsPage';
import KnowledgePage from './pages/tenant/KnowledgePage';
import SpendPage from './pages/tenant/SpendPage';
import WidgetPage from './pages/tenant/WidgetPage';
import TestBotPage from './pages/tenant/TestBotPage';

// One route segment per role, each wrapped in its own guard and shell — the same shape as
// the school project's app/platform-admin/* and app/admin/* layouts.
function Platform({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard role="platform_admin">
      <PortalShell role="platform_admin">{children}</PortalShell>
    </AuthGuard>
  );
}

function Tenant({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard role="tenant_admin">
      <PortalShell role="tenant_admin">{children}</PortalShell>
    </AuthGuard>
  );
}

// "/" and any unknown path resolve against whoever is signed in, rather than hardcoding one
// role's home as the fallback — a tenant admin hitting "/" should land in their workspace,
// not be bounced through the platform dashboard.
function HomeRedirect() {
  const { user, status } = useAuth();
  if (status === 'checking') return <Loading />;
  if (status === 'anon' || !user) return <Navigate to="/login" replace />;
  return <Navigate to={ROLE_HOME[user.role]} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route path="/platform-admin/dashboard" element={<Platform><DashboardPage /></Platform>} />
        <Route path="/platform-admin/tenants" element={<Platform><TenantsPage /></Platform>} />
        <Route path="/platform-admin/tenants/:id" element={<Platform><TenantDetailPage /></Platform>} />
        <Route path="/platform-admin/types" element={<Platform><TypesPage /></Platform>} />
        <Route path="/platform-admin/types/:id" element={<Platform><TypeDetailPage /></Platform>} />
        <Route path="/platform-admin/metrics" element={<Platform><MetricsPage /></Platform>} />

        <Route path="/admin/conversations" element={<Tenant><ConversationsPage /></Tenant>} />
        <Route path="/admin/conversations/:id" element={<Tenant><ConversationDetailPage /></Tenant>} />
        <Route path="/admin/handoffs" element={<Tenant><HandoffsPage /></Tenant>} />
        <Route path="/admin/test" element={<Tenant><TestBotPage /></Tenant>} />
        <Route path="/admin/knowledge" element={<Tenant><KnowledgePage /></Tenant>} />
        <Route path="/admin/spend" element={<Tenant><SpendPage /></Tenant>} />
        <Route path="/admin/widget" element={<Tenant><WidgetPage /></Tenant>} />

        <Route path="*" element={<HomeRedirect />} />
      </Routes>
    </AuthProvider>
  );
}
