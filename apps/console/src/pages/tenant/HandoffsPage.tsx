import React, { useEffect, useState } from 'react';
import {
  AlertIcon,
  Badge,
  CardHead,
  ClockIcon,
  HandshakeIcon,
  Initials,
  Metric,
  PageHeader,
  Table,
  timeAgo,
} from '@residual/ui';
import { ApiError } from '@residual/api-client';
import type { Handoff } from '@residual/api-client';
import { api } from '../../api';

export default function HandoffsPage() {
  const [handoffs, setHandoffs] = useState<Handoff[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .listHandoffs()
      .then(setHandoffs)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load'));
  }, []);

  const list = handoffs ?? [];
  const urgent = list.filter((h) => h.urgency === 'urgent').length;
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const thisWeek = list.filter((h) => new Date(h.createdAt).getTime() > weekAgo).length;

  return (
    <div>
      <PageHeader
        eyebrow="Inbox"
        title="Hand-offs"
        description="Visitors who asked to speak to a person. Follow up while they're still warm."
      />

      {error && <p className="error-text">{error}</p>}

      <section className="stat-grid">
        <Metric featured icon={HandshakeIcon} label="Hand-offs" value={handoffs ? list.length : '—'} hint="All-time" />
        <Metric icon={AlertIcon} label="Urgent" value={handoffs ? urgent : '—'} hint="Flagged by the assistant" />
        <Metric icon={ClockIcon} label="This week" value={handoffs ? thisWeek : '—'} hint="Last 7 days" />
      </section>

      <div className="card flush">
        <CardHead icon={HandshakeIcon} title="Requests" description="Newest first" />
        {handoffs === null ? (
          <p className="pa-muted" style={{ padding: 48, margin: 0, textAlign: 'center' }}>Loading…</p>
        ) : (
          <Table
            emptyText="No hand-offs yet — when a visitor asks for a person, they'll show up here."
            columns={[
              {
                key: 'name',
                header: 'Visitor',
                render: (h) => (
                  <div className="pa-cell-main">
                    <Initials name={h.name} />
                    <span>
                      <div className="pa-cell-title">{h.name}</div>
                      <div className="pa-cell-sub">{h.contactMethod}</div>
                    </span>
                  </div>
                ),
              },
              {
                key: 'summary',
                header: 'Summary',
                render: (h) => (
                  <div className="pa-muted" style={{ maxWidth: 420, whiteSpace: 'normal', fontSize: 13 }}>
                    {h.summary}
                  </div>
                ),
              },
              {
                key: 'urgency',
                header: 'Urgency',
                render: (h) => <Badge tone={h.urgency}>{h.urgency}</Badge>,
              },
              {
                key: 'surface',
                header: 'From',
                render: (h) =>
                  h.conversation ? (
                    <span className="pill" style={{ textTransform: h.conversation.surface === 'crm' ? 'uppercase' : 'capitalize' }}>{h.conversation.surface}</span>
                  ) : (
                    '—'
                  ),
              },
              {
                key: 'createdAt',
                header: 'Received',
                render: (h) => (
                  <span className="pa-muted" title={new Date(h.createdAt).toLocaleString()}>
                    {timeAgo(h.createdAt)}
                  </span>
                ),
              },
            ]}
            rows={list}
            rowKey={(h) => h.id}
          />
        )}
      </div>
    </div>
  );
}
