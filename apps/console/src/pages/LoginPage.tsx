import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BotIcon, HandshakeIcon, MessagesIcon, ZielLogin } from '@residual/ui';
import { ApiError } from '@residual/api-client';
import { api } from '../api';
import { ROLE_HOME, useAuth } from '../auth';

// One door for both roles. The session's role — read back from GET /auth/me, not guessed
// from the email or chosen in the form — decides which half of the console you land in.
export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, status, refresh } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Someone who still has a valid session cookie should never sit on the login screen —
  // this also covers the redirect back here after a guard bounced an expired check.
  useEffect(() => {
    if (status === 'authed' && user) {
      const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
      const home = ROLE_HOME[user.role];
      // Only honour the remembered destination if it belongs to this role's own portal;
      // otherwise a tenant admin bounced off a /platform-admin URL would be sent straight
      // back to it in a loop.
      const target = from && from.startsWith(home.split('/').slice(0, 2).join('/')) ? from : home;
      navigate(target, { replace: true });
    }
  }, [status, user, location.state, navigate]);

  const handleSubmit = async (email: string, password: string) => {
    setError(null);
    setLoading(true);
    try {
      // The backend sets the session + CSRF cookies itself on a successful response; there's
      // no token for this app to store. refresh() then reads the role back, and the effect
      // above routes to the right portal.
      await api.login(email, password);
      await refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ZielLogin
      tag="Assistant console"
      headline="Every assistant, every conversation, one console."
      pitch="Sign in to your workspace to handle conversations and hand-offs, or as a platform owner to run tenants and assistant types."
      highlights={[
        { icon: MessagesIcon, text: 'Read every conversation your assistant has' },
        { icon: HandshakeIcon, text: 'Follow up on hand-offs while leads are warm' },
        { icon: BotIcon, text: 'Shape assistant behaviour and keep its knowledge sharp' },
      ]}
      subtitle="Sign in to continue."
      submitLabel="Sign in"
      notice="You'll land in your own workspace. Platform owners get the cross-tenant console."
      onSubmit={handleSubmit}
      error={error}
      loading={loading}
    />
  );
}
