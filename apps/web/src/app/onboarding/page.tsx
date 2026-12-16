'use client';

import type { Gender } from '@mindwell/contracts';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, setAuthToken } from '@/lib/api';

const GENDER_OPTIONS: Array<{ value: Gender; label: string }> = [
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
  { value: 'woman', label: 'Woman' },
  { value: 'man', label: 'Man' },
  { value: 'non_binary', label: 'Non-binary' },
  { value: 'other', label: 'Other' },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Direct 18+ Age & Gender Check (No email required)
  const [age, setAge] = useState('24');
  const [gender, setGender] = useState<Gender>('prefer_not_to_say');
  const [isAdultChecked, setIsAdultChecked] = useState(false);
  const [under18Blocked, setUnder18Blocked] = useState(false);

  // Step 3: Granular Consent (optional consents default to unchecked per FR-01)
  const [essentialConsent, setEssentialConsent] = useState(false);
  const [aiConsent, setAiConsent] = useState(false);
  const [reminderConsent, setReminderConsent] = useState(false);
  const [telemetryConsent, setTelemetryConsent] = useState(false);
  const [locale, setLocale] = useState<'en' | 'hi'>('en');

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleAgeNext = () => {
    setError(null);
    const parsedAge = Number(age);
    if (!Number.isInteger(parsedAge) || parsedAge < 1 || parsedAge > 120) {
      setError('Please enter a valid age.');
      return;
    }
    if (parsedAge < 18 || !isAdultChecked) {
      setUnder18Blocked(true);
      return;
    }
    setUnder18Blocked(false);
    setStep(2);
  };

  const handleEnterMindWell = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.createAdultSession({
        age: Number(age),
        gender,
        is_adult_confirmed: true,
        locale,
        consents: {
          essential_service: true,
          ai_reflection: aiConsent,
          push_reminders: reminderConsent,
          privacy_safe_telemetry: telemetryConsent,
        },
      });
      setAuthToken(res.access_token);
      router.push('/home');
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (under18Blocked) {
    return (
      <section className="card-white" style={{ maxWidth: 620, margin: '0 auto' }}>
        <span className="badge badge-amber">18+ Eligibility Required</span>
        <h1 style={{ fontSize: '1.5rem', marginTop: 12 }}>
          MindWell is available only for adults aged 18 and above
        </h1>
        <p style={{ color: 'var(--ink-muted)' }}>
          Under India&apos;s DPDP Act 2023, we do not create sessions or store any personal data
          for visitors under 18.
        </p>
        <div className="banner-safety" style={{ marginTop: 16 }}>
          <strong>Need support for someone under 18?</strong>
          <p style={{ margin: '6px 0 12px' }}>
            You can reach the Government of India&apos;s public Child Helpline (24/7) or Tele-MANAS:
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <a href="tel:1098" className="btn btn-primary">
              Call Child Helpline 1098
            </a>
            <a href="tel:14416" className="btn btn-secondary">
              Call Tele-MANAS 14416
            </a>
          </div>
        </div>
        <div style={{ marginTop: 18 }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setUnder18Blocked(false)}
          >
            Back to Age Check
          </button>
        </div>
      </section>
    );
  }

  return (
    <div style={{ maxWidth: 640, margin: '0 auto', display: 'grid', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="badge">Step {step} of 3</span>
        <Link href="/help-now" style={{ fontSize: '0.9rem', fontWeight: 600 }}>
          Exit to Help Now
        </Link>
      </div>

      {error && (
        <div role="alert" className="banner-safety">
          {error}
        </div>
      )}

      {step === 1 && (
        <section className="card-white">
          <h1 style={{ fontSize: '1.5rem', marginTop: 0 }}>1. 18+ Age &amp; Profile Check</h1>
          <p style={{ color: 'var(--ink-muted)' }}>
            No email, name, or phone number required. Confirm you are 18 or older to start a
            private session.
          </p>

          <div style={{ display: 'grid', gap: 14, marginTop: 14 }}>
            <div>
              <label htmlFor="age-input" style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}>
                Your Age (18+)
              </label>
              <input
                id="age-input"
                type="number"
                className="input tabular-nums"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                min={1}
                max={120}
                required
              />
            </div>

            <div>
              <label htmlFor="gender-select" style={{ display: 'block', fontWeight: 600, marginBottom: 6 }}>
                Gender
              </label>
              <select
                id="gender-select"
                className="select"
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
              >
                {GENDER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              marginTop: 16,
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={isAdultChecked}
              onChange={(e) => setIsAdultChecked(e.target.checked)}
              style={{ width: 22, height: 22, marginTop: 2 }}
            />
            <span>I confirm that I am 18 years of age or older.</span>
          </label>

          <div style={{ marginTop: 20 }}>
            <button type="button" className="btn btn-primary" onClick={handleAgeNext}>
              Continue
            </button>
          </div>
        </section>
      )}

      {step === 2 && (
        <section className="card-white">
          <h1 style={{ fontSize: '1.5rem', marginTop: 0 }}>2. Non-Clinical Boundaries</h1>
          <p>
            MindWell provides self-reported check-ins, deterministic wellbeing percentages, basic
            everyday remedies, and breathing/yoga timers.
          </p>
          <ul style={{ paddingLeft: 18, display: 'grid', gap: 8 }}>
            <li>It is not a medical device, therapist, or diagnostic service.</li>
            <li>It never prescribes medication or supplements.</li>
            <li>It does not monitor you in real time or dispatch emergency responders.</li>
          </ul>
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setStep(1)}>
              Back
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setStep(3)}>
              I Understand, Continue
            </button>
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="card-white">
          <h1 style={{ fontSize: '1.5rem', marginTop: 0 }}>3. Granular Consent &amp; Language</h1>
          <p style={{ color: 'var(--ink-muted)' }}>
            Optional consents are unchecked by default. You can withdraw consent or delete your
            current session data anytime in Settings.
          </p>

          <form onSubmit={handleEnterMindWell}>
            <div style={{ display: 'grid', gap: 12, marginTop: 14 }}>
              <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <input
                  type="checkbox"
                  checked={essentialConsent}
                  onChange={(e) => setEssentialConsent(e.target.checked)}
                  style={{ width: 22, height: 22 }}
                />
                <span>
                  <strong>Essential Service (Required):</strong> Store my check-ins, percentage
                  snapshots, and preferences for this session.
                </span>
              </label>

              <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <input
                  type="checkbox"
                  checked={aiConsent}
                  onChange={(e) => setAiConsent(e.target.checked)}
                  style={{ width: 22, height: 22 }}
                />
                <span>
                  <strong>Guided Wellbeing Assistant (Optional):</strong> Allow PII-redacted
                  assistant explanations for check-ins and chat.
                </span>
              </label>

              <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <input
                  type="checkbox"
                  checked={reminderConsent}
                  onChange={(e) => setReminderConsent(e.target.checked)}
                  style={{ width: 22, height: 22 }}
                />
                <span>
                  <strong>Discreet Reminders (Optional):</strong> Neutral check-in nudges with quiet
                  hours.
                </span>
              </label>

              <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                <input
                  type="checkbox"
                  checked={telemetryConsent}
                  onChange={(e) => setTelemetryConsent(e.target.checked)}
                  style={{ width: 22, height: 22 }}
                />
                <span>
                  <strong>Privacy-Safe Telemetry (Optional):</strong> Aggregate counts only (zero raw
                  text or PII).
                </span>
              </label>
            </div>

            <div style={{ marginTop: 18 }}>
              <label htmlFor="locale-select" style={{ fontWeight: 600, display: 'block', marginBottom: 6 }}>
                Preferred Language
              </label>
              <select
                id="locale-select"
                className="select"
                value={locale}
                onChange={(e) => setLocale(e.target.value as 'en' | 'hi')}
              >
                <option value="en">English (India)</option>
                <option value="hi">Hindi (Beta / English Fallback)</option>
              </select>
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setStep(2)}>
                Back
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={!essentialConsent || loading}
              >
                {loading ? 'Starting Session...' : 'Enter MindWell'}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
