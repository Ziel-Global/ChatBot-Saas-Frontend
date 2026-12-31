import React from 'react';
import './styles.css';
// Ziel Core light theme — inert unless the app sets <html class="pa">.
import './ziel/theme.css';
import { BotIcon, LockIcon, RefreshIcon, SendIcon } from './ziel/icons';

export * from './ziel/icons';
export * from './ziel/pa';
export * from './ziel/shell';
export * from './ziel/login';
export * from './ziel/modal';

export function Card({ children }: { children: React.ReactNode }) {
  return <div className="card">{children}</div>;
}

export function StatTile({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="stat-tile">
      <div className="label">{label}</div>
      <div className="value">{value}</div>
    </div>
  );
}

export function Badge({
  tone,
  children,
}: {
  tone: 'active' | 'suspended' | 'urgent' | 'normal';
  children: React.ReactNode;
}) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

export function ProgressBar({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div className="progress-bar">
      <div className="fill" style={{ width: `${clamped}%` }} />
    </div>
  );
}

export interface Column<T> {
  header: string;
  render: (row: T) => React.ReactNode;
  key: string;
}

export function Table<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  emptyText = 'Nothing here yet.',
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  emptyText?: string;
}) {
  if (rows.length === 0) {
    return <p style={{ color: 'var(--text-dim)' }}>{emptyText}</p>;
  }
  return (
    <table className="data-table">
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c.key}>{c.header}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr
            key={rowKey(row)}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            style={onRowClick ? { cursor: 'pointer' } : undefined}
          >
            {columns.map((c) => (
              <td key={c.key}>{c.render(row)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function LoginForm({
  title,
  onSubmit,
  error,
  loading,
}: {
  title: string;
  onSubmit: (email: string, password: string) => void;
  error?: string | null;
  loading?: boolean;
}) {
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');

  return (
    <div className="login-wrap">
      <div className="card login-card">
        <h1 style={{ marginTop: 0 }}>{title}</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(email, password);
          }}
        >
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <div style={{ marginTop: 16 }}>
            <button type="submit" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </div>
          {error && <p className="error-text">{error}</p>}
        </form>
      </div>
    </div>
  );
}

// Renders one input per property of a JSON-Schema-ish object, so a new bot type with a
// totally different config shape needs zero frontend code changes — it just needs its
// handler's `configSchema` to describe itself. Deliberately simple: an internal admin tool,
// not a form library. Falls back to raw-JSON editing for anything it doesn't recognize, so
// an unexpected schema shape never breaks the page.
export interface JsonSchemaLike {
  type?: string;
  properties?: Record<string, JsonSchemaPropertyLike>;
  required?: string[];
}

export interface JsonSchemaPropertyLike {
  type?: string;
  description?: string;
  minLength?: number;
  maxLength?: number;
  items?: { type?: string };
}

export function JsonSchemaForm({
  schema,
  value,
  onChange,
}: {
  schema: JsonSchemaLike;
  value: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
}) {
  const properties = schema.properties ?? {};
  const required = new Set(schema.required ?? []);

  const setField = (key: string, fieldValue: unknown) => {
    onChange({ ...value, [key]: fieldValue });
  };

  return (
    <>
      {Object.entries(properties).map(([key, prop]) => {
        const isRequired = required.has(key);
        const current = value[key];
        const labelText = `${key}${isRequired ? ' *' : ''}`;

        if (prop.type === 'boolean') {
          return (
            <React.Fragment key={key}>
              <label>{labelText}</label>
              <input
                type="checkbox"
                checked={Boolean(current)}
                onChange={(e) => setField(key, e.target.checked)}
              />
              {prop.description && <p className="field-hint">{prop.description}</p>}
            </React.Fragment>
          );
        }

        if (prop.type === 'number' || prop.type === 'integer') {
          return (
            <React.Fragment key={key}>
              <label>{labelText}</label>
              <input
                type="number"
                value={typeof current === 'number' ? current : ''}
                required={isRequired}
                onChange={(e) =>
                  setField(
                    key,
                    e.target.value === '' ? undefined : Number(e.target.value),
                  )
                }
              />
              {prop.description && <p className="field-hint">{prop.description}</p>}
            </React.Fragment>
          );
        }

        if (prop.type === 'array' && prop.items?.type === 'string') {
          const arr = Array.isArray(current) ? (current as string[]) : [];
          return (
            <React.Fragment key={key}>
              <label>{labelText} (comma-separated)</label>
              <input
                type="text"
                value={arr.join(', ')}
                onChange={(e) =>
                  setField(
                    key,
                    e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  )
                }
              />
              {prop.description && <p className="field-hint">{prop.description}</p>}
            </React.Fragment>
          );
        }

        if (prop.type === 'string' || prop.type === undefined) {
          return (
            <React.Fragment key={key}>
              <label>{labelText}</label>
              <textarea
                rows={5}
                value={typeof current === 'string' ? current : ''}
                required={isRequired}
                minLength={prop.minLength}
                maxLength={prop.maxLength}
                onChange={(e) => setField(key, e.target.value)}
              />
              {prop.description && <p className="field-hint">{prop.description}</p>}
            </React.Fragment>
          );
        }

        // Unrecognized shape — fall back to raw JSON so the form never breaks.
        return (
          <React.Fragment key={key}>
            <label>{labelText} (raw JSON)</label>
            <textarea
              rows={4}
              defaultValue={JSON.stringify(current ?? null, null, 2)}
              onBlur={(e) => {
                try {
                  setField(key, JSON.parse(e.target.value));
                } catch {
                  // leave the field as typed; invalid JSON just won't update the value
                }
              }}
            />
            {prop.description && <p className="field-hint">{prop.description}</p>}
          </React.Fragment>
        );
      })}
    </>
  );
}

export function TopNav({
  brand,
  links,
  onLogout,
}: {
  brand: string;
  links: { to: string; label: string; active: boolean }[];
  onLogout: () => void;
}) {
  return (
    <nav className="topnav">
      <span className="brand">{brand}</span>
      {links.map((l) => (
        <a key={l.to} href={l.to} className={l.active ? 'active' : ''}>
          {l.label}
        </a>
      ))}
      <span className="spacer" />
      <button className="secondary" onClick={onLogout}>
        Logout
      </button>
    </nav>
  );
}

interface ChatTesterMessage {
  role: 'user' | 'assistant';
  text: string;
  at: Date;
}

const CHAT_SUGGESTIONS = ['What do you do?', 'How does pricing work?', 'Can I speak to a person?'];

const chatTime = (d: Date) => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

interface WidgetConfig {
  businessName: string;
  openingLine: string;
  suspended: boolean;
}

function randomId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

// An entry the "Test as" dropdown can offer — "website" (no auth, the default) isn't one
// of these, it's what's active when no identity is selected. Each real identity hits the
// app/CRM surface's own endpoint instead of the public /chat one, with a token fetched
// fresh when selected (never cached/hardcoded in frontend code).
export interface ChatTesterIdentity {
  key: string;
  label: string;
  surfacePath: 'app' | 'crm';
  fetchToken: () => Promise<string>;
  // Only meaningful for the CRM surface, which needs to know which lead is being asked
  // about.
  leadId?: string;
}

// Live-chats with a tenant's real bot through the exact same public endpoints the real
// embedded widget (backend/public/widget.js) uses — not a mock, so what an admin sees here
// is exactly what a real visitor would get. Deliberately disposable: a fresh session id per
// mount, nothing persisted, so reopening this view always starts a clean conversation.
//
// `testIdentities`, when given, adds a dropdown for testing the app/CRM surfaces as a real
// (throwaway test) owner or staff member instead of as an anonymous website visitor — see
// ChatTesterIdentity above. Omit it and this behaves exactly as before.
export function ChatTester({
  apiBase,
  widgetKey,
  testIdentities,
}: {
  apiBase: string;
  widgetKey: string;
  testIdentities?: ChatTesterIdentity[];
}) {
  const [config, setConfig] = React.useState<WidgetConfig | null>(null);
  const [configError, setConfigError] = React.useState<string | null>(null);
  const [messages, setMessages] = React.useState<ChatTesterMessage[]>([]);
  const [input, setInput] = React.useState('');
  const [sending, setSending] = React.useState(false);
  const [sendError, setSendError] = React.useState<string | null>(null);
  const [activeIdentityKey, setActiveIdentityKey] = React.useState<string | null>(null);
  const [activeToken, setActiveToken] = React.useState<string | null>(null);
  const [identityError, setIdentityError] = React.useState<string | null>(null);
  const [switchingIdentity, setSwitchingIdentity] = React.useState(false);
  const sessionIdRef = React.useRef(randomId());
  const listRef = React.useRef<HTMLDivElement>(null);

  const activeIdentity = testIdentities?.find((i) => i.key === activeIdentityKey);

  const selectIdentity = async (key: string) => {
    setMessages([]);
    setSendError(null);
    setIdentityError(null);
    sessionIdRef.current = randomId();
    if (key === '') {
      setActiveIdentityKey(null);
      setActiveToken(null);
      return;
    }
    const identity = testIdentities?.find((i) => i.key === key);
    if (!identity) return;
    setSwitchingIdentity(true);
    try {
      const token = await identity.fetchToken();
      setActiveIdentityKey(key);
      setActiveToken(token);
    } catch {
      setIdentityError(`Couldn't sign in as "${identity.label}".`);
      setActiveIdentityKey(null);
      setActiveToken(null);
    } finally {
      setSwitchingIdentity(false);
    }
  };

  React.useEffect(() => {
    setConfig(null);
    setConfigError(null);
    setMessages([]);
    sessionIdRef.current = randomId();
    fetch(`${apiBase}/widget/${widgetKey}/config`)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load bot config');
        return res.json() as Promise<WidgetConfig>;
      })
      .then(setConfig)
      .catch(() => setConfigError("Couldn't load this bot's configuration."));
  }, [apiBase, widgetKey]);

  React.useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages]);

  const restart = () => {
    setMessages([]);
    setSendError(null);
    sessionIdRef.current = randomId();
  };

  const send = async (override?: string) => {
    const text = (override ?? input).trim();
    if (!text || sending) return;
    setSendError(null);
    setInput('');
    setMessages((m) => [...m, { role: 'user', text, at: new Date() }]);
    const assistantIndex = messages.length + 1;
    setMessages((m) => [...m, { role: 'assistant', text: '', at: new Date() }]);
    setSending(true);

    // Testing as a real owner/staff identity: the app/CRM surfaces are plain
    // request/response (server-to-server, no streamed-typing need), so there's no SSE
    // parsing here — just set the reply once it arrives.
    if (activeIdentity && activeToken) {
      try {
        const res = await fetch(
          `${apiBase}/${activeIdentity.surfacePath}/${widgetKey}/message`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${activeToken}`,
            },
            body: JSON.stringify({
              sessionId: sessionIdRef.current,
              message: text,
              ...(activeIdentity.leadId ? { leadId: activeIdentity.leadId } : {}),
            }),
          },
        );
        const data = (await res.json()) as { reply?: string; message?: string };
        if (!res.ok) {
          throw new Error(data.message ?? `Request failed (${res.status})`);
        }
        setMessages((m) => {
          const next = [...m];
          next[assistantIndex] = { ...next[assistantIndex], text: data.reply ?? '' };
          return next;
        });
      } catch (err) {
        setSendError(err instanceof Error ? err.message : 'Could not reach the bot.');
        setMessages((m) => m.slice(0, assistantIndex));
      } finally {
        setSending(false);
      }
      return;
    }

    try {
      const res = await fetch(`${apiBase}/chat/${widgetKey}/message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: sessionIdRef.current, surface: 'website', message: text }),
      });
      if (!res.ok || !res.body) throw new Error('Request failed');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let appended = false;

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const frames = buffer.split('\n\n');
        buffer = frames.pop() ?? '';
        for (const frame of frames) {
          let eventName = 'message';
          let dataLine = '';
          for (const line of frame.split('\n')) {
            if (line.startsWith('event: ')) eventName = line.slice(7);
            if (line.startsWith('data: ')) dataLine = line.slice(6);
          }
          if (!dataLine) continue;
          let data: { text?: string; message?: string };
          try {
            data = JSON.parse(dataLine) as typeof data;
          } catch {
            continue;
          }
          if (eventName === 'token' && data.text) {
            appended = true;
            setMessages((m) => {
              const next = [...m];
              next[assistantIndex] = { ...next[assistantIndex], text: next[assistantIndex].text + data.text };
              return next;
            });
          } else if (eventName === 'error') {
            setMessages((m) => {
              const next = [...m];
              next[assistantIndex] = {
                ...next[assistantIndex],
                text: data.message || 'Something went wrong. Please try again.',
              };
              return next;
            });
          }
        }
      }
      if (!appended) {
        // No token events arrived and no error event either — drop the empty placeholder
        // rather than leave a blank bubble.
        setMessages((m) => m.filter((_, i) => i !== assistantIndex || m[i].text));
      }
    } catch {
      setSendError('Could not reach the bot. Check the backend is running and try again.');
      setMessages((m) => m.slice(0, assistantIndex));
    } finally {
      setSending(false);
    }
  };

  if (configError) return <p className="error-text">{configError}</p>;
  if (!config) return <p className="pa-muted">Loading bot…</p>;

  if (config.suspended) {
    return (
      <div className="pa-notice warn">
        {config.businessName}'s assistant is temporarily unavailable right now (tenant
        suspended).
      </div>
    );
  }

  const lastIsPendingReply = sending && messages[messages.length - 1]?.text === '';

  return (
    <div className="chat-tester">
      {testIdentities && testIdentities.length > 0 && (
        <div className="chat-tester-identity-row">
          <label htmlFor="chat-tester-identity">Test as</label>
          <select
            id="chat-tester-identity"
            value={activeIdentityKey ?? ''}
            disabled={switchingIdentity || sending}
            onChange={(e) => selectIdentity(e.target.value)}
          >
            <option value="">Website visitor (no auth)</option>
            {testIdentities.map((i) => (
              <option key={i.key} value={i.key}>
                {i.label}
              </option>
            ))}
          </select>
          {switchingIdentity && <span className="pa-muted">Signing in…</span>}
          {identityError && <span className="error-text">{identityError}</span>}
        </div>
      )}
      <header className="chat-tester-head">
        <span className="chat-tester-avatar lg">
          <BotIcon size={18} />
          <i className="chat-tester-online" />
        </span>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="chat-tester-name">{config.businessName}</div>
          <div className="chat-tester-status">
            {sending ? 'Typing…' : 'Online · replies instantly'}
          </div>
        </div>
        <span className="chat-tester-session" title={sessionIdRef.current}>
          Session {sessionIdRef.current.slice(0, 8)}
        </span>
        <button type="button" className="chat-tester-restart" onClick={restart} disabled={sending} title="Start a fresh session">
          <RefreshIcon size={14} /> New chat
        </button>
      </header>

      <div className="chat-tester-log" ref={listRef}>
        <div className="chat-tester-day">Today</div>
        {messages.length === 0 && (
          <div className="chat-tester-row assistant">
            <span className="chat-tester-avatar">
              <BotIcon size={14} />
            </span>
            <div className="chat-tester-col">
              <div className="chat-tester-msg assistant">{config.openingLine}</div>
            </div>
          </div>
        )}
        {messages.map((m, i) => {
          const pending = m.role === 'assistant' && !m.text;
          return (
            <div key={i} className={`chat-tester-row ${m.role}`}>
              {m.role === 'assistant' && (
                <span className="chat-tester-avatar">
                  <BotIcon size={14} />
                </span>
              )}
              <div className="chat-tester-col">
                <div className={`chat-tester-msg ${m.role}`}>
                  {pending ? (
                    <span className="chat-tester-typing" aria-label="Assistant is typing">
                      <i />
                      <i />
                      <i />
                    </span>
                  ) : (
                    m.text
                  )}
                </div>
                {!pending && (
                  <div className="chat-tester-time">
                    {m.role === 'user' ? 'You' : config.businessName} · {chatTime(m.at)}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        {messages.length === 0 && (
          <div className="chat-tester-suggest">
            {CHAT_SUGGESTIONS.map((q) => (
              <button key={q} type="button" onClick={() => send(q)}>
                {q}
              </button>
            ))}
          </div>
        )}
      </div>

      {sendError && <div className="chat-tester-error">{sendError}</div>}

      <form
        className="chat-tester-form"
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={lastIsPendingReply ? `${config.businessName} is replying…` : 'Message the assistant…'}
          disabled={sending}
          autoComplete="off"
        />
        <button type="submit" className="chat-tester-send" disabled={sending || !input.trim()} aria-label="Send">
          <SendIcon size={16} />
        </button>
      </form>
      <div className="chat-tester-foot">
        <LockIcon size={12} /> Live endpoint — exactly what real users get. Test chats are saved to this tenant's conversations.
      </div>
    </div>
  );
}
