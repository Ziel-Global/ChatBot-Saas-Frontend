import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Table,
  Badge,
  CardHead,
  Initials,
  Metric,
  PageHeader,
  usd,
  ArrowUpRightIcon,
  BotIcon,
  BuildingIcon,
  FormSection,
  KeyIcon,
  LockIcon,
  MessagesIcon,
  Modal,
  PlusIcon,
  ShieldIcon,
  WalletIcon,
} from '@residual/ui';
import type { AssistantType, TenantWithRollup } from '@residual/api-client';
import { ApiError } from '@residual/api-client';
import { api } from '../../api';

export default function TenantsPage() {
  const [tenants, setTenants] = useState<TenantWithRollup[] | null>(null);
  const [types, setTypes] = useState<AssistantType[]>([]);
  const location = useLocation();
  const navigate = useNavigate();
  const [showForm, setShowForm] = useState(
    () => (location.state as { newTenant?: boolean } | null)?.newTenant === true,
  );

  useEffect(() => {
    if ((location.state as { newTenant?: boolean } | null)?.newTenant) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, []);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    const [t, ty] = await Promise.all([api.listTenants(), api.listTypes()]);
    setTenants(t);
    setTypes(ty);
  };

  useEffect(() => {
    load().catch((err) =>
      setError(err instanceof ApiError ? err.message : 'Failed to load'),
    );
  }, []);

  const toggleStatus = async (tenant: TenantWithRollup) => {
    setBusyId(tenant.id);
    try {
      if (tenant.status === 'active') {
        await api.suspendTenant(tenant.id);
      } else {
        await api.reactivateTenant(tenant.id);
      }
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Action failed');
    } finally {
      setBusyId(null);
    }
  };

  const list = tenants ?? [];
  const active = list.filter((t) => t.status === 'active').length;
  const conversations = list.reduce((sum, t) => sum + t.conversationCount, 0);
  const spend = list.reduce((sum, t) => sum + t.spendThisMonthUsd, 0);

  return (
    <div>
      <PageHeader
        eyebrow="Operations"
        title="Tenants"
        description="Every business running a Ziel Core assistant — status, volume and this month's spend."
        actions={
          <button onClick={() => setShowForm(true)}>
            <PlusIcon /> New tenant
          </button>
        }
      />

      {error && <p className="error-text">{error}</p>}

      <section className="stat-grid">
        <Metric featured icon={BuildingIcon} label="Tenants" value={tenants ? list.length : '—'} hint="Businesses on the platform" />
        <Metric icon={ShieldIcon} label="Active" value={tenants ? active : '—'} hint={`${list.length - active} suspended`} />
        <Metric icon={MessagesIcon} label="Conversations" value={tenants ? conversations.toLocaleString() : '—'} hint="All-time across tenants" />
        <Metric icon={WalletIcon} label="Spend this month" value={tenants ? usd(spend) : '—'} hint="Model usage, all tenants" />
      </section>

      {showForm && (
        <NewTenantModal
          types={types}
          onClose={() => setShowForm(false)}
          onCreated={() => {
            setShowForm(false);
            load();
          }}
        />
      )}

      <div className="card flush">
        <CardHead icon={BuildingIcon} title="All tenants" description={`${list.length} total`} />
        {tenants === null ? (
          <p className="pa-muted" style={{ padding: 48, margin: 0, textAlign: 'center' }}>Loading…</p>
        ) : (
          <Table
            emptyText="No tenants yet — use “New tenant” to create the first one."
            columns={[
              {
                key: 'name',
                header: 'Tenant',
                render: (t) => (
                  <Link to={`/platform-admin/tenants/${t.id}`} className="pa-cell-main">
                    <Initials name={t.name} />
                    <span>
                      <div className="pa-cell-title">{t.name}</div>
                      <div className="pa-cell-sub">{t.slug}</div>
                    </span>
                  </Link>
                ),
              },
              {
                key: 'type',
                header: 'Assistant type',
                render: (t) => <span className="pill">{t.assistantType?.name ?? t.assistantTypeId}</span>,
              },
              {
                key: 'status',
                header: 'Status',
                render: (t) => <Badge tone={t.status}>{t.status}</Badge>,
              },
              {
                key: 'conversations',
                header: 'Conversations',
                render: (t) => <span className="pa-num">{t.conversationCount.toLocaleString()}</span>,
              },
              {
                key: 'spend',
                header: 'Spend (month)',
                render: (t) => <span className="pa-num" style={{ fontWeight: 600 }}>{usd(t.spendThisMonthUsd)}</span>,
              },
              {
                key: 'actions',
                header: '',
                render: (t) => (
                  <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                    <button
                      className={`sm ${t.status === 'active' ? 'danger' : 'secondary'}`}
                      disabled={busyId === t.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleStatus(t);
                      }}
                    >
                      {t.status === 'active' ? 'Suspend' : 'Reactivate'}
                    </button>
                    <Link to={`/platform-admin/tenants/${t.id}`} aria-label={`Open ${t.name}`} className="pa-icon-tile" style={{ width: 32, height: 32, borderRadius: 10 }}>
                      <ArrowUpRightIcon />
                    </Link>
                  </div>
                ),
              },
            ]}
            rows={list}
            rowKey={(t) => t.id}
          />
        )}
      </div>
    </div>
  );
}

const slugify = (v: string) =>
  v
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

function Req() {
  return <span className="pa-req">*</span>;
}

function NewTenantModal({
  types,
  onClose,
  onCreated,
}: {
  types: AssistantType[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const [form, setForm] = useState({
    slug: '',
    name: '',
    assistantTypeId: types[0]?.id ?? '',
    businessName: '',
    websiteDomain: '',
    industryNoun: '',
    anthropicApiKey: '',
    crmSupabaseUrl: '',
    crmSupabaseServiceRoleKey: '',
    monthlySpendLimitUsd: '',
  });
  const [slugTouched, setSlugTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const updateName = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    setForm((f) => ({
      ...f,
      name,
      slug: slugTouched ? f.slug : slugify(name),
      businessName: f.businessName === f.name ? name : f.businessName,
    }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.createTenant({
        slug: form.slug,
        name: form.name,
        assistantTypeId: form.assistantTypeId,
        businessName: form.businessName,
        websiteDomain: form.websiteDomain,
        industryNoun: form.industryNoun,
        anthropicApiKey: form.anthropicApiKey,
        crmSupabaseUrl: form.crmSupabaseUrl,
        crmSupabaseServiceRoleKey: form.crmSupabaseServiceRoleKey,
        monthlySpendLimitUsd: form.monthlySpendLimitUsd
          ? Number(form.monthlySpendLimitUsd)
          : undefined,
      });
      onCreated();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create tenant');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      dismissible={!submitting}
      icon={BuildingIcon}
      eyebrow="Operations"
      title="New tenant"
      description="Sets up the business, its assistant and the credentials it runs on."
      footer={
        <>
          <span className="pa-modal-foot-note">
            <LockIcon size={14} /> Keys are never shown again after saving
          </span>
          <button type="button" className="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" form="new-tenant-form" disabled={submitting}>
            {submitting ? 'Creating…' : (
              <>
                <PlusIcon /> Create tenant
              </>
            )}
          </button>
        </>
      }
    >
      <form id="new-tenant-form" onSubmit={submit}>
        {error && (
          <div className="pa-notice warn" style={{ marginTop: 24, marginBottom: 0 }}>
            {error}
          </div>
        )}

        <FormSection icon={BuildingIcon} title="Business" description="Who this tenant is and where the assistant will live">
          <div className="pa-form-cols">
            <div>
              <label>Tenant name<Req /></label>
              <input value={form.name} onChange={updateName} placeholder="e.g. Residual" required />
            </div>
            <div>
              <label>Slug<Req /></label>
              <input
                value={form.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setForm((f) => ({ ...f, slug: slugify(e.target.value) }));
                }}
                placeholder="residual"
                style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}
                required
              />
            </div>
            <div>
              <label>Business name<Req /></label>
              <input value={form.businessName} onChange={update('businessName')} placeholder="As customers know it" required />
            </div>
            <div>
              <label>Website domain<Req /></label>
              <input value={form.websiteDomain} onChange={update('websiteDomain')} placeholder="residual.ae" required />
            </div>
          </div>
        </FormSection>

        <FormSection icon={BotIcon} title="Assistant" description="Which behaviour template it runs and how it describes the business">
          <div className="pa-form-cols">
            <div className="pa-span">
              <label>Assistant type<Req /></label>
              <select value={form.assistantTypeId} onChange={update('assistantTypeId')} required>
                {types.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="pa-span">
              <label>Industry noun<Req /></label>
              <input
                value={form.industryNoun}
                onChange={update('industryNoun')}
                placeholder='e.g. "a Dubai property renovation and resale business"'
                required
              />
              <p className="field-hint">Used in the assistant's prompt: “You work for …”.</p>
            </div>
          </div>
        </FormSection>

        <FormSection icon={KeyIcon} title="Credentials" description="Write-only — the API never returns these after saving">
          <div className="pa-form-cols">
            <div className="pa-span">
              <label>Anthropic API key<Req /></label>
              <input
                type="password"
                autoComplete="off"
                value={form.anthropicApiKey}
                onChange={update('anthropicApiKey')}
                placeholder="sk-ant-…"
                required
              />
            </div>
            <div>
              <label>CRM Supabase URL<Req /></label>
              <input value={form.crmSupabaseUrl} onChange={update('crmSupabaseUrl')} placeholder="https://xyz.supabase.co" required />
            </div>
            <div>
              <label>CRM service role key<Req /></label>
              <input
                type="password"
                autoComplete="off"
                value={form.crmSupabaseServiceRoleKey}
                onChange={update('crmSupabaseServiceRoleKey')}
                required
              />
            </div>
          </div>
        </FormSection>

        <FormSection icon={WalletIcon} title="Limits" description="Optional guardrail on model spend">
          <div className="pa-form-cols">
            <div>
              <label>Monthly spend limit</label>
              <div className="pa-input-prefix">
                <span>$</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.monthlySpendLimitUsd}
                  onChange={update('monthlySpendLimitUsd')}
                  placeholder="Platform default"
                />
              </div>
            </div>
          </div>
        </FormSection>
      </form>
    </Modal>
  );
}
