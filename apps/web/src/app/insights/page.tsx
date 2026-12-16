'use client';

import type { CheckinRecord } from '@mindwell/contracts';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, getAuthToken } from '@/lib/api';

interface TimerLog {
  log_id: string;
  preset_id: string;
  mode: 'breathing' | 'yoga' | 'grounding';
  completed_seconds: number;
  completed_at: string;
}

export default function InsightsPage() {
  const router = useRouter();
  const [checkins, setCheckins] = useState<CheckinRecord[]>([]);
  const [timerLogs, setTimerLogs] = useState<TimerLog[]>([]);
  const [range, setRange] = useState<7 | 30>(7);
  const [showTable, setShowTable] = useState(false);
  const [hideTrends, setHideTrends] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadData = async () => {
    const [cRes, tRes] = await Promise.all([
      api.listCheckins(30),
      api.listTimerCompletions(),
    ]);
    setCheckins(cRes.items);
    setTimerLogs(tRes.items);
  };

  useEffect(() => {
    if (!getAuthToken()) {
      router.replace('/onboarding');
      return;
    }
    api.getMe().then((me) => setHideTrends(!me.preferences.show_insights)).catch(() => {});
    loadData().catch(() => {});
  }, [router]);

  const handleClearHistory = async () => {
    setBusy(true);
    try {
      for (const c of checkins) {
        await api.deleteCheckin(c.checkin_id);
      }
      await loadData();
    } finally {
      setBusy(false);
    }
  };

  const displayed = checkins.slice(0, range).reverse();
  const numericPcts = displayed
    .map((c) => c.percentage_result.overall_wellbeing_pct)
    .filter((v): v is number => v !== null);
  const avgPct =
    numericPcts.length > 0
      ? Math.round(numericPcts.reduce((a, b) => a + b, 0) / numericPcts.length)
      : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <section
        className="card-white"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.6rem', margin: '0 0 6px' }}>Progress &amp; Patterns</h1>
          <p style={{ margin: 0, color: 'var(--ink-muted)' }}>
            Current session self-reported trends—no alarmist red/green grading or peer comparisons.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="pill-btn"
            aria-pressed={range === 7}
            onClick={() => setRange(7)}
          >
            7 Days
          </button>
          <button
            type="button"
            className="pill-btn"
            aria-pressed={range === 30}
            onClick={() => setRange(30)}
          >
            30 Days
          </button>
          <button
            type="button"
            className="pill-btn"
            aria-pressed={showTable}
            onClick={() => setShowTable((v) => !v)}
          >
            {showTable ? 'Chart View' : 'Accessible Table'}
          </button>
          <button
            type="button"
            className="pill-btn"
            aria-pressed={hideTrends}
            onClick={() => setHideTrends((v) => !v)}
          >
            {hideTrends ? 'Show Trends' : 'Hide Trends'}
          </button>
        </div>
      </section>

      {/* Summary Metrics */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 14,
        }}
      >
        <div className="card">
          <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
            Session Average Balance
          </div>
          <div className="tabular-nums" style={{ fontSize: '1.65rem', fontWeight: 700, marginTop: 4 }}>
            {avgPct !== null ? `${avgPct}%` : '—'}
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
            Check-ins Logged
          </div>
          <div className="tabular-nums" style={{ fontSize: '1.65rem', fontWeight: 700, marginTop: 4 }}>
            {checkins.length}
          </div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', fontWeight: 600 }}>
            Timer Sessions Completed
          </div>
          <div className="tabular-nums" style={{ fontSize: '1.65rem', fontWeight: 700, marginTop: 4 }}>
            {timerLogs.length}
          </div>
        </div>
      </section>

      {hideTrends ? (
        <div className="card">
          Trend view is hidden. You can re-enable it anytime above or in Settings.
        </div>
      ) : displayed.length === 0 ? (
        <section className="card-white" style={{ display: 'grid', gap: 14 }}>
          <div>
            <h2 style={{ fontSize: '1.15rem', margin: '0 0 6px' }}>
              No check-ins in your current session yet
            </h2>
            <p style={{ margin: 0, color: 'var(--ink-muted)' }}>
              Log a 60-second check-in to start seeing your Wellbeing Balance percentage trends and
              dimension breakdown here.
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <Link href="/checkin" className="btn btn-primary">
              Log Check-in Now
            </Link>
          </div>
        </section>
      ) : showTable ? (
        <div className="card-white" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border)' }}>
                <th style={{ padding: '10px 8px' }}>Date</th>
                <th style={{ padding: '10px 8px' }}>Overall %</th>
                <th style={{ padding: '10px 8px' }}>Mood %</th>
                <th style={{ padding: '10px 8px' }}>Calm %</th>
                <th style={{ padding: '10px 8px' }}>Energy %</th>
                <th style={{ padding: '10px 8px' }}>Sleep %</th>
                <th style={{ padding: '10px 8px' }}>Action</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {displayed.map((c) => (
                <tr key={c.checkin_id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '10px 8px' }}>
                    {new Date(c.created_at).toLocaleDateString('en-IN')}
                  </td>
                  <td style={{ padding: '10px 8px', fontWeight: 700 }}>
                    {c.percentage_result.overall_wellbeing_pct ?? '—'}%
                  </td>
                  <td style={{ padding: '10px 8px' }}>
                    {c.percentage_result.dimensions.mood_pct ?? '—'}%
                  </td>
                  <td style={{ padding: '10px 8px' }}>
                    {c.percentage_result.dimensions.calm_pct ?? '—'}%
                  </td>
                  <td style={{ padding: '10px 8px' }}>
                    {c.percentage_result.dimensions.energy_pct ?? '—'}%
                  </td>
                  <td style={{ padding: '10px 8px' }}>
                    {c.percentage_result.dimensions.sleep_pct ?? '—'}%
                  </td>
                  <td style={{ padding: '10px 8px' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ minHeight: 36, padding: '0 10px', fontSize: '0.8rem' }}
                      onClick={async () => {
                        await api.deleteCheckin(c.checkin_id);
                        await loadData();
                      }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <section className="card-white">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <h2 style={{ fontSize: '1.1rem', margin: 0 }}>
              Wellbeing Balance % (Last {displayed.length} {displayed.length === 1 ? 'entry' : 'entries'})
            </h2>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ minHeight: 38, fontSize: '0.84rem' }}
                disabled={busy}
                onClick={handleClearHistory}
              >
                Clear History
              </button>
            </div>
          </div>

          <svg
            viewBox="0 0 600 200"
            role="img"
            aria-label="Self-reported wellbeing balance percentage trend chart"
            style={{ width: '100%', height: 'auto', maxHeight: 240, marginTop: 14 }}
          >
            <line x1="40" y1="20" x2="580" y2="20" stroke="var(--border)" strokeDasharray="4 4" />
            <line x1="40" y1="100" x2="580" y2="100" stroke="var(--border)" strokeDasharray="4 4" />
            <line x1="40" y1="180" x2="580" y2="180" stroke="var(--border)" />
            <text x="8" y="24" fontSize="11" fill="var(--ink-muted)">100%</text>
            <text x="14" y="104" fontSize="11" fill="var(--ink-muted)">50%</text>
            <text x="18" y="184" fontSize="11" fill="var(--ink-muted)">0%</text>

            {displayed.length > 1 && (
              <polyline
                fill="none"
                stroke="var(--accent)"
                strokeWidth="3"
                points={displayed
                  .map((c, idx) => {
                    const x = 50 + (idx / (displayed.length - 1)) * 520;
                    const pct = c.percentage_result.overall_wellbeing_pct ?? 50;
                    const y = 180 - (pct / 100) * 160;
                    return `${x},${y}`;
                  })
                  .join(' ')}
              />
            )}

            {displayed.map((c, idx) => {
              const x =
                displayed.length === 1 ? 300 : 50 + (idx / (displayed.length - 1)) * 520;
              const pct = c.percentage_result.overall_wellbeing_pct ?? 50;
              const y = 180 - (pct / 100) * 160;
              return <circle key={c.checkin_id} cx={x} cy={y} r="6" fill="var(--ink)" />;
            })}
          </svg>
        </section>
      )}

      {timerLogs.length > 0 && (
        <section className="card">
          <h2 style={{ fontSize: '1.1rem', marginTop: 0 }}>Completed Exercise Timer Sessions</h2>
          <div style={{ display: 'grid', gap: 8 }}>
            {timerLogs.slice(0, 10).map((log) => (
              <div
                key={log.log_id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '8px 12px',
                  borderRadius: 8,
                  background: 'var(--canvas)',
                  border: '1px solid var(--border)',
                }}
              >
                <span>
                  <strong style={{ textTransform: 'capitalize' }}>{log.mode}</strong> ({log.preset_id})
                </span>
                <span className="tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                  {Math.round(log.completed_seconds / 60)} min •{' '}
                  {new Date(log.completed_at).toLocaleTimeString('en-IN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
