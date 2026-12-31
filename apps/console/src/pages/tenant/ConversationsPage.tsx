import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRightIcon,
  CardHead,
  ClockIcon,
  GlobeIcon,
  MessagesIcon,
  Metric,
  PageHeader,
  Table,
  UserIcon,
  timeAgo,
} from '@residual/ui';
import { ApiError } from '@residual/api-client';
import type { Conversation, Surface } from '@residual/api-client';
import { api } from '../../api';

const SURFACES: (Surface | 'all')[] = ['all', 'website', 'app', 'crm'];
const SURFACE_LABEL: Record<Surface | 'all', string> = { all: 'All', website: 'Website', app: 'App', crm: 'CRM' };

export default function ConversationsPage() {
  const navigate = useNavigate();
  const [conversations, setConversations] = useState<Conversation[] | null>(null);
  const [surface, setSurface] = useState<Surface | 'all'>('all');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .listConversations()
      .then(setConversations)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load'));
  }, []);

  const list = conversations ?? [];
  const visible = useMemo(
    () => (surface === 'all' ? list : list.filter((c) => c.surface === surface)),
    [list, surface],
  );
  const dayAgo = Date.now() - 24 * 60 * 60 * 1000;
  const today = list.filter((c) => new Date(c.lastMessageAt).getTime() > dayAgo).length;
  const messages = list.reduce((sum, c) => sum + c.messageCount, 0);
  const avg = list.length ? (messages / list.length).toFixed(1) : '—';

  return (
    <div>
      <PageHeader
        eyebrow="Inbox"
        title="Conversations"
        description="Every chat your assistant has had with visitors. Open one to read the full transcript."
      />

      {error && <p className="error-text">{error}</p>}

      <section className="stat-grid">
        <Metric featured icon={MessagesIcon} label="Conversations" value={conversations ? list.length.toLocaleString() : '—'} hint="All-time" />
        <Metric icon={ClockIcon} label="Last 24 hours" value={conversations ? today : '—'} hint="Active conversations" />
        <Metric icon={UserIcon} label="Messages" value={conversations ? messages.toLocaleString() : '—'} hint="Across all conversations" />
        <Metric icon={GlobeIcon} label="Avg. length" value={avg} hint="Messages per conversation" />
      </section>

      <div className="card flush">
        <CardHead
          icon={MessagesIcon}
          title="Recent conversations"
          description="Newest first"
          actions={
            <div className="pa-seg">
              {SURFACES.map((s) => (
                <button key={s} type="button" className={surface === s ? 'on' : undefined} onClick={() => setSurface(s)}>
                  {SURFACE_LABEL[s]}
                  <span className="pa-seg-count">
                    {s === 'all' ? list.length : list.filter((c) => c.surface === s).length}
                  </span>
                </button>
              ))}
            </div>
          }
        />
        {conversations === null ? (
          <p className="pa-muted" style={{ padding: 48, margin: 0, textAlign: 'center' }}>Loading…</p>
        ) : (
          <Table
            emptyText="No conversations yet — they'll appear here as visitors chat with your assistant."
            columns={[
              {
                key: 'sessionId',
                header: 'Visitor session',
                render: (c) => (
                  <div className="pa-cell-main">
                    <span className="pa-initials">
                      <UserIcon />
                    </span>
                    <span>
                      <div className="pa-cell-title">Visitor {c.sessionId.slice(0, 8)}</div>
                      <div className="pa-cell-sub">{c.sessionId}</div>
                    </span>
                  </div>
                ),
              },
              {
                key: 'surface',
                header: 'Surface',
                render: (c) => <span className="pill">{SURFACE_LABEL[c.surface]}</span>,
              },
              {
                key: 'page',
                header: 'Page',
                render: (c) => <span className="pa-muted">{c.page ?? '—'}</span>,
              },
              {
                key: 'messages',
                header: 'Messages',
                render: (c) => <span className="pa-num" style={{ fontWeight: 600 }}>{c.messageCount}</span>,
              },
              {
                key: 'lastMessage',
                header: 'Last message',
                render: (c) => (
                  <span title={new Date(c.lastMessageAt).toLocaleString()} className="pa-muted">
                    {timeAgo(c.lastMessageAt)}
                  </span>
                ),
              },
              {
                key: 'open',
                header: '',
                render: () => (
                  <span style={{ color: '#94a3b8', display: 'flex', justifyContent: 'flex-end' }}>
                    <ArrowUpRightIcon />
                  </span>
                ),
              },
            ]}
            rows={visible}
            rowKey={(c) => c.id}
            onRowClick={(c) => navigate(`/admin/conversations/${c.id}`)}
          />
        )}
      </div>
    </div>
  );
}
