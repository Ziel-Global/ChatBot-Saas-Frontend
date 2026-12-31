import React, { useState } from 'react';
import { LockIcon, ShieldIcon, SparklesIcon } from './icons';
import type { IconComponent } from './icons';

/** Split-screen branded sign-in used by both admin apps. Requires `<html class="pa">`. */
export function ZielLogin({
  tag,
  headline,
  pitch,
  highlights,
  subtitle,
  submitLabel,
  notice,
  onSubmit,
  error,
  loading,
}: {
  tag: string;
  headline: string;
  pitch: string;
  highlights: { icon: IconComponent; text: string }[];
  subtitle: string;
  submitLabel: string;
  notice: string;
  onSubmit: (email: string, password: string) => void;
  error?: string | null;
  loading?: boolean;
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  return (
    <main className="pa-login">
      <section className="pa-login-brand">
        <img src="/brand/ziel-core-wordmark-white.png" alt="Ziel Core" />
        <div>
          <span className="pa-login-tag">
            <SparklesIcon size={14} />
            {tag}
          </span>
          <h1>{headline}</h1>
          <p>{pitch}</p>
          <ul className="pa-login-list">
            {highlights.map(({ icon: Icon, text }) => (
              <li key={text}>
                <span className="pa-icon-tile">
                  <Icon />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <div className="pa-login-foot">© Ziel Core</div>
      </section>

      <section className="pa-login-main">
        <div style={{ width: '100%', maxWidth: 420 }}>
          <div className="pa-login-mobile-logo">
            <img src="/brand/ziel-core-wordmark.png" alt="Ziel Core" />
          </div>
          <div className="pa-login-card">
            <p className="pa-eyebrow">Secure sign-in</p>
            <h2>Welcome back</h2>
            <p className="pa-desc">{subtitle}</p>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSubmit(email, password);
              }}
              style={{ marginTop: 20 }}
            >
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button type="submit" disabled={loading}>
                <LockIcon />
                {loading ? 'Signing in…' : submitLabel}
              </button>
              {error && (
                <p className="error-text" style={{ marginTop: 16, marginBottom: 0 }}>
                  {error}
                </p>
              )}
            </form>

            <div className="pa-notice" style={{ marginTop: 24, marginBottom: 0 }}>
              <ShieldIcon />
              {notice}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
