import React from 'react';
import type { IconComponent } from './icons';

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <section className="pa-header">
      <div>
        <p className="pa-eyebrow">{eyebrow}</p>
        <h1 className="pa-title">{title}</h1>
        {description && <p className="pa-desc">{description}</p>}
      </div>
      {actions && <div className="pa-actions">{actions}</div>}
    </section>
  );
}

export function Metric({
  icon: Icon,
  label,
  value,
  hint,
  featured = false,
}: {
  icon: IconComponent;
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  featured?: boolean;
}) {
  return (
    <article className={`pa-metric${featured ? ' featured pa-grid-texture' : ''}`}>
      <div className="pa-metric-top">
        <span className="pa-metric-label">{label}</span>
        <span className="pa-icon-tile">
          <Icon />
        </span>
      </div>
      <div className="pa-metric-value">{value}</div>
      {hint && <div className="pa-metric-hint">{hint}</div>}
    </article>
  );
}

export function CardHead({
  icon: Icon,
  title,
  description,
  actions,
  brand = false,
}: {
  icon?: IconComponent;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  brand?: boolean;
}) {
  return (
    <header className={`pa-card-head${brand ? ' brand' : ''}`}>
      <div className="pa-card-head-left">
        {Icon && (
          <span className="pa-icon-tile">
            <Icon />
          </span>
        )}
        <div>
          <h2>{title}</h2>
          {description && <p>{description}</p>}
        </div>
      </div>
      {actions}
    </header>
  );
}

export function Initials({ name }: { name: string }) {
  const initials = name
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
  return <span className="pa-initials">{initials || '?'}</span>;
}

export function Loading() {
  return (
    <div className="card" style={{ textAlign: 'center', color: 'var(--text-dim)', padding: 56 }}>
      Loading…
    </div>
  );
}

export function timeAgo(iso: string) {
  const seconds = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

export const usd = (n: number) =>
  n.toLocaleString(undefined, { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });
