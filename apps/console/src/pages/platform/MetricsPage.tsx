import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Table,
  Badge,
  CardHead,
  Initials,
  Loading,
  Metric,
  PageHeader,
  usd,
  BuildingIcon,
  ChartIcon,
  MessagesIcon,
  PauseIcon,
  ShieldIcon,
  WalletIcon,
} from '@residual/ui';
import { ApiError } from '@residual/api-client';
import type { PlatformMetrics } from '@residual/api-client';
import { api } from '../../api';

export default function MetricsPage() {
  const [metrics, setMetrics] = useState<PlatformMetrics | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getPlatformMetrics()
      .then(setMetrics)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load'));
  }, []);

  if (error) return <p className="error-text">{error}</p>;
  if (!metrics) return <Loading />;

  const rows = [...metrics.byTenant].sort((a, b) => b.spendThisMonthUsd - a.spendThisMonthUsd);
  const maxSpend = Math.max(...rows.map((r) => r.spendThisMonthUsd), 0);

  return (
    <div>
      <PageHeader
        eyebrow="Insights"
        title="Platform metrics"
        description="Conversation volume and model spend across every tenant this month."
      />

      <section className="stat-grid">
        <Metric featured icon={WalletIcon} label="Spend this month" value={usd(metrics.totalSpendThisMonthUsd)} hint="All tenants combined" />
        <Metric icon={MessagesIcon} label="Conversations" value={metrics.totalConversations.toLocaleString()} hint="All-time" />
        <Metric icon={BuildingIcon} label="Tenants" value={metrics.totalTenants} hint="On the platform" />
        <Metric icon={ShieldIcon} label="Active" value={metrics.activeTenants} hint="Serving traffic" />
        <Metric icon={PauseIcon} label="Suspended" value={metrics.suspendedTenants} hint="Paused by an admin" />
      </section>

      <div className="card flush">
        <CardHead icon={ChartIcon} title="By tenant" description="Sorted by spend this month" />
        <Table
          emptyText="No tenant activity yet."
          columns={[
            {
              key: 'name',
              header: 'Tenant',
              render: (t) => (
                <Link to={`/platform-admin/tenants/${t.id}`} className="pa-cell-main">
                  <Initials name={t.name} />
                  <span className="pa-cell-title">{t.name}</span>
                </Link>
              ),
            },
            {
              key: 'status',
              header: 'Status',
              render: (t) => <Badge tone={t.status}>{t.status}</Badge>,
            },
            {
              key: 'conv',
              header: 'Conversations',
              render: (t) => <span className="pa-num">{t.conversationCount.toLocaleString()}</span>,
            },
            {
              key: 'share',
              header: 'Share of spend',
              render: (t) => (
                <div className="pa-bar" style={{ minWidth: 160 }}>
                  <div style={{ width: `${maxSpend ? Math.max(2, (t.spendThisMonthUsd / maxSpend) * 100) : 0}%` }} />
                </div>
              ),
            },
            {
              key: 'spend',
              header: 'Spend (month)',
              render: (t) => <span className="pa-num" style={{ fontWeight: 600 }}>{usd(t.spendThisMonthUsd)}</span>,
            },
          ]}
          rows={rows}
          rowKey={(t) => t.id}
        />
      </div>
    </div>
  );
}
