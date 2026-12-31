import React, { useEffect, useState } from 'react';
import {
  AlertIcon,
  CardHead,
  CheckIcon,
  CodeIcon,
  CopyIcon,
  KeyIcon,
  Loading,
  PageHeader,
  RefreshIcon,
} from '@residual/ui';
import { ApiError } from '@residual/api-client';
import type { WidgetEmbed } from '@residual/api-client';
import { api } from '../../api';

export default function WidgetPage() {
  const [embed, setEmbed] = useState<WidgetEmbed | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rotating, setRotating] = useState(false);
  const [copied, setCopied] = useState(false);

  const load = () =>
    api
      .getWidgetEmbed()
      .then(setEmbed)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load'));

  useEffect(() => {
    load();
  }, []);

  const rotate = async () => {
    if (
      !confirm(
        'Rotate the widget key? The current embed on your website will stop working until you update it with the new one.',
      )
    )
      return;
    setRotating(true);
    try {
      await api.rotateWidgetKey();
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to rotate');
    } finally {
      setRotating(false);
    }
  };

  const copy = async () => {
    if (!embed) return;
    await navigator.clipboard.writeText(embed.scriptTag);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (error) return <p className="error-text">{error}</p>;
  if (!embed) return <Loading />;

  return (
    <div>
      <PageHeader
        eyebrow="Assistant"
        title="Website widget"
        description="Add your assistant to your website with one line of code."
      />

      <div className="card flush">
        <CardHead
          brand
          icon={CodeIcon}
          title="Embed code"
          description="Paste this on your website wherever the chat assistant should appear"
          actions={
            <button className="on-brand sm" onClick={copy}>
              {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          }
        />
        <div className="pa-card-body">
          <pre className="pa-pre">{embed.scriptTag}</pre>
          <div className="pa-kv" style={{ marginTop: 12 }}>
            <span>Widget key</span>
            <span style={{ fontFamily: 'ui-monospace, Menlo, monospace', fontSize: 13 }}>{embed.widgetKey}</span>
          </div>
        </div>
      </div>

      <div className="card flush pa-danger">
        <CardHead icon={KeyIcon} title="Rotate widget key" description="Use this if your key has leaked or you're moving sites" />
        <div className="pa-card-body">
          <div className="pa-notice warn">
            <AlertIcon />
            Rotating the key stops the current embed working immediately. You'll need to replace the
            code on your website with the new snippet above.
          </div>
          <button className="danger" onClick={rotate} disabled={rotating}>
            <RefreshIcon />
            {rotating ? 'Rotating…' : 'Rotate widget key'}
          </button>
        </div>
      </div>
    </div>
  );
}
