'use client';

import type { PercentageResult } from '@mindwell/contracts';

interface Props {
  result: PercentageResult;
  hidden?: boolean;
}

export function PercentageBalanceCard({ result, hidden = false }: Props) {
  if (hidden) {
    return (
      <section className="card" aria-label="Wellbeing check-in summary">
        <p style={{ margin: 0, fontWeight: 600 }}>Check-in saved</p>
        <p style={{ margin: '6px 0 0', color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
          Numeric percentages are hidden per your Settings preference.
        </p>
      </section>
    );
  }

  const pct = result.overall_wellbeing_pct;
  const dims = [
    { label: 'Mood', value: result.dimensions.mood_pct },
    { label: 'Calm (Low Stress)', value: result.dimensions.calm_pct },
    { label: 'Energy', value: result.dimensions.energy_pct },
    { label: 'Sleep Quality', value: result.dimensions.sleep_pct },
  ];

  return (
    <section className="card-white" aria-label="Self-reported wellbeing balance percentage">
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          <div
            role="img"
            aria-label={
              pct !== null
                ? `Overall wellbeing balance ${pct} percent, ${result.tier_label}`
                : 'No numeric dimensions answered'
            }
            style={{
              width: 88,
              height: 88,
              borderRadius: '50%',
              background:
                pct !== null
                  ? `conic-gradient(var(--accent) ${pct * 3.6}deg, var(--track-bg) 0deg)`
                  : 'var(--track-bg)',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <div
              className="tabular-nums"
              style={{
                width: 68,
                height: 68,
                borderRadius: '50%',
                background: 'var(--canvas)',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 700,
                fontSize: '1.15rem',
                color: 'var(--ink)',
              }}
            >
              {pct !== null ? `${pct}%` : '—'}
            </div>
          </div>

          <div>
            <div style={{ fontSize: '0.85rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
              Wellbeing Balance Index
            </div>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, marginTop: 2 }}>
              {result.tier_label ?? 'Skipped Numeric Scales'}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: 4 }}>
              {result.disclaimer}
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2" style={{ marginTop: 18 }}>
        {dims.map((d) => (
          <div
            key={d.label}
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              padding: '10px 14px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', fontWeight: 600 }}>
              <span>{d.label}</span>
              <span className="tabular-nums">{d.value !== null ? `${d.value}%` : 'Skipped'}</span>
            </div>
            <div
              style={{
                height: 8,
                borderRadius: 999,
                background: 'var(--track-bg)',
                marginTop: 8,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: `${d.value ?? 0}%`,
                  height: '100%',
                  background: 'var(--accent)',
                  borderRadius: 999,
                }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
