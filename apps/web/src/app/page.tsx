import Link from 'next/link';

export default function LandingPage() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <section className="hero-surface">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '28px',
            alignItems: 'center',
          }}
        >
          <div>
            <span className="badge">Adults 18+ • India • DPDP 2023 Aligned</span>
            <h1 style={{ fontSize: 'clamp(1.85rem, 3vw, 2.5rem)', lineHeight: 1.15, margin: '14px 0 12px' }}>
              A calm, private space to check in with yourself.
            </h1>
            <p style={{ color: 'var(--ink-muted)', margin: '0 0 22px', fontSize: '1.05rem' }}>
              Complete a 60-second self-reported check-in, see a transparent 0–100% Wellbeing
              Balance snapshot, explore zero-cost everyday remedies, and practice with built-in
              breathing, yoga, and grounding timers.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
              <Link href="/onboarding" className="btn btn-primary">
                Get Started (18+ Onboarding)
              </Link>
              <Link href="/help-now" className="btn btn-secondary">
                Help Now Directory (No Login)
              </Link>
              <Link href="/admin" className="btn btn-secondary">
                Clinical CMS Portal
              </Link>
            </div>
          </div>

          <div className="card-white" style={{ padding: '22px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div
                aria-hidden="true"
                className="tabular-nums"
                style={{
                  width: 78,
                  height: 78,
                  borderRadius: '50%',
                  background: 'conic-gradient(var(--accent) 260deg, var(--track-bg) 0deg)',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <div
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: '50%',
                    background: 'var(--canvas)',
                    display: 'grid',
                    placeItems: 'center',
                    fontWeight: 700,
                    fontSize: '1.05rem',
                  }}
                >
                  72%
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--ink-muted)' }}>
                  EXAMPLE SNAPSHOT
                </div>
                <div style={{ fontSize: '1.15rem', fontWeight: 700 }}>Steady Balance</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                  Deterministic mirror of your 1–5 inputs — never a diagnosis.
                </div>
              </div>
            </div>
            <div
              style={{
                marginTop: 16,
                paddingTop: 14,
                borderTop: '1px solid var(--border)',
                display: 'flex',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <span className="badge badge-neutral">Box Breathing 4-4-4-4</span>
              <span className="badge badge-neutral">5-Min Desk Yoga</span>
              <span className="badge badge-neutral">20-20-20 Eye Break</span>
            </div>
          </div>
        </div>
      </section>

      <section className="grid-2">
        <div className="card-white">
          <div className="badge" style={{ marginBottom: 10 }}>Core Features</div>
          <h2 style={{ fontSize: '1.2rem', margin: '0 0 12px' }}>How MindWell Works</h2>
          <ul style={{ paddingLeft: 18, margin: 0, display: 'grid', gap: 10, color: 'var(--ink-muted)' }}>
            <li>
              <strong style={{ color: 'var(--ink)' }}>60-Second Check-in:</strong> Optional 1–5 scales for Mood, Stress, Energy,
              and Sleep Quality with &ldquo;Prefer not to say&rdquo; on every item.
            </li>
            <li>
              <strong style={{ color: 'var(--ink)' }}>Deterministic Percentage Index:</strong> A transparent 0–100% mirror of your
              inputs—never a clinical severity score.
            </li>
            <li>
              <strong style={{ color: 'var(--ink)' }}>Basic Remedies &amp; Timers:</strong> Clinician-reviewed, zero-cost everyday
              habits plus drift-free Breathing, Yoga, and Grounding timers.
            </li>
            <li>
              <strong style={{ color: 'var(--ink)' }}>Guided Wellbeing Assistant:</strong> Explains your percentage breakdown and
              offers one-tap action chips with strict non-clinical guardrails.
            </li>
          </ul>
        </div>

        <div className="card-white">
          <div className="badge badge-neutral" style={{ marginBottom: 10 }}>Safety First</div>
          <h2 style={{ fontSize: '1.2rem', margin: '0 0 12px' }}>Clear Product Boundaries</h2>
          <p style={{ margin: '0 0 10px', color: 'var(--ink-muted)' }}>
            MindWell is a self-guided wellbeing and educational tool. It does <strong style={{ color: 'var(--ink)' }}>not</strong>:
          </p>
          <ul style={{ paddingLeft: 18, margin: 0, display: 'grid', gap: 10, color: 'var(--ink-muted)' }}>
            <li>Diagnose mental health conditions or provide psychotherapy</li>
            <li>Prescribe or recommend medication or herbal supplements</li>
            <li>Perform 24/7 live monitoring or dispatch emergency services</li>
            <li>Use advertising, behavioural tracking, or engagement streaks</li>
          </ul>
        </div>
      </section>

      <section className="banner-disclosure">
        <strong>DPDP Act 2023 Privacy Notice:</strong> MindWell is strictly for adults aged 18 and
        above. Under-18 visitors are blocked prior to collecting any personal data and routed to
        public Child Helpline <strong>1098</strong> information. You can export your data as JSON or
        erase your account anytime in Settings. Grievance Officer contact:{' '}
        <code>grievance@mindwell-support.in</code> (48-hour acknowledgement SLA).
      </section>
    </div>
  );
}
