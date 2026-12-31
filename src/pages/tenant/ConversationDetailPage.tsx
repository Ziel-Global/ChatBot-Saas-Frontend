import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeftIcon, BotIcon, CardHead, Loading, MessagesIcon, TrashIcon, UserIcon } from '@residual/ui';
import { ApiError } from '@residual/api-client';
import type { ConversationWithMessages } from '@residual/api-client';
import { api } from '../../api';

export default function ConversationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [conversation, setConversation] = useState<ConversationWithMessages | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    api
      .getConversation(id)
      .then(setConversation)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load'));
  }, [id]);

  const handleDelete = async () => {
    if (!conversation) return;
    if (!confirm('Delete this conversation? This cannot be undone.')) return;
    await api.deleteConversation(conversation.sessionId);
    navigate('/admin/conversations');
  };

  if (error) return <p className="error-text">{error}</p>;
  if (!conversation) return <Loading />;

  return (
    <div>
      <Link to="/admin/conversations" className="pa-back">
        <ArrowLeftIcon /> All conversations
      </Link>

      <section className="pa-hero pa-grid-texture">
        <div className="pa-hero-row">
          <div className="pa-hero-id">
            <span className="pa-initials">
              <UserIcon size={22} />
            </span>
            <div style={{ minWidth: 0 }}>
              <p className="pa-eyebrow">Conversation</p>
              <h1>Visitor {conversation.sessionId.slice(0, 8)}</h1>
              <div className="pa-hero-meta">
                <span style={{ textTransform: conversation.surface === 'crm' ? 'uppercase' : 'capitalize' }}>{conversation.surface}</span>
                {conversation.page && <span>{conversation.page}</span>}
                <span>{conversation.messageCount} messages</span>
                <span>Started {new Date(conversation.createdAt).toLocaleString()}</span>
              </div>
            </div>
          </div>
          <button className="on-brand" onClick={handleDelete} style={{ color: '#be123c' }}>
            <TrashIcon /> Delete conversation
          </button>
        </div>
      </section>

      <div className="card flush">
        <CardHead
          icon={MessagesIcon}
          title="Transcript"
          description={<span style={{ fontFamily: 'ui-monospace, Menlo, monospace' }}>{conversation.sessionId}</span>}
        />
        <div className="pa-chat">
          {conversation.messages.length === 0 ? (
            <p className="pa-muted" style={{ margin: 0, textAlign: 'center' }}>No messages in this conversation.</p>
          ) : (
            conversation.messages.map((m) => (
              <div key={m.id} className={`pa-msg ${m.role}`}>
                <span className="pa-msg-avatar">{m.role === 'user' ? <UserIcon /> : <BotIcon />}</span>
                <div style={{ minWidth: 0 }}>
                  <div className="pa-msg-bubble">{m.content}</div>
                  <div className="pa-msg-meta">
                    {m.role === 'user' ? 'Visitor' : 'Assistant'} · {new Date(m.createdAt).toLocaleString()}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
