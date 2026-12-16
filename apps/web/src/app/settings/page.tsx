'use client';

import type { UserProfile } from '@mindwell/contracts';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, getAuthToken, setAuthToken } from '@/lib/api';

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [erasureReceipt, setErasureReceipt] = useState<string | null>(null);

  useEffect(() => {
    if (!getAuthToken()) {
      router.replace('/onboarding');
      return;
    }
    api.getMe().then(setUser).catch(() => router.replace('/onboarding'));
  }, [router]);

  const updatePref = async (patch: Partial<UserProfile['preferences']>) => {
    const updated = await api.updatePreferences(patch);
    setUser(updated);
    setStatusMsg('Preferences saved.');
  };

  const toggleConsent = async (purpose: string, granted: boolean) => {
    const res = await api.updateConsent(purpose, granted);
    if (user) {
      setUser({ ...user, consents: res.consents });
    }
    setStatusMsg('Consent record updated.');
  };

  const handleExport = async () => {
    const data = await api.exportMyData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mindwell-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Personal data JSON exported.');
  };

  const handleEraseSession = async () => {
    const res = await api.deleteMyAccount({ confirm: true });
    setErasureReceipt(JSON.stringify(res.receipt, null, 2));
    setAuthToken(null);
    if (typeof window !== 'undefined') {
      window.sessionStorage.clear();
    }
  };

  if (!user) return <p>Loading settings...</p>;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <section className="card-white">
        <h1 style={{ fontSize: '1.6rem', margin: '0 0 6px' }}>Privacy, Consents &amp; Settings</h1>
        <p style={{ margin: 0, color: 'var(--ink-muted)' }}>
          Anonymous 18+ Session • Age: {user.age ?? '18+'} • Gender:{' '}
          {user.gender.replace(/_/g, ' ')}
        </p>
      </section>

      {statusMsg && (
        <div className="banner-disclosure" role="status">
          {statusMsg}
        </div>
      )}

      <section className="card">
        <h2 style={{ fontSize: '1.15rem', marginTop: 0 }}>Display &amp; Accessibility</h2>
        <div style={{ display: 'grid', gap: 12 }}>
          <label style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <input
              type="checkbox"
              checked={user.preferences.show_percentages}
              onChange={(e) => updatePref({ show_percentages: e.target.checked })}
            />
            Show numeric Wellbeing Balance Percentages
          </label>
          <label style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <input
              type="checkbox"
              checked={user.preferences.hide_timer_seconds}
              onChange={(e) => updatePref({ hide_timer_seconds: e.target.checked })}
            />
            Hide ticking seconds on Exercise Timers by default
          </label>
          <label style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <input
              type="checkbox"
              checked={user.preferences.reminders_enabled}
              onChange={(e) => updatePref({ reminders_enabled: e.target.checked })}
            />
            Enable discreet check-in reminders (Quiet hours: {user.preferences.quiet_hours_start} – {user.preferences.quiet_hours_end})
          </label>
        </div>
      </section>

      <section className="card">
        <h2 style={{ fontSize: '1.15rem', marginTop: 0 }}>DPDP 2023 Consent History</h2>
        <div style={{ display: 'grid', gap: 10 }}>
          {user.consents.map((c) => (
            <div
              key={c.consent_id}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 12px',
                background: '#FFFFFF',
                border: '1px solid var(--border)',
                borderRadius: 8,
              }}
            >
              <div>
                <strong>{c.purpose.replace(/_/g, ' ')}</strong>
                <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                  Notice {c.notice_version} • {c.granted ? 'Granted' : 'Withdrawn'}
                </div>
              </div>
              {c.purpose !== 'essential_service' && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => toggleConsent(c.purpose, !c.granted)}
                >
                  {c.granted ? 'Withdraw' : 'Grant'}
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="card-white">
        <h2 style={{ fontSize: '1.15rem', marginTop: 0 }}>Export &amp; Account Erasure</h2>
        <p style={{ color: 'var(--ink-muted)' }}>
          Download all your check-ins, journal entries, and consents as JSON, or permanently erase
          your live records immediately.
        </p>
        <div style={{ display: 'flex', gap: 10, marginBottom: 18 }}>
          <button type="button" className="btn btn-primary" onClick={handleExport}>
            Export Personal Data (JSON)
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setAuthToken(null);
              router.push('/');
            }}
          >
            Sign Out
          </button>
        </div>

        {erasureReceipt ? (
          <div style={{ display: 'grid', gap: 12 }}>
            <div className="banner-disclosure">
              <strong>Current session data deleted.</strong> All check-ins, journal entries,
              assistant chats, timer logs, and session tokens have been erased.
            </div>
            <pre className="banner-disclosure" style={{ overflowX: 'auto', margin: 0 }}>
              {erasureReceipt}
            </pre>
            <div>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => router.push('/')}
              >
                Return to Home
              </button>
            </div>
          </div>
        ) : (
          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14, display: 'grid', gap: 12 }}>
            <div>
              <strong>Delete Current Session Data &amp; Account</strong>
              <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
                Immediately purges all check-ins, journal entries, assistant chats, and preferences
                for this session.
              </p>
            </div>
            <div>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleEraseSession}
              >
                Delete Current Session Data
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
