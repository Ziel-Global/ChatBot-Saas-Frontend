import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  JsonSchemaForm,
  CardHead,
  Loading,
  AlertIcon,
  ArrowLeftIcon,
  BotIcon,
  CheckIcon,
  CodeIcon,
} from '@residual/ui';
import { ApiError } from '@residual/api-client';
import type { AssistantType, BotTypeHandlerInfo } from '@residual/api-client';
import { api } from '../../api';

// The system-prompt/config editor for an AssistantType. Every tenant running this type
// shares what gets saved here — see the warning banner below — so this is deliberately
// separate from a single tenant's own business-detail editing (TenantDetailPage), which
// only ever touches that one tenant's substitution values, never the shared config.
export default function TypeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [type, setType] = useState<AssistantType | null>(null);
  const [handlers, setHandlers] = useState<BotTypeHandlerInfo[]>([]);
  const [slug, setSlug] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [handlerKey, setHandlerKey] = useState('');
  const [config, setConfig] = useState<Record<string, unknown>>({});
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    if (!id) return;
    const [loadedType, loadedHandlers] = await Promise.all([
      api.getType(id),
      api.getBotTypeHandlers(),
    ]);
    setType(loadedType);
    setHandlers(loadedHandlers);
    setSlug(loadedType.slug);
    setName(loadedType.name);
    setDescription(loadedType.description ?? '');
    setHandlerKey(loadedType.handlerKey);
    setConfig(loadedType.config);
  };

  useEffect(() => {
    load().catch((err) =>
      setError(err instanceof ApiError ? err.message : 'Failed to load'),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const selectedHandler = handlers.find((h) => h.key === handlerKey);
  const handlerChanged = type ? handlerKey !== type.handlerKey : false;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;
    setSubmitting(true);
    setError(null);
    try {
      await api.updateType(id, {
        slug,
        name,
        description: description || undefined,
        handlerKey,
        config,
      });
      setSaved(true);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save');
    } finally {
      setSubmitting(false);
    }
  };

  if (error && !type) return <p className="error-text">{error}</p>;
  if (!type) return <Loading />;

  return (
    <div>
      <Link to="/platform-admin/types" className="pa-back">
        <ArrowLeftIcon /> All assistant types
      </Link>

      <section className="pa-hero pa-grid-texture">
        <div className="pa-hero-row">
          <div className="pa-hero-id">
            <span className="pa-initials">
              <BotIcon size={22} />
            </span>
            <div style={{ minWidth: 0 }}>
              <p className="pa-eyebrow">Assistant type</p>
              <h1>{name}</h1>
              <div className="pa-hero-meta">
                <span style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}>{slug}</span>
                <span>{selectedHandler?.name ?? handlerKey}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="pa-notice warn">
        <AlertIcon />
        <span>
          Every tenant running this type shares this configuration. Editing here changes behaviour
          for all of them at once — it does not affect any tenant's own business facts (name,
          website, industry wording), which are edited on that tenant's own page instead.
        </span>
      </div>

      <div className="card flush">
        <CardHead icon={CodeIcon} title="Configuration" description="Identity, bot type and its config" />
        <div className="pa-card-body">
          {error && <p className="error-text">{error}</p>}
          <form onSubmit={submit} className="form-grid" onChange={() => setSaved(false)}>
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
            {handlerChanged && (
              <p className="error-text" style={{ marginTop: 12 }}>
                Switching the bot type cleared the config below — every tenant on this type will
                need a config shaped for the new bot type before it can run correctly.
              </p>
            )}

            {selectedHandler && (
              <JsonSchemaForm
                schema={selectedHandler.configSchema}
                value={config}
                onChange={setConfig}
              />
            )}

            <div className="pa-form-foot">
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
    </div>
  );
}
