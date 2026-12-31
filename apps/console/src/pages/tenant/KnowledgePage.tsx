import React, { useEffect, useState } from 'react';
import {
  BookIcon,
  CardHead,
  FileTextIcon,
  PageHeader,
  PencilIcon,
  PlusIcon,
  Table,
  TrashIcon,
  timeAgo,
} from '@residual/ui';
import { ApiError } from '@residual/api-client';
import type { KnowledgeDocument } from '@residual/api-client';
import { api } from '../../api';

export default function KnowledgePage() {
  const [docs, setDocs] = useState<KnowledgeDocument[] | null>(null);
  const [editing, setEditing] = useState<{
    slug: string;
    title: string;
    content: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () =>
    api
      .listKnowledge()
      .then(setDocs)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load'));

  useEffect(() => {
    load();
  }, []);

  const save = async (slug: string, title: string, content: string) => {
    if (!slug.trim()) {
      setError('Slug is required');
      return;
    }
    setSaving(true);
    try {
      await api.upsertKnowledge(slug.trim(), title, content);
      setEditing(null);
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (slug: string) => {
    if (!confirm(`Delete knowledge document "${slug}"?`)) return;
    await api.deleteKnowledge(slug);
    load();
  };

  return (
    <div>
      <PageHeader
        eyebrow="Assistant"
        title="Knowledge base"
        description="What your assistant knows about your business. It answers visitors from these documents."
        actions={
          !editing && (
            <button onClick={() => setEditing({ slug: '', title: '', content: '' })}>
              <PlusIcon /> New document
            </button>
          )
        }
      />

      {error && <p className="error-text">{error}</p>}

      {editing && (
        <div className="card flush">
          <CardHead
            brand
            icon={editing.slug ? PencilIcon : PlusIcon}
            title={editing.slug ? `Edit “${editing.title || editing.slug}”` : 'New document'}
            description="Plain text works best — write it the way you'd explain it to a new colleague"
          />
          <div className="pa-card-body">
            <KnowledgeEditor
              key={editing.slug || 'new'}
              doc={editing}
              saving={saving}
              onCancel={() => setEditing(null)}
              onSave={save}
            />
          </div>
        </div>
      )}

      <div className="card flush">
        <CardHead icon={BookIcon} title="Documents" description={`${docs?.length ?? 0} in your knowledge base`} />
        {docs === null ? (
          <p className="pa-muted" style={{ padding: 48, margin: 0, textAlign: 'center' }}>Loading…</p>
        ) : (
          <Table
            emptyText="No documents yet — add your services, pricing approach and FAQs."
            columns={[
              {
                key: 'title',
                header: 'Document',
                render: (d) => (
                  <div className="pa-cell-main">
                    <span className="pa-icon-tile">
                      <FileTextIcon />
                    </span>
                    <span>
                      <div className="pa-cell-title">{d.title || d.slug}</div>
                      <div className="pa-cell-sub">{d.slug}</div>
                    </span>
                  </div>
                ),
              },
              {
                key: 'size',
                header: 'Length',
                render: (d) => (
                  <span className="pa-muted pa-num">
                    {d.content.trim().split(/\s+/).filter(Boolean).length.toLocaleString()} words
                  </span>
                ),
              },
              {
                key: 'updated',
                header: 'Updated',
                render: (d) => (
                  <span className="pa-muted" title={new Date(d.updatedAt).toLocaleString()}>
                    {timeAgo(d.updatedAt)}
                  </span>
                ),
              },
              {
                key: 'actions',
                header: '',
                render: (d) => (
                  <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                    <button className="sm secondary" onClick={() => setEditing(d)}>
                      <PencilIcon size={14} /> Edit
                    </button>
                    <button className="sm danger" onClick={() => remove(d.slug)}>
                      <TrashIcon size={14} /> Delete
                    </button>
                  </div>
                ),
              },
            ]}
            rows={docs}
            rowKey={(d) => d.slug}
          />
        )}
      </div>
    </div>
  );
}

function KnowledgeEditor({
  doc,
  saving,
  onCancel,
  onSave,
}: {
  doc: { slug: string; title: string; content: string };
  saving: boolean;
  onCancel: () => void;
  onSave: (slug: string, title: string, content: string) => void;
}) {
  const [slug, setSlug] = useState(doc.slug);
  const [title, setTitle] = useState(doc.title);
  const [content, setContent] = useState(doc.content);
  const isNew = !doc.slug;

  return (
    <div className="form-grid">
      <div className="pa-form-cols">
        <div>
          <label style={{ marginTop: 0 }}>Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Renovation services" />
        </div>
        <div>
          <label style={{ marginTop: 0 }}>Slug</label>
          <input
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            disabled={!isNew}
            placeholder="e.g. renovation-services"
          />
        </div>
      </div>
      <label>Content</label>
      <textarea rows={14} value={content} onChange={(e) => setContent(e.target.value)} />
      <div className="pa-form-foot">
        <button onClick={() => onSave(slug, title, content)} disabled={saving}>
          {saving ? 'Saving…' : 'Save document'}
        </button>
        <button className="secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
