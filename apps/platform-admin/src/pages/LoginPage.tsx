import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BotIcon, BuildingIcon, ChartIcon, ZielLogin } from '@residual/ui';
import { ApiError } from '@residual/api-client';
import { api } from '../api';

export default function LoginPage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (email: string, password: string) => {
    setError(null);
    setLoading(true);
    try {
      // The backend sets the session + CSRF cookies itself on a successful response; there's
      // no token for this app to store.
      await api.login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ZielLogin
      tag="Assistant platform control"
      headline="Run every AI assistant, for every tenant, from one place."
      pitch="Ziel Core gives your team a single, secure console for tenants, assistant types and the spend behind them."
      highlights={[
        { icon: BuildingIcon, text: 'Every tenant, credential and spend limit in one place' },
        { icon: BotIcon, text: 'Shape assistant behaviour once, ship it to every tenant' },
        { icon: ChartIcon, text: 'Live conversation and spend metrics across the platform' },
      ]}
      subtitle="Sign in with your platform owner credentials."
      submitLabel="Sign in to platform"
      notice="This login is separate from tenant workspaces. Tenant admins sign in through their own portal."
      onSubmit={handleSubmit}
      error={error}
      loading={loading}
    />
  );
}
