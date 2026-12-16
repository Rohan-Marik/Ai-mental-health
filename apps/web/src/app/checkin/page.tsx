'use client';

import {
  CHECKIN_TAGS,
  type DimensionValue,
  type PercentageResult,
  type RecommendationsResponse,
} from '@mindwell/contracts';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PercentageBalanceCard } from '@/components/PercentageBalanceCard';
import { RemedyCard } from '@/components/RemedyCard';
import { api, getAuthToken } from '@/lib/api';

const SCALE_LABELS: Record<string, string[]> = {
  mood: ['Very low', 'Low', 'Neutral', 'Good', 'Steady'],
  stress: ['Very calm', 'Mild', 'Moderate', 'High', 'Very high'],
  energy: ['Drained', 'Low', 'Moderate', 'Fresh', 'Energised'],
  sleep: ['Very poor', 'Restless', 'Okay', 'Restful', 'Deeply rested'],
};

function ScaleGroup({
  id,
  label,
  value,
  onChange,
  labels,
}: {
  id: string;
  label: string;
  value: DimensionValue;
  onChange: (v: DimensionValue) => void;
  labels: string[];
}) {
  return (
    <fieldset style={{ border: '1px solid var(--border)', borderRadius: 12, padding: 14, margin: 0 }}>
      <legend style={{ fontWeight: 700, padding: '0 6px' }}>{label}</legend>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
        {[1, 2, 3, 4, 5].map((num) => (
          <button
            key={num}
            type="button"
            className="pill-btn"
            aria-pressed={value === num}
            onClick={() => onChange(num)}
          >
            <span className="tabular-nums" style={{ fontWeight: 700 }}>{num}</span> · {labels[num - 1]}
          </button>
        ))}
        <button
          type="button"
          className="pill-btn"
          aria-pressed={value === null}
          onClick={() => onChange(null)}
        >
          Prefer not to say
        </button>
      </div>
    </fieldset>
  );
}

export default function CheckinPage() {
  const router = useRouter();
  // Volatile React state only (never localStorage per Section 10.1 shared-device safety)
  const [mood, setMood] = useState<DimensionValue>(3);
  const [stress, setStress] = useState<DimensionValue>(3);
  const [energy, setEnergy] = useState<DimensionValue>(3);
  const [sleep, setSleep] = useState<DimensionValue>(3);
  const [tags, setTags] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PercentageResult | null>(null);
  const [recs, setRecs] = useState<RecommendationsResponse | null>(null);

  useEffect(() => {
    if (!getAuthToken()) {
      router.replace('/onboarding');
    }
  }, [router]);

  const toggleTag = (t: string) => {
    setTags((prev) =>
      prev.includes(t) ? prev.filter((x) => x !== t) : prev.length < 10 ? [...prev, t] : prev,
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const idempotencyKey = crypto.randomUUID();
      const res = await api.createCheckin(
        {
          mood_value: mood,
          stress_value: stress,
          energy_value: energy,
          sleep_value: sleep,
          tags,
          optional_note: note.trim() ? note.trim() : null,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
        },
        idempotencyKey,
      );
      setResult(res.percentage_result);
      const recData = await api.getRecommendations(res.checkin_id);
      setRecs(recData);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <section className="card-white">
        <h1 style={{ fontSize: '1.6rem', margin: '0 0 6px' }}>60-Second Wellbeing Check-in</h1>
        <p style={{ margin: 0, color: 'var(--ink-muted)' }}>
          Every dimension is optional. Unsaved drafts stay only in memory and are never saved to
          browser storage.
        </p>
      </section>

      {error && (
        <div role="alert" className="banner-safety">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 16 }}>
        <ScaleGroup id="mood" label="Mood" value={mood} onChange={setMood} labels={SCALE_LABELS.mood} />
        <ScaleGroup id="stress" label="Stress Level" value={stress} onChange={setStress} labels={SCALE_LABELS.stress} />
        <ScaleGroup id="energy" label="Energy Level" value={energy} onChange={setEnergy} labels={SCALE_LABELS.energy} />
        <ScaleGroup id="sleep" label="Sleep Quality" value={sleep} onChange={setSleep} labels={SCALE_LABELS.sleep} />

        <div className="card">
          <div style={{ fontWeight: 700, marginBottom: 8 }}>Context Tags (Optional)</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {CHECKIN_TAGS.map((t) => (
              <button
                key={t}
                type="button"
                className="pill-btn"
                aria-pressed={tags.includes(t)}
                onClick={() => toggleTag(t)}
              >
                {t.replace('_', ' ')}
              </button>
            ))}
          </div>

          <div style={{ marginTop: 16 }}>
            <label htmlFor="checkin-note" style={{ fontWeight: 700, display: 'block', marginBottom: 6 }}>
              Optional Short Note (max 1,000 chars, encrypted at rest)
            </label>
            <textarea
              id="checkin-note"
              className="textarea"
              maxLength={1000}
              placeholder="Anything you want to note for yourself..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
        </div>

        <div>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving Check-in...' : 'Save & View Wellbeing Percentage'}
          </button>
        </div>
      </form>

      {result && (
        <div style={{ display: 'grid', gap: 16, marginTop: 8 }}>
          <PercentageBalanceCard result={result} />
          {recs && (
            <>
              <div className="banner-disclosure">{recs.assistant_summary}</div>
              <div style={{ display: 'grid', gap: 14 }}>
                {recs.items.map((item) => (
                  <RemedyCard key={item.content_id} item={item} />
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
