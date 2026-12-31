import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  JsonSchemaForm,
  CardHead,
  PageHeader,
  ArrowUpRightIcon,
  BotIcon,
  CodeIcon,
  InfoIcon,
  PlusIcon,
} from '@residual/ui';
import { ApiError } from '@residual/api-client';
import type { AssistantType, BotTypeHandlerInfo } from '@residual/api-client';
import { api } from '../../api';

export default function TypesPage() {
  const [types, setTypes] = useState<AssistantType[] | null>(null);
  const [handlers, setHandlers] = useState<BotTypeHandlerInfo[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [slug, setSlug] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [handlerKey, setHandlerKey] = useState('');
  const [config, setConfig] = useState<Record<string, unknown>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    Promise.all([api.listTypes(), api.getBotTypeHandlers()])
      .then(([t, h]) => {
        setTypes(t);
        setHandlers(h);
        setHandlerKey((prev) => prev || (h.length > 0 ? h[0].key : ''));
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load'));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedHandler = handlers.find((h) => h.key === handlerKey);
  const handlerName = (key: string) => handlers.find((h) => h.key === key)?.name ?? key;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.createType({
        slug,
        name,
        description: description || undefined,
        handlerKey,
        config,
      });
      setSlug('');
      setName('');
      setDescription('');
      setConfig({});
      setShowForm(false);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create type');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Operations"
        title="Assistant types"
        description="Shared behaviour templates. Every tenant on a type runs the same rules and prompt, with its own business facts substituted in."
        actions={
          <button className={showForm ? 'secondary' : undefined} onClick={() => setShowForm((v) => !v)}>
            {showForm ? 'Cancel' : (
              <>
                <PlusIcon /> New type
              </>
            )}
          </button>
        }
      />

      {error && <p className="error-text">{error}</p>}

      {showForm && (
        <div className="card flush">
          <CardHead brand icon={PlusIcon} title="New assistant type" description="Pick a bot type, then fill in its configuration" />
          <div className="pa-card-body">
            <form onSubmit={submit} className="form-grid">
              <div className="pa-form-cols">
                <div>
                  <label style={{ marginTop: 0 }}>Name</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div>
                  <label style={{ marginTop: 0 }}>Slug</label>
                  <input value={slug} onChange={(e) => setSlug(e.target.value)} required />
                </div>
              </div>
              <label>Description (optional)</label>
              <input value={description} onChange={(e) => setDescription(e.target.value)} />

              <label>Bot type (code)</label>
              <select
                value={handlerKey}
                onChange={(e) => {
                  setHandlerKey(e.target.value);
                  setConfig({});
                }}
              >
                {handlers.map((h) => (
                  <option key={h.key} value={h.key}>
                    {h.name}
                  </option>
                ))}
              </select>
              {selectedHandler && <p className="field-hint">{selectedHandler.description}</p>}

              {selectedHandler && (
                <JsonSchemaForm
                  schema={selectedHandler.configSchema}
                  value={config}
                  onChange={setConfig}
                />
              )}

              <div className="pa-form-foot">
                <button type="submit" disabled={submitting || !handlerKey}>
                  {submitting ? 'Creating…' : 'Create type'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {types === null ? (
        <div className="card pa-muted" style={{ textAlign: 'center', padding: 56 }}>Loading…</div>
      ) : types.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 56 }}>
          <span className="pa-icon-tile" style={{ margin: '0 auto 16px', width: 48, height: 48, borderRadius: 16 }}>
            <BotIcon size={20} />
          </span>
          <h2>No assistant types yet</h2>
          <p className="pa-muted" style={{ margin: 0 }}>Create one to start onboarding tenants.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
          {types.map((t) => (
            <Link key={t.id} to={`/platform-admin/types/${t.id}`} className="card pa-type-card" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column', color: 'inherit' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                <span className="pa-icon-tile" style={{ width: 44, height: 44, borderRadius: 14, background: 'var(--gradient)', color: '#fff' }}>
                  <BotIcon size={20} />
                </span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 16, color: 'var(--text)' }}>{t.name}</div>
                  <div className="pa-cell-sub">{t.slug}</div>
                </div>
                <span style={{ color: '#94a3b8' }}>
                  <ArrowUpRightIcon />
                </span>
              </div>
              {t.description && (
                <p className="pa-muted" style={{ margin: '14px 0 0', fontWeight: 400 }}>{t.description}</p>
              )}
              <div style={{ marginTop: 'auto', paddingTop: 18, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span className="pill">
                  <CodeIcon size={12} />
                  <span style={{ marginLeft: 6 }}>{handlerName(t.handlerKey)}</span>
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="pa-notice" style={{ marginTop: 24 }}>
        <InfoIcon />
        Editing a type changes behaviour for every tenant on it at once. Tenant-specific facts are
        edited on each tenant's own page.
      </div>
    </div>
  );
}
