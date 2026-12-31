import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  Badge,
  CardHead,
  ChatTester,
  Initials,
  type ChatTesterIdentity,
  Loading,
  Metric,
  usd,
  type IconComponent,
  AlertIcon,
  ArrowLeftIcon,
  BotIcon,
  BuildingIcon,
  CheckIcon,
  CodeIcon,
  DatabaseIcon,
  FileTextIcon,
  GlobeIcon,
  InfoIcon,
  KeyIcon,
  LayoutIcon,
  MessagesIcon,
  PauseIcon,
  PencilIcon,
  PlayIcon,
  SettingsIcon,
  UserPlusIcon,
  WalletIcon,
} from '@residual/ui';
import { ApiError } from '@residual/api-client';
import type { AssistantType, PromptPreview, TenantWithRollup } from '@residual/api-client';
import { api } from '../../api';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3011';

// A platform admin can test all three surfaces for any tenant: "Website visitor" is
// ChatTester's own built-in default (no identity selected), plus "owner" (app) and "staff"
// (CRM) below. The CRM surface needs a specific lead id to ask about — each tenant
// configures its own via the "App / CRM surface setup" card (testLeadId), same as its own
// test owner/staff accounts. No staff identity is offered at all if the tenant hasn't set
// one yet, since testing CRM with no lead to ask about isn't meaningful.
function testIdentitiesFor(tenant: TenantWithRollup): ChatTesterIdentity[] {
  const identities: ChatTesterIdentity[] = [
    {
      key: 'owner',
      label: 'Test owner (app surface)',
      surfacePath: 'app',
      fetchToken: async () =>
        (await api.getTestIdentityToken(tenant.id, 'owner')).accessToken,
    },
  ];
  if (tenant.testLeadId) {
    identities.push({
      key: 'staff',
      label: 'Test staff (CRM surface)',
      surfacePath: 'crm',
      leadId: tenant.testLeadId,
      fetchToken: async () =>
        (await api.getTestIdentityToken(tenant.id, 'staff')).accessToken,
    });
  }
  return identities;
}

type TabKey = 'overview' | 'bot' | 'business' | 'assistant' | 'surfaces' | 'access';

const TABS: { key: TabKey; label: string; icon: IconComponent }[] = [
  { key: 'overview', label: 'Overview', icon: LayoutIcon },
  { key: 'bot', label: 'Test bot', icon: MessagesIcon },
  { key: 'business', label: 'Business details', icon: BuildingIcon },
  { key: 'assistant', label: 'Assistant & prompt', icon: BotIcon },
  { key: 'surfaces', label: 'App & CRM', icon: SettingsIcon },
  { key: 'access', label: 'Access & widget', icon: KeyIcon },
];

export default function TenantDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [params, setParams] = useSearchParams();
  const [tenant, setTenant] = useState<TenantWithRollup | null>(null);
  const [types, setTypes] = useState<AssistantType[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [toggling, setToggling] = useState(false);

  const tab: TabKey = TABS.some((t) => t.key === params.get('tab'))
    ? (params.get('tab') as TabKey)
    : 'overview';
  const setTab = (key: TabKey) => {
    setParams(key === 'overview' ? {} : { tab: key }, { replace: true });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const load = async () => {
    if (!id) return;
    const [t, ty] = await Promise.all([api.getTenant(id), api.listTypes()]);
    setTenant(t);
    setTypes(ty);
  };

  useEffect(() => {
    load().catch((err) =>
      setError(err instanceof ApiError ? err.message : 'Failed to load'),
    );
  }, [id]);

  const toggleStatus = async () => {
    if (!tenant) return;
    if (
      tenant.status === 'active' &&
      !confirm(`Suspend ${tenant.name}? Its assistant stops replying to visitors until reactivated.`)
    )
      return;
    setToggling(true);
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
      setToggling(false);
    }
  };

  if (error && !tenant) return <p className="error-text">{error}</p>;
  if (!tenant) return <Loading />;

  const surfacesIncomplete = !tenant.crmSupabaseAnonKey || !tenant.hasTestOwnerCredentials;

  return (
    <div>
      <Link to="/platform-admin/tenants" className="pa-back">
        <ArrowLeftIcon /> All tenants
      </Link>

      <header className="pa-entity">
        <div className="pa-entity-id">
          <Initials name={tenant.name} />
          <div style={{ minWidth: 0 }}>
            <div className="pa-entity-title">
              <h1>{tenant.name}</h1>
              <Badge tone={tenant.status}>{tenant.status}</Badge>
            </div>
            <div className="pa-entity-meta">
              <span>
                <BotIcon size={14} /> {tenant.assistantType?.name ?? tenant.assistantTypeId}
              </span>
              <span>
                <GlobeIcon size={14} /> {tenant.websiteDomain}
              </span>
              <span style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 12 }}>{tenant.slug}</span>
              <span>Added {new Date(tenant.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
        </div>
        <div className="pa-entity-actions">
          {tab !== 'bot' && (
            <button className="secondary" onClick={() => setTab('bot')}>
              <MessagesIcon /> Test bot
            </button>
          )}
          <button
            className={tenant.status === 'active' ? 'danger' : undefined}
            onClick={toggleStatus}
            disabled={toggling}
          >
            {tenant.status === 'active' ? <PauseIcon /> : <PlayIcon />}
            {tenant.status === 'active' ? 'Suspend' : 'Reactivate'}
          </button>
        </div>
      </header>

      <nav className="pa-tabs" role="tablist">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            className={`pa-tab${tab === key ? ' on' : ''}`}
            onClick={() => setTab(key)}
          >
            <Icon size={15} />
            {label}
            {key === 'surfaces' && surfacesIncomplete && <span className="pa-tab-dot" title="Not fully set up" />}
          </button>
        ))}
      </nav>

      {error && <p className="error-text">{error}</p>}

      {tab === 'overview' && <OverviewTab tenant={tenant} onGo={setTab} />}

      {tab === 'bot' && (
        <div className="card flush">
          <CardHead
            icon={MessagesIcon}
            title="Live bot tester"
            description="Chat with this tenant's assistant through the exact endpoint its website embed uses"
          />
          <div className="pa-card-body">
            <ChatTester
              apiBase={API_BASE}
              widgetKey={tenant.widgetKey}
              testIdentities={testIdentitiesFor(tenant)}
            />
          </div>
        </div>
      )}

      {tab === 'business' && <BusinessDetailsCard tenant={tenant} onSaved={load} />}

      {tab === 'assistant' && (
        <>
          <AssistantTypeCard tenant={tenant} types={types} onChanged={load} />
          <PromptPreviewCard tenantId={tenant.id} />
        </>
      )}

      {tab === 'surfaces' && (
        <>
          <AppCrmSetupCard tenant={tenant} onSaved={load} />
          {tenant.testLeadId && <TestOfferFiguresCard tenant={tenant} />}
        </>
      )}

      {tab === 'access' && (
        <div className="pa-grid-2 even">
          <ProvisionAdminCard tenantId={tenant.id} />
          <div className="card flush">
            <CardHead icon={CodeIcon} title="Widget key" description="Used by the website embed script" />
            <div className="pa-card-body">
              <pre className="pa-pre">{tenant.widgetKey}</pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function OverviewTab({ tenant, onGo }: { tenant: TenantWithRollup; onGo: (tab: TabKey) => void }) {
  const limit = tenant.monthlySpendLimitUsd != null ? Number(tenant.monthlySpendLimitUsd) : null;
  const pct = limit ? Math.min(100, Math.round((tenant.spendThisMonthUsd / limit) * 100)) : null;

  const checks: { ok: boolean; title: string; sub: string; tab?: TabKey }[] = [
    { ok: tenant.hasAnthropicApiKey, title: 'Anthropic API key', sub: tenant.hasAnthropicApiKey ? 'Assistant can reply' : 'Assistant cannot reply without it — set when the tenant was created' },
    { ok: tenant.hasCrmCredentials, title: 'CRM hand-off credentials', sub: tenant.hasCrmCredentials ? 'Hand-offs reach the CRM' : 'Hand-offs have nowhere to go — set when the tenant was created' },
    { ok: !!tenant.crmSupabaseAnonKey, title: 'App / CRM surfaces', sub: tenant.crmSupabaseAnonKey ? 'Supabase anon key set' : 'Website chat only until an anon key is set', tab: 'surfaces' },
    { ok: tenant.hasTestOwnerCredentials, title: 'Test owner account', sub: tenant.testOwnerEmail ?? 'Needed to test the app surface', tab: 'surfaces' },
    { ok: tenant.hasTestStaffCredentials && !!tenant.testLeadId, title: 'Test staff account & lead', sub: tenant.testLeadId ? `Lead ${tenant.testLeadId}` : 'Needed to test the CRM surface', tab: 'surfaces' },
  ];
  const done = checks.filter((c) => c.ok).length;

  return (
    <>
      <section className="stat-grid">
        <Metric featured icon={MessagesIcon} label="Conversations" value={tenant.conversationCount.toLocaleString()} hint="All-time" />
        <Metric
          icon={WalletIcon}
          label="Spend this month"
          value={usd(tenant.spendThisMonthUsd)}
          hint={
            pct !== null ? (
              <>
                <div className="pa-bar" style={{ marginTop: 4 }}>
                  <div style={{ width: `${pct}%`, background: pct >= 90 ? '#e11d48' : pct >= 80 ? '#d97706' : undefined }} />
                </div>
                <div style={{ marginTop: 6 }}>{pct}% of {usd(limit!)} limit</div>
              </>
            ) : (
              'Platform default limit'
            )
          }
        />
        <Metric
          icon={KeyIcon}
          label="Anthropic key"
          value={<span className={tenant.hasAnthropicApiKey ? 'pa-ok' : 'pa-missing'} style={{ fontSize: 22 }}>{tenant.hasAnthropicApiKey ? 'Configured' : 'Missing'}</span>}
          hint="Model provider credential"
        />
        <Metric
          icon={DatabaseIcon}
          label="CRM credentials"
          value={<span className={tenant.hasCrmCredentials ? 'pa-ok' : 'pa-missing'} style={{ fontSize: 22 }}>{tenant.hasCrmCredentials ? 'Configured' : 'Missing'}</span>}
          hint="Supabase hand-off target"
        />
      </section>

      <div className="pa-grid-2">
        <div className="card flush">
          <CardHead
            icon={CheckIcon}
            title="Setup checklist"
            description={done === checks.length ? 'Fully set up' : `${done} of ${checks.length} complete`}
            actions={
              <div className="pa-bar" style={{ width: 120 }}>
                <div style={{ width: `${(done / checks.length) * 100}%`, background: done === checks.length ? '#10b981' : undefined }} />
              </div>
            }
          />
          <div>
            {checks.map((c) => {
              const body = (
                <>
                  <span className={`pa-check-mark ${c.ok ? 'ok' : 'warn'}`}>
                    {c.ok ? <CheckIcon size={15} /> : <AlertIcon size={15} />}
                  </span>
                  <span className="pa-check-body">
                    <div className="pa-check-title">{c.title}</div>
                    <div className="pa-check-sub">{c.sub}</div>
                  </span>
                  {c.tab && <span className="pa-check-go">{c.ok ? 'View' : 'Set up'} →</span>}
                </>
              );
              return c.tab ? (
                <button key={c.title} type="button" className="pa-check" onClick={() => onGo(c.tab!)}>
                  {body}
                </button>
              ) : (
                <div key={c.title} className="pa-check">
                  {body}
                </div>
              );
            })}
          </div>
        </div>

        <div className="card flush">
          <CardHead
            icon={BuildingIcon}
            title="At a glance"
            actions={
              <button className="sm secondary" onClick={() => onGo('business')}>
                <PencilIcon size={14} /> Edit
              </button>
            }
          />
          <div className="pa-card-body" style={{ paddingTop: 8, paddingBottom: 8 }}>
            {[
              ['Business name', tenant.businessName],
              ['Website', tenant.websiteDomain],
              ['Industry', tenant.industryNoun],
              ['Model', tenant.anthropicModel || 'Platform default'],
              ['Spend limit', limit !== null ? `${usd(limit)} / month` : 'Platform default'],
              ['Last updated', new Date(tenant.updatedAt).toLocaleString()],
            ].map(([k, v]) => (
              <div key={k} className="pa-kv">
                <span>{k}</span>
                <span style={{ textAlign: 'right', fontWeight: 500, minWidth: 0, overflowWrap: 'anywhere' }}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function TestOfferFiguresCard({ tenant }: { tenant: TenantWithRollup }) {
  const [form, setForm] = useState({
    basePropertyValue: '',
    projectedSalePrice: '',
    ownerSharePercent: '',
    residualSharePercent: '',
    projectedUplift: '',
    ownerShareMin: '',
    ownerShareMax: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update =
    (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
      setSaved(false);
      setForm((f) => ({ ...f, [field]: e.target.value }));
    };

  const toNum = (v: string) => (v === '' ? undefined : Number(v));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await api.setTestOfferFigures(tenant.id, {
        basePropertyValue: toNum(form.basePropertyValue),
        projectedSalePrice: toNum(form.projectedSalePrice),
        ownerSharePercent: toNum(form.ownerSharePercent),
        residualSharePercent: toNum(form.residualSharePercent),
        projectedUplift: toNum(form.projectedUplift),
        ownerShareMin: toNum(form.ownerShareMin),
        ownerShareMax: toNum(form.ownerShareMax),
      });
      setSaved(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card flush">
      <CardHead
        icon={WalletIcon}
        title="Test offer figures"
        description="Writes a real project + offer record for this tenant's test lead, so the app surface can read back real figures instead of always saying 'not ready yet'"
      />
      <div className="pa-card-body">
        {error && <p className="error-text">{error}</p>}
        <div className="pa-notice" style={{ marginBottom: 12 }}>
          <InfoIcon />
          <span>
            This writes into the tenant's real CRM using the service-role key — an owner or
            staff token can't do this themselves. Scoped to only the test lead id configured
            above; it can never touch a real customer's record.
          </span>
        </div>
        <form onSubmit={submit} className="pa-form-cols">
          <div>
            <label style={{ marginTop: 0 }}>Base property value</label>
            <input value={form.basePropertyValue} onChange={update('basePropertyValue')} />
          </div>
          <div>
            <label style={{ marginTop: 0 }}>Projected sale price</label>
            <input value={form.projectedSalePrice} onChange={update('projectedSalePrice')} />
          </div>
          <div>
            <label>Owner share %</label>
            <input value={form.ownerSharePercent} onChange={update('ownerSharePercent')} />
          </div>
          <div>
            <label>Residual share %</label>
            <input value={form.residualSharePercent} onChange={update('residualSharePercent')} />
          </div>
          <div>
            <label>Projected uplift</label>
            <input value={form.projectedUplift} onChange={update('projectedUplift')} />
          </div>
          <div>
            <label>Owner share min</label>
            <input value={form.ownerShareMin} onChange={update('ownerShareMin')} />
          </div>
          <div>
            <label>Owner share max</label>
            <input value={form.ownerShareMax} onChange={update('ownerShareMax')} />
          </div>
          <div className="pa-form-foot pa-span">
            <button type="submit" disabled={submitting}>
              {submitting ? 'Saving…' : 'Save test offer'}
            </button>
            {saved && (
              <span className="pa-saved">
                <CheckIcon /> Saved
              </span>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

function AppCrmSetupCard({
  tenant,
  onSaved,
}: {
  tenant: TenantWithRollup;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    crmSupabaseAnonKey: tenant.crmSupabaseAnonKey ?? '',
    testOwnerEmail: tenant.testOwnerEmail ?? '',
    testOwnerPassword: '',
    testStaffEmail: tenant.testStaffEmail ?? '',
    testStaffPassword: '',
    testLeadId: tenant.testLeadId ?? '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update =
    (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
      setSaved(false);
      setForm((f) => ({ ...f, [field]: e.target.value }));
    };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await api.updateTenant(tenant.id, {
        crmSupabaseAnonKey: form.crmSupabaseAnonKey || undefined,
        testOwnerEmail: form.testOwnerEmail || undefined,
        testOwnerPassword: form.testOwnerPassword || undefined,
        testStaffEmail: form.testStaffEmail || undefined,
        testStaffPassword: form.testStaffPassword || undefined,
        testLeadId: form.testLeadId || undefined,
      });
      setForm((f) => ({ ...f, testOwnerPassword: '', testStaffPassword: '' }));
      setSaved(true);
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card flush">
      <CardHead
        icon={KeyIcon}
        title="App / CRM surface setup"
        description="Required for the app and CRM surfaces, and for this tenant's own 'Test as' feature"
      />
      <div className="pa-card-body">
        {error && <p className="error-text">{error}</p>}
        <div className="pa-notice" style={{ marginBottom: 12 }}>
          <InfoIcon />
          <span>
            The anon/publishable key pairs with a real person's own Supabase token so every
            query runs under that tenant's own row-level security — never a secret like the
            service-role key above. Test owner/staff accounts must be real throwaway accounts
            the tenant creates in their own Supabase project, never a real customer's.
          </span>
        </div>
        <form onSubmit={submit} className="pa-form-cols">
          <div className="pa-span">
            <label style={{ marginTop: 0 }}>Supabase anon/publishable key</label>
            <input
              value={form.crmSupabaseAnonKey}
              onChange={update('crmSupabaseAnonKey')}
              placeholder="Not configured — app/CRM surfaces are unavailable"
            />
          </div>
          <div>
            <label>Test owner email</label>
            <input type="email" value={form.testOwnerEmail} onChange={update('testOwnerEmail')} />
          </div>
          <div>
            <label>Test owner password</label>
            <input
              type="password"
              value={form.testOwnerPassword}
              onChange={update('testOwnerPassword')}
              placeholder={tenant.hasTestOwnerCredentials ? '••••••••' : ''}
            />
          </div>
          <div>
            <label>Test staff email</label>
            <input type="email" value={form.testStaffEmail} onChange={update('testStaffEmail')} />
          </div>
          <div>
            <label>Test staff password</label>
            <input
              type="password"
              value={form.testStaffPassword}
              onChange={update('testStaffPassword')}
              placeholder={tenant.hasTestStaffCredentials ? '••••••••' : ''}
            />
          </div>
          <div className="pa-span">
            <label>Test lead id (for the test staff account to ask about)</label>
            <input
              value={form.testLeadId}
              onChange={update('testLeadId')}
              placeholder="A real lead id visible to the test staff account"
            />
          </div>
          <div className="pa-form-foot pa-span">
            <button type="submit" disabled={submitting}>
              {submitting ? 'Saving…' : 'Save changes'}
            </button>
            {saved && (
              <span className="pa-saved">
                <CheckIcon /> Saved
              </span>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

function BusinessDetailsCard({
  tenant,
  onSaved,
}: {
  tenant: TenantWithRollup;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    businessName: tenant.businessName,
    websiteDomain: tenant.websiteDomain,
    industryNoun: tenant.industryNoun,
    anthropicModel: tenant.anthropicModel ?? '',
    monthlySpendLimitUsd:
      tenant.monthlySpendLimitUsd != null ? String(tenant.monthlySpendLimitUsd) : '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update =
    (field: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
      setSaved(false);
      setForm((f) => ({ ...f, [field]: e.target.value }));
    };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await api.updateTenant(tenant.id, {
        businessName: form.businessName,
        websiteDomain: form.websiteDomain,
        industryNoun: form.industryNoun,
        anthropicModel: form.anthropicModel || undefined,
        monthlySpendLimitUsd: form.monthlySpendLimitUsd
          ? Number(form.monthlySpendLimitUsd)
          : undefined,
      });
      setSaved(true);
      onSaved();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card flush">
      <CardHead icon={BuildingIcon} title="Business details" description="Facts substituted into this tenant's assistant" />
      <div className="pa-card-body">
        {error && <p className="error-text">{error}</p>}
        <form onSubmit={submit} className="pa-form-cols">
          <div>
            <label style={{ marginTop: 0 }}>Business name</label>
            <input value={form.businessName} onChange={update('businessName')} required />
          </div>
          <div>
            <label style={{ marginTop: 0 }}>Website domain</label>
            <input value={form.websiteDomain} onChange={update('websiteDomain')} required />
          </div>
          <div className="pa-span">
            <label>Industry noun</label>
            <input value={form.industryNoun} onChange={update('industryNoun')} required />
          </div>
          <div>
            <label>Anthropic model override</label>
            <input value={form.anthropicModel} onChange={update('anthropicModel')} placeholder="Platform default" />
          </div>
          <div>
            <label>Monthly spend limit (USD)</label>
            <input value={form.monthlySpendLimitUsd} onChange={update('monthlySpendLimitUsd')} placeholder="Platform default" />
          </div>
          <div className="pa-form-foot pa-span">
            <button type="submit" disabled={submitting}>
              {submitting ? 'Saving…' : 'Save changes'}
            </button>
            {saved && (
              <span className="pa-saved">
                <CheckIcon /> Saved
              </span>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

function AssistantTypeCard({
  tenant,
  types,
  onChanged,
}: {
  tenant: TenantWithRollup;
  types: AssistantType[];
  onChanged: () => void;
}) {
  const [selected, setSelected] = useState(tenant.assistantTypeId);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSelected(tenant.assistantTypeId);
  }, [tenant.assistantTypeId]);

  const apply = async () => {
    setApplying(true);
    setError(null);
    try {
      await api.updateTenant(tenant.id, { assistantTypeId: selected });
      onChanged();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to change type');
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="card flush">
      <CardHead icon={BotIcon} title="Assistant type" description="Shared behaviour this tenant runs on" />
      <div className="pa-card-body">
        <p className="pa-muted" style={{ marginTop: 0 }}>
          Currently running{' '}
          <Link to={`/platform-admin/types/${tenant.assistantTypeId}`}>
            {tenant.assistantType?.name ?? tenant.assistantTypeId}
          </Link>
          . Switching types changes this tenant's shared behavioural rules immediately — its own
          knowledge base and business details stay unchanged.
        </p>
        {error && <p className="error-text">{error}</p>}
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <select value={selected} onChange={(e) => setSelected(e.target.value)}>
            {types.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <button disabled={applying || selected === tenant.assistantTypeId} onClick={apply}>
            {applying ? 'Applying…' : 'Apply'}
          </button>
        </div>
      </div>
    </div>
  );
}

function PromptPreviewCard({ tenantId }: { tenantId: string }) {
  const [preview, setPreview] = useState<PromptPreview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const show = async () => {
    setLoading(true);
    setError(null);
    try {
      setPreview(await api.getTenantPromptPreview(tenantId));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load preview');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card flush">
      <CardHead icon={FileTextIcon} title="System prompt preview" description="Read-only render with this tenant's facts" />
      <div className="pa-card-body">
        <div className="pa-notice">
          <InfoIcon />
          <span>
            Exactly what this tenant's assistant type renders to once its own business facts are
            substituted in. To change the wording, edit the assistant type (shared by every tenant
            on it) or this tenant's business details.
          </span>
        </div>
        {!preview && (
          <button className="secondary" onClick={show} disabled={loading}>
            <FileTextIcon />
            {loading ? 'Loading…' : 'Show system prompt'}
          </button>
        )}
        {error && <p className="error-text">{error}</p>}
        {preview && !preview.available && (
          <p className="pa-muted">
            This tenant's bot type has no prompt preview to show — its handler doesn't have
            anything resembling a static system prompt.
          </p>
        )}
        {preview && preview.available && (
          <div style={{ display: 'grid', gap: 16 }}>
            <PreviewBlock label="Static rules" text={preview.staticRules} rows={16} />
            <PreviewBlock label="Opening line" text={preview.openingLine} />
            <PreviewBlock label="Human route offer" text={preview.humanRouteOffer} />
            <PreviewBlock label="Consent wording" text={preview.consentWording} />
            <PreviewBlock label="Decline line" text={preview.declineLine} />
            <PreviewBlock label='"Are you a bot" line' text={preview.isABotLine} />
            <PreviewBlock
              label="Hand-off tool description"
              text={preview.createHandoffToolDescription}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function PreviewBlock({ label, text, rows = 3 }: { label: string; text: string; rows?: number }) {
  return (
    <div>
      <div className="pa-eyebrow" style={{ marginBottom: 8, letterSpacing: '0.12em' }}>{label}</div>
      <pre className="pa-pre" style={{ maxHeight: rows > 3 ? 360 : undefined }}>
        {text}
      </pre>
    </div>
  );
}

function ProvisionAdminCard({ tenantId }: { tenantId: string }) {
  const [showAdminForm, setShowAdminForm] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminMsg, setAdminMsg] = useState<string | null>(null);

  const createAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createTenantAdminUser(tenantId, {
        email: adminEmail,
        password: adminPassword,
      });
      setAdminMsg(`Created tenant-admin login for ${adminEmail}`);
      setAdminEmail('');
      setAdminPassword('');
    } catch (err) {
      setAdminMsg(err instanceof ApiError ? err.message : 'Failed to create login');
    }
  };

  return (
    <div className="card flush">
      <CardHead icon={UserPlusIcon} title="Tenant-admin login" description="Give this business access to its workspace" />
      <div className="pa-card-body">
        {!showAdminForm && (
          <button className="secondary" onClick={() => setShowAdminForm(true)}>
            <UserPlusIcon /> New admin login
          </button>
        )}
        {showAdminForm && (
          <form onSubmit={createAdmin} className="form-grid">
            <label style={{ marginTop: 0 }}>Email</label>
            <input
              type="email"
              value={adminEmail}
              onChange={(e) => setAdminEmail(e.target.value)}
              required
            />
            <label>Password</label>
            <input
              type="password"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              required
              minLength={8}
            />
            <div className="pa-form-foot">
              <button type="submit">Create login</button>
              <button type="button" className="secondary" onClick={() => setShowAdminForm(false)}>
                Cancel
              </button>
            </div>
          </form>
        )}
        {adminMsg && (
          <div className="pa-notice" style={{ marginTop: 16, marginBottom: 0 }}>
            <InfoIcon />
            {adminMsg}
          </div>
        )}
      </div>
    </div>
  );
}
