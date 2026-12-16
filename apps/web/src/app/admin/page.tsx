'use client';

import {
  SEED_HELPLINES,
  SEED_RESOURCES,
  SEED_TIMER_PRESETS,
} from '@mindwell/content';
import type { HelplineRecord, ResourceItem } from '@mindwell/contracts';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  api,
  getAuthToken,
  setAuthToken,
  type CmsOverviewResponse,
} from '@/lib/api';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

function computeIsStale(verifiedAt: string): boolean {
  const ts = new Date(verifiedAt).getTime();
  if (Number.isNaN(ts)) return true;
  return Date.now() - ts > THIRTY_DAYS_MS;
}

function buildSeedFallback(): CmsOverviewResponse {
  const helplines: HelplineRecord[] = SEED_HELPLINES.map((h) => ({
    ...h,
    is_stale: computeIsStale(h.verified_at),
  }));
  const resources = SEED_RESOURCES;
  const timer_presets = SEED_TIMER_PRESETS;
  return {
    resources,
    timer_presets,
    helplines,
    audit_logs: [
      {
        audit_id: 'aud_init_001',
        actor_id: 'dr_kavita_clin_01',
        action: 'CLINICAL_SIGN_OFF_BASELINE',
        target_id: 'catalogue_v1.2',
        details:
          'Initial v1.2 clinician-reviewed remedies, exercise timer presets, and India helplines published.',
        created_at: '2026-12-01T00:00:00Z',
      },
    ],
    safety_events_count: 0,
    governance_summary: {
      total_resources: resources.length,
      published_resources: resources.filter((r) => r.status === 'published').length,
      in_review_resources: resources.filter((r) => r.status === 'in_review').length,
      draft_or_expired_resources: resources.filter(
        (r) => r.status === 'draft' || r.status === 'expired',
      ).length,
      total_timers: timer_presets.length,
      published_timers: timer_presets.filter((t) => t.status === 'published').length,
      stale_helplines_count: helplines.filter((h) => h.is_stale).length,
      verification_sla_days: 30,
      policy_version: 'v1.2-2026-12-14',
      last_updated_at: '2026-12-01T00:00:00Z',
    },
  };
}

function daysSince(iso: string): number {
  const ms = Date.now() - new Date(iso).getTime();
  return Math.max(0, Math.floor(ms / (24 * 60 * 60 * 1000)));
}

export default function AdminPage() {
  const [data, setData] = useState<CmsOverviewResponse>(() => buildSeedFallback());
  const [sourceMode, setSourceMode] = useState<'loading' | 'admin' | 'public_live' | 'offline_seed'>(
    'loading',
  );
  const [role, setRole] = useState<'user' | 'reviewer' | 'admin' | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | ResourceItem['status']>('all');
  const [searchQ, setSearchQ] = useState('');
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Reviewer quick sign-in state
  const [showSignIn, setShowSignIn] = useState(false);
  const [reviewerEmail, setReviewerEmail] = useState('kavita@mindwell.in');
  const [otp, setOtp] = useState('123456');
  const [signingIn, setSigningIn] = useState(false);

  const load = useCallback(async () => {
    setActionError(null);
    const token = getAuthToken();

    if (token) {
      try {
        const me = await api.getMe();
        setRole(me.role);
        if (me.role === 'admin' || me.role === 'reviewer') {
          const adminRes = await api.getAdminOverview();
          setData(adminRes);
          setSourceMode('admin');
          return;
        }
      } catch {
        setRole(null);
      }
    } else {
      setRole(null);
    }

    try {
      const cmsRes = await api.getCmsOverview();
      setData(cmsRes);
      setSourceMode('public_live');
    } catch {
      setData(buildSeedFallback());
      setSourceMode('offline_seed');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleReviewerSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setActionError(null);
    setActionNotice(null);
    setSigningIn(true);
    try {
      const email = reviewerEmail.trim().toLowerCase();
      await api.requestOtp({ email, is_adult_confirmed: true, birth_year: 1990 });
      const verified = await api.verifyOtp({
        email,
        otp: otp.trim(),
        is_adult_confirmed: true,
        locale: 'en',
        consents: {
          essential_service: true,
          ai_reflection: true,
          push_reminders: false,
          privacy_safe_telemetry: false,
        },
      });
      setAuthToken(verified.access_token);
      setShowSignIn(false);
      setActionNotice(
        `Signed in with role "${verified.user.role}". ${
          verified.user.role === 'reviewer' || verified.user.role === 'admin'
            ? 'Clinical governance actions are now enabled.'
            : 'Use an email containing "kavita" or "admin" to enable clinical edit actions.'
        }`,
      );
      await load();
    } catch (err) {
      setActionError((err as Error).message || 'Could not sign in as Clinical Reviewer.');
    } finally {
      setSigningIn(false);
    }
  };

  const canEdit = role === 'admin' || role === 'reviewer';

  const summary = data.governance_summary ?? {
    total_resources: data.resources.length,
    published_resources: data.resources.filter((r) => r.status === 'published').length,
    in_review_resources: data.resources.filter((r) => r.status === 'in_review').length,
    draft_or_expired_resources: data.resources.filter(
      (r) => r.status === 'draft' || r.status === 'expired',
    ).length,
    total_timers: data.timer_presets.length,
    published_timers: data.timer_presets.filter((t) => t.status === 'published').length,
    stale_helplines_count: data.helplines.filter((h) => h.is_stale || computeIsStale(h.verified_at))
      .length,
    verification_sla_days: 30,
    policy_version: 'v1.2-2026-12-14',
    last_updated_at: data.audit_logs[0]?.created_at ?? new Date().toISOString(),
  };

  const filteredResources = data.resources.filter((r) => {
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (searchQ.trim()) {
      const q = searchQ.trim().toLowerCase();
      return (
        r.title.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.content_id.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <section className="card-white">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 12,
          }}
        >
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <span className="badge">Clinical Governance &amp; CMS Portal</span>
              <span className="badge badge-neutral">
                {sourceMode === 'admin'
                  ? 'Live Reviewer / Admin Mode'
                  : sourceMode === 'public_live'
                    ? 'Live Read-Only CMS View'
                    : sourceMode === 'offline_seed'
                      ? 'Offline Verified Snapshot'
                      : 'Syncing Live CMS...'}
              </span>
            </div>
            <h1 style={{ fontSize: '1.6rem', margin: '10px 0 6px' }}>
              MindWell Clinical CMS &amp; Helpline Verification Desk
            </h1>
            <p style={{ margin: 0, color: 'var(--ink-muted)' }}>
              Always-available clinical governance overview: verified India helplines (30-day SLA),
              clinician-reviewed basic remedies, exercise timer scripts, and append-only audit logs.
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void load()}
            >
              Refresh CMS Data
            </button>
            {!canEdit && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShowSignIn((v) => !v)}
              >
                {showSignIn ? 'Hide Reviewer Sign-In' : 'Reviewer Sign-In'}
              </button>
            )}
          </div>
        </div>

        {sourceMode === 'offline_seed' && (
          <div className="banner-disclosure" style={{ marginTop: 14 }}>
            <strong>Offline Snapshot Active:</strong> Could not reach the live API server right now,
            so MindWell is displaying the built-in clinician-reviewed baseline catalogue and verified
            helpline directory.
          </div>
        )}

        {!canEdit && sourceMode !== 'offline_seed' && (
          <div className="banner-disclosure" style={{ marginTop: 14 }}>
            <strong>Read-Only Governance Information:</strong> All verified helplines, clinical
            resources, timer scripts, and audit records are shown below. Sign in as a Clinical
            Reviewer (e.g., email containing <code>kavita</code> or <code>admin</code>) to verify
            helplines or change publication status.
          </div>
        )}

        {actionNotice && (
          <div className="banner-disclosure" role="status" style={{ marginTop: 12 }}>
            {actionNotice}
          </div>
        )}

        {actionError && (
          <div className="banner-safety" role="alert" style={{ marginTop: 12 }}>
            {actionError}
          </div>
        )}

        {showSignIn && !canEdit && (
          <form
            onSubmit={handleReviewerSignIn}
            className="card"
            style={{ marginTop: 14, display: 'grid', gap: 12 }}
          >
            <div>
              <strong>Clinical Reviewer / Admin Sign-In (Local OTP)</strong>
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'var(--ink-muted)' }}>
                Use an email containing <code>kavita</code> or <code>admin</code> with local OTP{' '}
                <code>123456</code> to unlock helpline re-verification and content review actions.
              </p>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: 10,
              }}
            >
              <input
                type="email"
                className="input"
                value={reviewerEmail}
                onChange={(e) => setReviewerEmail(e.target.value)}
                placeholder="kavita@mindwell.in"
                aria-label="Reviewer email"
                required
              />
              <input
                type="text"
                className="input tabular-nums"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="123456"
                aria-label="Verification OTP"
                required
              />
            </div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="submit" className="btn btn-primary" disabled={signingIn}>
                {signingIn ? 'Verifying...' : 'Sign In as Clinical Reviewer'}
              </button>
              <Link href="/help-now" className="btn btn-secondary">
                Open Help Now Directory
              </Link>
            </div>
          </form>
        )}
      </section>

      {/* Governance & Safety Summary Metrics */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: 14,
        }}
      >
        <div className="card">
          <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
            Published Remedies &amp; Guides
          </div>
          <div className="tabular-nums" style={{ fontSize: '1.55rem', fontWeight: 700, marginTop: 4 }}>
            {summary.published_resources} / {summary.total_resources}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 2 }}>
            {summary.in_review_resources} in review • {summary.draft_or_expired_resources} draft/expired
          </div>
        </div>

        <div className="card">
          <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
            Exercise Timer Presets
          </div>
          <div className="tabular-nums" style={{ fontSize: '1.55rem', fontWeight: 700, marginTop: 4 }}>
            {summary.published_timers} / {summary.total_timers}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 2 }}>
            Breathing, Yoga &amp; Grounding
          </div>
        </div>

        <div className="card">
          <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
            Helpline {summary.verification_sla_days}-Day SLA
          </div>
          <div className="tabular-nums" style={{ fontSize: '1.55rem', fontWeight: 700, marginTop: 4 }}>
            {summary.stale_helplines_count === 0
              ? 'All Current'
              : `${summary.stale_helplines_count} Due`}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 2 }}>
            {data.helplines.length} official India contacts tracked
          </div>
        </div>

        <div className="card">
          <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
            Safety Events (Zero Raw Text)
          </div>
          <div className="tabular-nums" style={{ fontSize: '1.55rem', fontWeight: 700, marginTop: 4 }}>
            {data.safety_events_count}
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 2 }}>
            Policy {summary.policy_version}
          </div>
        </div>
      </section>

      {/* Helpline Verification Desk */}
      <section className="card">
        <h2 style={{ fontSize: '1.15rem', marginTop: 0 }}>
          Helpline Verification Desk (30-Day SLA)
        </h2>
        <div style={{ display: 'grid', gap: 12 }}>
          {data.helplines.map((h) => {
            const stale = h.is_stale || computeIsStale(h.verified_at);
            const ageDays = daysSince(h.verified_at);
            return (
              <div
                key={h.helpline_id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  flexWrap: 'wrap',
                  gap: 12,
                  background: 'var(--canvas)',
                  padding: 14,
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                }}
              >
                <div style={{ flex: '1 1 360px', display: 'grid', gap: 6 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                    <strong>{h.service_name}</strong>
                    <span className="badge badge-neutral">{h.hours}</span>
                    <span className={`badge ${stale ? 'badge-amber' : ''}`}>
                      {stale ? `Overdue (${ageDays}d > 30d SLA)` : `Verified (${ageDays}d ago)`}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {h.numbers.map((num) => (
                      <a
                        key={num}
                        href={`tel:${num.replace(/[^0-9+]/g, '')}`}
                        className="badge tabular-nums"
                      >
                        Call {num}
                      </a>
                    ))}
                  </div>

                  <p style={{ margin: 0, fontSize: '0.9rem' }}>{h.purpose}</p>
                  <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                    <strong>Scope:</strong> {h.audience_scope}
                  </p>
                  <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                    Last verified: {new Date(h.verified_at).toLocaleString('en-IN')} •{' '}
                    <a href={h.source_url} target="_blank" rel="noreferrer">
                      Official Portal ({h.source_url})
                    </a>
                  </div>
                </div>

                {canEdit && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={async () => {
                      setActionError(null);
                      try {
                        await api.verifyHelpline(h.helpline_id);
                        setActionNotice(`Verified ${h.service_name} (${h.numbers.join(', ')}).`);
                        await load();
                      } catch (err) {
                        setActionError((err as Error).message);
                      }
                    }}
                  >
                    Re-Verify Now
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Resources & Basic Remedies Catalogue */}
      <section className="card">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            marginBottom: 12,
          }}
        >
          <h2 style={{ fontSize: '1.15rem', margin: 0 }}>
            Clinician-Reviewed Resources &amp; Basic Remedies ({filteredResources.length})
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <input
              type="search"
              className="input"
              style={{ minWidth: 200 }}
              placeholder="Filter remedies or guides..."
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
              aria-label="Filter clinical resources"
            />
            <select
              className="select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              aria-label="Filter by review status"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="in_review">In Review</option>
              <option value="draft">Draft</option>
              <option value="expired">Expired</option>
            </select>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 12 }}>
          {filteredResources.map((r) => (
            <article
              key={r.content_id}
              style={{
                display: 'grid',
                gap: 8,
                background: 'var(--canvas)',
                padding: 14,
                borderRadius: 10,
                border: '1px solid var(--border)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                    <strong>{r.title}</strong>
                    <span className={`badge ${r.status === 'published' ? '' : 'badge-amber'}`}>
                      {r.status}
                    </span>
                    <span className="badge badge-neutral">{r.type.replace('_', ' ')}</span>
                    <span className="badge badge-neutral">
                      {r.duration_minutes} min • {r.effort.replace('_', ' ')} effort
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: 4 }}>
                    ID: <code>{r.content_id}</code> • v{r.version} • Author: {r.author} •
                    Reviewer: <code>{r.reviewer_id}</code> • Reviewed: {r.reviewed_at} • Due:{' '}
                    {new Date(r.review_due_at).toLocaleDateString('en-IN')}
                  </div>
                </div>

                {canEdit && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={async () => {
                      setActionError(null);
                      try {
                        const next = r.status === 'published' ? 'in_review' : 'published';
                        await api.reviewResource(r.content_id, next);
                        setActionNotice(`Updated "${r.title}" status to ${next}.`);
                        await load();
                      } catch (err) {
                        setActionError((err as Error).message);
                      }
                    }}
                  >
                    {r.status === 'published' ? 'Move to In-Review' : 'Publish'}
                  </button>
                )}
              </div>

              <p style={{ margin: 0, fontSize: '0.92rem' }}>{r.summary}</p>

              {r.steps.length > 0 && (
                <ol style={{ margin: 0, paddingLeft: 20, fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
                  {r.steps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              )}

              {(r.caution_note || r.mobility_alternative || r.non_food_alternative) && (
                <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', display: 'grid', gap: 2 }}>
                  {r.caution_note && (
                    <div>
                      <strong>Caution:</strong> {r.caution_note}
                    </div>
                  )}
                  {r.mobility_alternative && (
                    <div>
                      <strong>Mobility alternative:</strong> {r.mobility_alternative}
                    </div>
                  )}
                  {r.non_food_alternative && (
                    <div>
                      <strong>Non-food/fasting alternative:</strong> {r.non_food_alternative}
                    </div>
                  )}
                </div>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* Exercise Timer Presets Catalogue */}
      <section className="card">
        <h2 style={{ fontSize: '1.15rem', marginTop: 0 }}>
          Exercise Timer Presets Catalogue ({data.timer_presets.length})
        </h2>
        <div style={{ display: 'grid', gap: 12 }}>
          {data.timer_presets.map((t) => (
            <article
              key={t.preset_id}
              style={{
                display: 'grid',
                gap: 6,
                background: 'var(--canvas)',
                padding: 14,
                borderRadius: 10,
                border: '1px solid var(--border)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  flexWrap: 'wrap',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
                    <strong>{t.title}</strong>
                    <span className={`badge ${t.status === 'published' ? '' : 'badge-amber'}`}>
                      {t.status}
                    </span>
                    <span className="badge badge-neutral" style={{ textTransform: 'capitalize' }}>
                      {t.mode}
                    </span>
                    <span className="badge badge-neutral tabular-nums">
                      {Math.round(t.default_duration_sec / 60)} min
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: 4 }}>
                    ID: <code>{t.preset_id}</code> • Reviewer: <code>{t.reviewer_id}</code> •
                    Reviewed: {t.reviewed_at} • Due:{' '}
                    {new Date(t.review_due_at).toLocaleDateString('en-IN')}
                  </div>
                </div>

                {canEdit && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={async () => {
                      setActionError(null);
                      try {
                        const next = t.status === 'published' ? 'in_review' : 'published';
                        await api.reviewTimerPreset(t.preset_id, next);
                        setActionNotice(`Updated timer "${t.title}" status to ${next}.`);
                        await load();
                      } catch (err) {
                        setActionError((err as Error).message);
                      }
                    }}
                  >
                    {t.status === 'published' ? 'Move to In-Review' : 'Publish'}
                  </button>
                )}
              </div>

              <p style={{ margin: 0, fontSize: '0.9rem' }}>{t.subtitle}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {t.phases.map((p, idx) => (
                  <span key={idx} className="badge badge-neutral tabular-nums">
                    {p.label} ({p.seconds}s)
                  </span>
                ))}
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                <strong>Caution:</strong> {t.caution_note}
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Append-Only Audit Log */}
      <section className="card-white">
        <h2 style={{ fontSize: '1.15rem', marginTop: 0 }}>
          Append-Only Governance Audit Log ({data.audit_logs.length})
        </h2>
        <div style={{ display: 'grid', gap: 8 }}>
          {data.audit_logs.map((log) => (
            <div
              key={log.audit_id}
              style={{
                fontSize: '0.88rem',
                borderBottom: '1px solid var(--border)',
                paddingBottom: 8,
                display: 'flex',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 6,
              }}
            >
              <div>
                <strong>{log.action}</strong> on <code>{log.target_id}</code> — {log.details}
                <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
                  Actor: <code>{log.actor_id}</code>
                </div>
              </div>
              <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                {new Date(log.created_at).toLocaleString('en-IN')}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
