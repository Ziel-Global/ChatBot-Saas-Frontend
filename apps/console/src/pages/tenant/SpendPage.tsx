import React, { useEffect, useState } from 'react';
import {
  CardHead,
  ChartIcon,
  ClockIcon,
  Loading,
  MessagesIcon,
  Metric,
  PageHeader,
  WalletIcon,
  usd,
} from '@residual/ui';
import { ApiError } from '@residual/api-client';
import type { SpendSummary } from '@residual/api-client';
import { api } from '../../api';

export default function SpendPage() {
  const [spend, setSpend] = useState<SpendSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getSpend()
      .then(setSpend)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load'));
  }, []);

  if (error) return <p className="error-text">{error}</p>;
  if (!spend) return <Loading />;

  const pct = Math.max(0, Math.min(100, spend.month.percentUsed));
  const barColor = pct >= 90 ? '#e11d48' : pct >= 70 ? '#d97706' : undefined;
  const remaining = Math.max(0, spend.month.limitUsd - spend.month.costUsd);

  return (
    <div>
      <PageHeader
        eyebrow="Billing"
        title="Spend"
        description="What your assistant has cost in AI model usage, against your monthly limit."
      />

      <section className="stat-grid">
        <Metric featured icon={WalletIcon} label="Spent this month" value={usd(spend.month.costUsd)} hint={`${usd(remaining)} remaining`} />
        <Metric icon={ChartIcon} label="Monthly limit" value={usd(spend.month.limitUsd)} hint={`${spend.month.percentUsed.toFixed(1)}% used`} />
        <Metric icon={MessagesIcon} label="Messages this month" value={spend.month.messageCount.toLocaleString()} hint="Assistant replies" />
      </section>

      <div className="card flush">
        <CardHead icon={ChartIcon} title="Monthly allowance" description="Resets at the start of each month" />
        <div className="pa-card-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
            <span style={{ fontSize: 28, fontWeight: 650, letterSpacing: '-0.02em' }}>
              {spend.month.percentUsed.toFixed(1)}%
            </span>
            <span className="pa-muted">
              {usd(spend.month.costUsd)} of {usd(spend.month.limitUsd)}
            </span>
          </div>
          <div className="pa-bar" style={{ height: 12 }}>
            <div style={{ width: `${pct}%`, background: barColor }} />
          </div>
          {pct >= 80 && (
            <div className="pa-notice warn" style={{ marginTop: 20, marginBottom: 0 }}>
              <ClockIcon />
              You're close to this month's limit. Once it's reached, the assistant pauses until the
              next month or until your limit is raised.
            </div>
          )}
        </div>
      </div>

      <div className="card flush">
        <CardHead icon={ClockIcon} title="Today" description="Usage since midnight" />
        <div className="pa-card-body" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16 }}>
          {[
            ['Messages', spend.today.messageCount.toLocaleString()],
            ['Input tokens', spend.today.inputTokens.toLocaleString()],
            ['Output tokens', spend.today.outputTokens.toLocaleString()],
            ['Cost', usd(spend.today.costUsd)],
          ].map(([label, value]) => (
            <div key={label} style={{ padding: 16, borderRadius: 14, background: 'var(--bg)' }}>
              <div className="pa-metric-label">{label}</div>
              <div style={{ marginTop: 8, fontSize: 22, fontWeight: 650 }} className="pa-num">{value}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
