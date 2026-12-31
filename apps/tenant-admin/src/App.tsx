import React, { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  BookIcon,
  BotIcon,
  HandshakeIcon,
  Loading,
  MessagesIcon,
  PuzzleIcon,
  WalletIcon,
  ZielShell,
} from '@residual/ui';
import type { ZielNavSection } from '@residual/ui';
import { api } from './api';
import LoginPage from './pages/LoginPage';
import ConversationsPage from './pages/ConversationsPage';
import ConversationDetailPage from './pages/ConversationDetailPage';
import HandoffsPage from './pages/HandoffsPage';
import KnowledgePage from './pages/KnowledgePage';
import SpendPage from './pages/SpendPage';
import WidgetPage from './pages/WidgetPage';
import TestBotPage from './pages/TestBotPage';

const NAV_SECTIONS: ZielNavSection[] = [
  {
    label: 'Inbox',
    items: [
      { to: '/conversations', label: 'Conversations', icon: MessagesIcon },
      { to: '/handoffs', label: 'Hand-offs', icon: HandshakeIcon },
    ],
  },
  {
    label: 'Assistant',
    items: [
      { to: '/test', label: 'Test your bot', icon: BotIcon },
      { to: '/knowledge', label: 'Knowledge base', icon: BookIcon },
      { to: '/widget', label: 'Website widget', icon: PuzzleIcon },
    ],
  },
  {
    label: 'Billing',
    items: [{ to: '/spend', label: 'Spend', icon: WalletIcon }],
  },
];

// Auth is an httpOnly cookie now (see @residual/api-client) — ask the backend via
// GET /auth/me (the browser attaches the session cookie automatically) instead of checking
// localStorage synchronously.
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

function withShell(el: React.ReactNode) {
  return (
    <RequireAuth>
      <Shell>{el}</Shell>
    </RequireAuth>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  return (
    <ZielShell
      badge="Workspace"
      home="/conversations"
      sections={NAV_SECTIONS}
      user={{ title: 'Workspace admin', subtitle: 'Your business only' }}
      status="Assistant live"
      onLogout={() => {
        api.logout().catch(() => undefined).finally(() => navigate('/login'));
      }}
    >
      {children}
    </ZielShell>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/conversations" element={withShell(<ConversationsPage />)} />
      <Route path="/conversations/:id" element={withShell(<ConversationDetailPage />)} />
      <Route path="/handoffs" element={withShell(<HandoffsPage />)} />
      <Route path="/test" element={withShell(<TestBotPage />)} />
      <Route path="/knowledge" element={withShell(<KnowledgePage />)} />
      <Route path="/spend" element={withShell(<SpendPage />)} />
      <Route path="/widget" element={withShell(<WidgetPage />)} />
      <Route path="*" element={<Navigate to="/conversations" replace />} />
    </Routes>
  );
}
