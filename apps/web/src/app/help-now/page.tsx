'use client';

import { useEffect, useState } from 'react';
import { SEED_HELPLINES } from '@mindwell/content';
import type { HelplineRecord } from '@mindwell/contracts';
import { api } from '@/lib/api';

export default function HelpNowPage() {
  const [helplines, setHelplines] = useState<HelplineRecord[]>(SEED_HELPLINES);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    api
      .listHelplines()
      .then((res) => setHelplines(res.helplines))
      .catch(() => {
        // Offline / API unreachable fallback uses cached SEED_HELPLINES
      });
  }, []);

  const handleCopy = (num: string) => {
    navigator.clipboard?.writeText(num).then(() => {
      setCopied(num);
      setTimeout(() => setCopied(null), 2000);
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <section className="card-white">
        <span className="badge">Public Directory • No Login Required</span>
        <h1 style={{ fontSize: '1.75rem', margin: '12px 0 8px' }}>
          Help Now — Verified India Support Contacts
        </h1>
        <p style={{ color: 'var(--ink-muted)', margin: 0 }}>
          Tapping a phone number opens your device&apos;s dialler directly. MindWell does not
          connect, record, or monitor calls, and does not provide live crisis monitoring.
        </p>
      </section>

      <div style={{ display: 'grid', gap: '16px' }}>
        {helplines.map((h) => (
          <article key={h.helpline_id} className="card">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 }}>
              <h2 style={{ fontSize: '1.15rem', margin: 0 }}>{h.service_name}</h2>
              <span className="badge badge-neutral">{h.hours}</span>
            </div>
            <p style={{ margin: '10px 0 6px' }}>{h.purpose}</p>
            <p style={{ margin: '0 0 14px', fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
              <strong>Scope:</strong> {h.audience_scope}
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
              {h.numbers.map((num) => {
                const telHref = `tel:${num.replace(/[^0-9+]/g, '')}`;
                return (
                  <div key={num} style={{ display: 'inline-flex', gap: 6 }}>
                    <a href={telHref} className="btn btn-primary tabular-nums">
                      Call {num}
                    </a>
                    <button
                      type="button"
                      className="btn btn-secondary tabular-nums"
                      onClick={() => handleCopy(num)}
                    >
                      {copied === num ? 'Copied' : `Copy ${num}`}
                    </button>
                  </div>
                );
              })}
            </div>

            <div style={{ marginTop: 12, fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
              Last verified: {new Date(h.verified_at).toLocaleDateString('en-IN')} •{' '}
              <a href={h.source_url} target="_blank" rel="noreferrer">
                Official Portal
              </a>
              {h.is_stale && (
                <span className="badge badge-amber" style={{ marginLeft: 8 }}>
                  Verification &gt; 30 days
                </span>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
