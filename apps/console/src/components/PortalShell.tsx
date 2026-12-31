import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookIcon,
  BotIcon,
  BuildingIcon,
  ChartIcon,
  HandshakeIcon,
  LayoutIcon,
  MessagesIcon,
  PuzzleIcon,
  WalletIcon,
  ZielShell,
} from '@residual/ui';
import type { ZielNavSection } from '@residual/ui';
import type { AdminRole } from '@residual/api-client';
import { useAuth } from '../auth';

// One shell, parameterised by role — the same pattern as the school project's
// <PortalShell role="...">. The nav, badge and home route are the only things that differ
// between the platform and tenant halves of the console; everything else (chrome, logout,
// active-item matching) is shared, so a change to the shell lands in both at once.
interface PortalConfig {
  badge: string;
  home: string;
  status: string;
  user: { title: string; subtitle: string };
  sections: ZielNavSection[];
}

const PORTALS: Record<AdminRole, PortalConfig> = {
  platform_admin: {
    badge: 'Platform admin',
    home: '/platform-admin/dashboard',
    status: 'Cross-tenant boundary',
    user: { title: 'Platform owner', subtitle: 'Full cross-tenant access' },
    sections: [
      {
        label: 'Overview',
        items: [{ to: '/platform-admin/dashboard', label: 'Dashboard', icon: LayoutIcon }],
      },
      {
        label: 'Operations',
        items: [
          { to: '/platform-admin/tenants', label: 'Tenants', icon: BuildingIcon },
          { to: '/platform-admin/types', label: 'Assistant types', icon: BotIcon },
        ],
      },
      {
        label: 'Insights',
        items: [{ to: '/platform-admin/metrics', label: 'Metrics', icon: ChartIcon }],
      },
    ],
  },
  tenant_admin: {
    badge: 'Workspace',
    home: '/admin/conversations',
    status: 'Assistant live',
    user: { title: 'Workspace admin', subtitle: 'Your business only' },
    sections: [
      {
        label: 'Inbox',
        items: [
          { to: '/admin/conversations', label: 'Conversations', icon: MessagesIcon },
          { to: '/admin/handoffs', label: 'Hand-offs', icon: HandshakeIcon },
        ],
      },
      {
        label: 'Assistant',
        items: [
          { to: '/admin/test', label: 'Test your bot', icon: BotIcon },
          { to: '/admin/knowledge', label: 'Knowledge base', icon: BookIcon },
          { to: '/admin/widget', label: 'Website widget', icon: PuzzleIcon },
        ],
      },
      {
        label: 'Billing',
        items: [{ to: '/admin/spend', label: 'Spend', icon: WalletIcon }],
      },
    ],
  },
};

export function PortalShell({
  role,
  children,
}: {
  role: AdminRole;
  children: React.ReactNode;
}) {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const portal = PORTALS[role];

  return (
    <ZielShell
      badge={portal.badge}
      home={portal.home}
      sections={portal.sections}
      user={portal.user}
      status={portal.status}
      onLogout={() => {
        void signOut().finally(() => navigate('/login'));
      }}
    >
      {children}
    </ZielShell>
  );
}
