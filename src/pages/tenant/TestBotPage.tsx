import React, { useEffect, useState } from 'react';
import {
  CardHead,
  CheckIcon,
  ChatTester,
  InfoIcon,
  KeyIcon,
  Loading,
  MessagesIcon,
  PageHeader,
} from '@residual/ui';
import type { ChatTesterIdentity } from '@residual/ui';
import { ApiError } from '@residual/api-client';
import type { Tenant, WidgetEmbed } from '@residual/api-client';
import { api } from '../../api';

// All three surfaces, testable from this one portal: "Website visitor" is ChatTester's own
// built-in default (no identity selected), "Test owner" exercises the app surface, "Test
// staff" exercises the CRM surface — the latter only offered once a test lead id is set
// below, since testing CRM with no lead to ask about isn't meaningful.
function testIdentitiesFor(settings: Tenant): ChatTesterIdentity[] {
  const identities: ChatTesterIdentity[] = [
    {
      key: 'owner',
      label: 'Test owner (app surface)',
      surfacePath: 'app',
      fetchToken: async () => (await api.getOwnTestIdentityToken('owner')).accessToken,
    },
  ];
  if (settings.testLeadId) {
    identities.push({
      key: 'staff',
      label: 'Test staff (CRM surface)',
      surfacePath: 'crm',
      leadId: settings.testLeadId,
      fetchToken: async () => (await api.getOwnTestIdentityToken('staff')).accessToken,
    });
  }
  return identities;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3011';

export default function TestBotPage() {
  const [embed, setEmbed] = useState<WidgetEmbed | null>(null);
  const [settings, setSettings] = useState<Tenant | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    Promise.all([api.getWidgetEmbed(), api.getOwnSettings()])
      .then(([e, s]) => {
        setEmbed(e);
        setSettings(s);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load'));
  };

  useEffect(() => {
    load();
  }, []);

  if (error) return <p className="error-text">{error}</p>;
  if (!embed || !settings) return <Loading />;

  return (
    <div>
      <PageHeader
        eyebrow="Assistant"
        title="Test your bot"
        description="Chat with your assistant exactly as a real visitor would, through the same live endpoint."
      />
      <div className="card flush">
        <CardHead
          brand
          icon={MessagesIcon}
          title="Live test conversation"
          description="Each visit here starts a fresh, disposable conversation — nothing is saved for you to return to."
        />
        <div className="pa-card-body">
          <div className="pa-notice" style={{ marginBottom: 16 }}>
            <InfoIcon />
            <span>
              This talks to your real assistant — the same model, knowledge base, and rules a
              visitor on your website gets. It still creates a conversation record under
              Conversations, and a genuine hand-off if you ask for one.
            </span>
          </div>
          <ChatTester
            apiBase={API_BASE}
            widgetKey={embed.widgetKey}
            testIdentities={testIdentitiesFor(settings)}
          />
        </div>
      </div>
      <TestIdentitiesCard settings={settings} onSaved={load} />
    </div>
  );
}

function TestIdentitiesCard({
  settings,
  onSaved,
}: {
  settings: Tenant;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    testOwnerEmail: settings.testOwnerEmail ?? '',
    testOwnerPassword: '',
    testStaffEmail: settings.testStaffEmail ?? '',
    testStaffPassword: '',
    testLeadId: settings.testLeadId ?? '',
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
      await api.updateOwnTestIdentities({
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
        title="Test accounts"
        description="Real throwaway accounts in your own system — never a real customer's — used by 'Test owner' and 'Test staff' above"
      />
      <div className="pa-card-body">
        {error && <p className="error-text">{error}</p>}
        {!settings.crmSupabaseAnonKey && (
          <div className="pa-notice warn" style={{ marginBottom: 12 }}>
            <InfoIcon />
            The app/CRM surfaces aren't fully set up for your account yet — talk to your
            platform admin about finishing that before "Test owner"/"Test staff" will
            actually work. You can still fill in the fields below in the meantime.
          </div>
        )}
        <form onSubmit={submit} className="pa-form-cols">
          <div>
            <label style={{ marginTop: 0 }}>Test owner email</label>
            <input type="email" value={form.testOwnerEmail} onChange={update('testOwnerEmail')} />
          </div>
          <div>
            <label style={{ marginTop: 0 }}>Test owner password</label>
            <input
              type="password"
              value={form.testOwnerPassword}
              onChange={update('testOwnerPassword')}
              placeholder={settings.hasTestOwnerCredentials ? '••••••••' : ''}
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
              placeholder={settings.hasTestStaffCredentials ? '••••••••' : ''}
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
              {submitting ? 'Saving…' : 'Save'}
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
