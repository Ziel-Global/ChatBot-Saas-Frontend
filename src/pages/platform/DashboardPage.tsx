import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertIcon,
  ArrowUpRightIcon,
  Badge,
  BotIcon,
  BuildingIcon,
  CardHead,
  ChartIcon,
  CheckIcon,
  ClockIcon,
  Initials,
  KeyIcon,
  Loading,
  MessagesIcon,
  Metric,
  PageHeader,
  PauseIcon,
  PlusIcon,
  ShieldIcon,
  WalletIcon,
  timeAgo,
  usd,
} from '@residual/ui';
import { ApiError } from '@residual/api-client';
import type { AssistantType, TenantWithRollup } from '@residual/api-client';
import { api } from '../../api';

type Health = { level: 'ok' | 'warn' | 'bad'; title: string; sub: string; to?: string };

const limitOf = (t: TenantWithRollup) =>
  t.monthlySpendLimitUsd != null ? Number(t.monthlySpendLimitUsd) : null;

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [tenants, setTenants] = useState<TenantWithRollup[] | null>(null);
  const [types, setTypes] = useState<AssistantType[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.listTenants(), api.listTypes()])
      .then(([t, ty]) => {
        setTenants(t);
        setTypes(ty);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load'));
  }, []);

  if (error) return <p className="error-text">{error}</p>;
  if (!tenants) return <Loading />;

  const active = tenants.filter((t) => t.status === 'active');
  const suspended = tenants.filter((t) => t.status !== 'active');
  const spend = tenants.reduce((s, t) => s + t.spendThisMonthUsd, 0);
  const conversations = tenants.reduce((s, t) => s + t.conversationCount, 0);
  const avgSpend = active.length ? spend / active.length : 0;

  const bySpend = [...tenants].sort((a, b) => b.spendThisMonthUsd - a.spendThisMonthUsd).slice(0, 6);
  const maxSpend = Math.max(...bySpend.map((t) => t.spendThisMonthUsd), 0);
  const recent = [...tenants]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  const missingKey = tenants.filter((t) => !t.hasAnthropicApiKey);
  const missingCrm = tenants.filter((t) => !t.hasCrmCredentials);
  const nearLimit = tenants.filter((t) => {
    const l = limitOf(t);
    return l && t.spendThisMonthUsd / l >= 0.8;
  });
  const noSurfaces = active.filter((t) => !t.crmSupabaseAnonKey);

  const single = (list: TenantWithRollup[]) =>
    list.length === 1 ? `/platform-admin/tenants/${list[0].id}` : '/platform-admin/tenants';
  const names = (list: TenantWithRollup[]) =>
    list.slice(0, 3).map((t) => t.name).join(', ') + (list.length > 3 ? ` +${list.length - 3} more` : '');

  const health: Health[] = [
    missingKey.length
      ? { level: 'bad', title: `${missingKey.length} tenant${missingKey.length > 1 ? 's' : ''} missing an Anthropic key`, sub: `Their assistant can't reply — ${names(missingKey)}`, to: single(missingKey) }
      : { level: 'ok', title: 'Every tenant has a model key', sub: 'All assistants can reply' },
    nearLimit.length
      ? { level: 'warn', title: `${nearLimit.length} tenant${nearLimit.length > 1 ? 's' : ''} above 80% of their spend limit`, sub: names(nearLimit), to: single(nearLimit) }
      : { level: 'ok', title: 'No tenant near its spend limit', sub: 'Custom limits all under 80%' },
    missingCrm.length
      ? { level: 'warn', title: `${missingCrm.length} tenant${missingCrm.length > 1 ? 's' : ''} without CRM credentials`, sub: `Hand-offs can't reach a CRM — ${names(missingCrm)}`, to: single(missingCrm) }
      : { level: 'ok', title: 'CRM hand-off configured everywhere', sub: 'Every tenant can receive leads' },
    noSurfaces.length
      ? { level: 'warn', title: `${noSurfaces.length} active tenant${noSurfaces.length > 1 ? 's' : ''} without app / CRM surfaces`, sub: 'No Supabase anon key set — website chat only', to: single(noSurfaces) }
      : { level: 'ok', title: 'App and CRM surfaces enabled', sub: 'Every active tenant has an anon key' },
    suspended.length
      ? { level: 'warn', title: `${suspended.length} suspended tenant${suspended.length > 1 ? 's' : ''}`, sub: names(suspended), to: single(suspended) }
      : { level: 'ok', title: 'No suspended tenants', sub: 'Every assistant is serving traffic' },
  ];
  const issues = health.filter((h) => h.level !== 'ok').length;

  const typeUsage = types
    .map((ty) => ({ type: ty, count: tenants.filter((t) => t.assistantTypeId === ty.id).length }))
    .sort((a, b) => b.count - a.count);

  return (
    <div>
      <PageHeader
        eyebrow="Overview"
        title={greeting()}
        description={`Here's how the platform is doing — ${new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}.`}
        actions={
          <>
            <button className="secondary" onClick={() => navigate('/platform-admin/metrics')}>
              <ChartIcon /> Metrics
            </button>
            <button onClick={() => navigate('/platform-admin/tenants', { state: { newTenant: true } })}>
              <PlusIcon /> New tenant
            </button>
          </>
        }
      />

      <section className="stat-grid">
        <Metric featured icon={WalletIcon} label="Spend this month" value={usd(spend)} hint={`≈ ${usd(avgSpend)} per active tenant`} />
        <Metric icon={MessagesIcon} label="Conversations" value={conversations.toLocaleString()} hint="All-time, every tenant" />
        <Metric icon={BuildingIcon} label="Active tenants" value={`${active.length} / ${tenants.length}`} hint={suspended.length ? `${suspended.length} suspended` : 'None suspended'} />
        <Metric icon={BotIcon} label="Assistant types" value={types.length} hint="Behaviour templates" />
      </section>

      <div className="pa-grid-2">
        <div className="card flush">
          <CardHead
            icon={ChartIcon}
            title="Spend by tenant"
            description="This month, highest first"
            actions={
              <Link to="/platform-admin/metrics" className="pa-check-go">
                Full breakdown →
              </Link>
            }
          />
          <div className="pa-card-body">
            {bySpend.length === 0 ? (
              <p className="pa-muted" style={{ margin: 0 }}>No tenants yet.</p>
            ) : (
              <div className="pa-hbars">
                {bySpend.map((t) => (
                  <Link key={t.id} to={`/platform-admin/tenants/${t.id}`} className="pa-hbar-row">
                    <span className="pa-hbar-name">
                      <Initials name={t.name} />
                      <span>{t.name}</span>
                    </span>
                    <div className="pa-bar">
                      <div style={{ width: `${maxSpend ? Math.max(2, (t.spendThisMonthUsd / maxSpend) * 100) : 0}%` }} />
                    </div>
                    <span className="pa-num" style={{ fontWeight: 600, minWidth: 64, textAlign: 'right' }}>
                      {usd(t.spendThisMonthUsd)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card flush">
          <CardHead
            icon={ShieldIcon}
            title="Platform health"
            description={issues ? `${issues} thing${issues > 1 ? 's' : ''} need attention` : 'Everything looks good'}
          />
          <div>
            {health.map((h) => {
              const body = (
                <>
                  <span className={`pa-check-mark ${h.level}`}>
                    {h.level === 'ok' ? <CheckIcon size={15} /> : <AlertIcon size={15} />}
                  </span>
                  <span className="pa-check-body">
                    <div className="pa-check-title">{h.title}</div>
                    <div className="pa-check-sub">{h.sub}</div>
                  </span>
                  {h.to && <span className="pa-check-go">Review →</span>}
                </>
              );
              return h.to ? (
                <Link key={h.title} to={h.to} className="pa-check">
                  {body}
                </Link>
              ) : (
                <div key={h.title} className="pa-check">
                  {body}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="pa-grid-2">
        <div className="card flush">
          <CardHead
            icon={ClockIcon}
            title="Recently added tenants"
            description="Newest businesses on the platform"
            actions={
              <Link to="/platform-admin/tenants" className="pa-check-go">
                All tenants →
              </Link>
            }
          />
          <div>
            {recent.length === 0 && <p className="pa-muted" style={{ padding: 24, margin: 0 }}>No tenants yet.</p>}
            {recent.map((t) => (
              <Link key={t.id} to={`/platform-admin/tenants/${t.id}`} className="pa-check">
                <Initials name={t.name} />
                <span className="pa-check-body">
                  <div className="pa-check-title">{t.name}</div>
                  <div className="pa-check-sub">
                    {t.assistantType?.name ?? 'Assistant'} · {t.websiteDomain}
                  </div>
                </span>
                <Badge tone={t.status}>{t.status}</Badge>
                <span className="pa-check-go" style={{ minWidth: 64, textAlign: 'right' }}>{timeAgo(t.createdAt)}</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="card flush">
          <CardHead
            icon={BotIcon}
            title="Assistant types"
            description="How tenants are spread across behaviours"
            actions={
              <Link to="/platform-admin/types" className="pa-check-go">
                Manage →
              </Link>
            }
          />
          <div>
            {typeUsage.map(({ type, count }) => (
              <Link key={type.id} to={`/platform-admin/types/${type.id}`} className="pa-check">
                <span className="pa-icon-tile">
                  <BotIcon />
                </span>
                <span className="pa-check-body">
                  <div className="pa-check-title">{type.name}</div>
                  <div className="pa-check-sub">
                    {count} tenant{count === 1 ? '' : 's'}
                    {tenants.length ? ` · ${Math.round((count / tenants.length) * 100)}% of platform` : ''}
                  </div>
                </span>
                <ArrowUpRightIcon />
              </Link>
            ))}
            {typeUsage.length === 0 && <p className="pa-muted" style={{ padding: 24, margin: 0 }}>No assistant types yet.</p>}
          </div>
        </div>
      </div>

      <div className="card flush">
        <CardHead icon={KeyIcon} title="Credential coverage" description="Which tenants are fully set up" />
        <div className="pa-card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
          {[
            ['Anthropic key', tenants.filter((t) => t.hasAnthropicApiKey).length],
            ['CRM hand-off', tenants.filter((t) => t.hasCrmCredentials).length],
            ['App / CRM surfaces', tenants.filter((t) => t.crmSupabaseAnonKey).length],
            ['Test accounts', tenants.filter((t) => t.hasTestOwnerCredentials).length],
          ].map(([label, n]) => {
            const pct = tenants.length ? Math.round(((n as number) / tenants.length) * 100) : 0;
            return (
              <div key={label as string} style={{ padding: 16, borderRadius: 14, background: 'var(--surface-alt)' }}>
                <div className="pa-metric-label">{label}</div>
                <div style={{ margin: '8px 0 10px', fontSize: 22, fontWeight: 650 }} className="pa-num">
                  {n} <span className="pa-muted" style={{ fontSize: 14, fontWeight: 500 }}>/ {tenants.length}</span>
                </div>
                <div className="pa-bar">
                  <div style={{ width: `${pct}%`, background: pct === 100 ? '#10b981' : undefined }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {suspended.length > 0 && (
        <p className="pa-muted" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
          <PauseIcon size={14} /> Suspended tenants still count toward conversation totals but don't serve new chats.
        </p>
      )}
    </div>
  );
}
