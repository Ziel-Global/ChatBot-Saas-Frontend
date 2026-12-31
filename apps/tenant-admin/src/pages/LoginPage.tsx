import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookIcon, HandshakeIcon, MessagesIcon, ZielLogin } from '@residual/ui';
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
      navigate('/conversations');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ZielLogin
      tag="Your AI assistant workspace"
      headline="Every customer conversation, handled and in view."
      pitch="See what visitors ask your assistant, pick up warm hand-offs, and keep its knowledge sharp — all in one place."
      highlights={[
        { icon: MessagesIcon, text: 'Read every conversation your assistant has' },
        { icon: HandshakeIcon, text: 'Follow up on hand-offs while leads are warm' },
        { icon: BookIcon, text: 'Teach your assistant with your own knowledge base' },
      ]}
      subtitle="Sign in to your business workspace."
      submitLabel="Sign in"
      notice="Your workspace only shows your own business's conversations and data."
      onSubmit={handleSubmit}
      error={error}
      loading={loading}
    />
  );
}
