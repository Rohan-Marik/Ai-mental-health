'use client';

import type { HelplineRecord, ResourceItem } from '@mindwell/contracts';
import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function AdminPage() {
  const [data, setData] = useState<{
    resources: ResourceItem[];
    helplines: HelplineRecord[];
    audit_logs: Array<{ audit_id: string; actor_id: string; action: string; target_id: string; details: string; created_at: string }>;
    safety_events_count: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    api
      .getAdminOverview()
      .then((res) => {
        setData(res);
        setError(null);
      })
      .catch((e) => setError((e as Error).message));
  };

  useEffect(() => {
    load();
  }, []);

  if (error) {
    return (
      <section className="card-white">
        <h1 style={{ marginTop: 0 }}>Clinical Reviewer &amp; Admin Console</h1>
        <div className="banner-safety">
          {error} Sign in with an email containing <code>kavita</code> or <code>admin</code> in
          Onboarding to preview the Clinical Governance Console.
        </div>
      </section>
    );
  }

  if (!data) return <p>Loading Clinical CMS...</p>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <section className="card-white">
        <span className="badge">Clinical Governance &amp; Audit</span>
        <h1 style={{ fontSize: '1.6rem', margin: '10px 0 6px' }}>
          MindWell Clinical CMS &amp; Helpline Verification Desk
        </h1>
        <p style={{ margin: 0, color: 'var(--ink-muted)' }}>
          Categorical safety events recorded (zero raw text): <strong>{data.safety_events_count}</strong>
        </p>
      </section>

      <section className="card">
        <h2 style={{ fontSize: '1.15rem', marginTop: 0 }}>Helpline Verification Desk (30-Day SLA)</h2>
        <div style={{ display: 'grid', gap: 10 }}>
          {data.helplines.map((h) => (
            <div
              key={h.helpline_id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
                background: '#FFFFFF',
                padding: 12,
                borderRadius: 8,
                border: '1px solid var(--border)',
              }}
            >
              <div>
                <strong>{h.service_name}</strong> ({h.numbers.join(', ')})
                <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                  Last verified: {new Date(h.verified_at).toLocaleString('en-IN')}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={async () => {
                  await api.verifyHelpline(h.helpline_id);
                  load();
                }}
              >
                Re-Verify Now
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <h2 style={{ fontSize: '1.15rem', marginTop: 0 }}>Resources &amp; Basic Remedies Catalogue</h2>
        <div style={{ display: 'grid', gap: 10 }}>
          {data.resources.map((r) => (
            <div
              key={r.content_id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
                background: '#FFFFFF',
                padding: 12,
                borderRadius: 8,
                border: '1px solid var(--border)',
              }}
            >
              <div>
                <strong>{r.title}</strong> <span className="badge">{r.status}</span>
                <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                  v{r.version} • Reviewed {r.reviewed_at}
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={async () => {
                    await api.reviewResource(
                      r.content_id,
                      r.status === 'published' ? 'in_review' : 'published',
                    );
                    load();
                  }}
                >
                  {r.status === 'published' ? 'Move to In-Review' : 'Publish'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="card-white">
        <h2 style={{ fontSize: '1.15rem', marginTop: 0 }}>Append-Only Audit Log</h2>
        <div style={{ display: 'grid', gap: 8 }}>
          {data.audit_logs.map((log) => (
            <div key={log.audit_id} style={{ fontSize: '0.88rem', borderBottom: '1px solid var(--border)', paddingBottom: 6 }}>
              <strong>{log.action}</strong> on <code>{log.target_id}</code> — {log.details} ({new Date(log.created_at).toLocaleString('en-IN')})
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
