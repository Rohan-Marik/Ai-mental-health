'use client';

import type { RecommendationItem } from '@mindwell/contracts';
import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/lib/api';

interface Props {
  item: RecommendationItem;
  onStartTimer?: (presetId: string) => void;
}

export function RemedyCard({ item, onStartTimer }: Props) {
  const [dismissed, setDismissed] = useState(false);
  const [rated, setRated] = useState<number | null>(null);

  if (dismissed) return null;

  const handleRate = async (rating: number) => {
    setRated(rating);
    try {
      await api.submitFeedback({ content_id: item.content_id, rating });
    } catch {
      // Non-blocking feedback
    }
  };

  return (
    <article className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <div>
          <span className="badge">
            {item.type === 'exercise_timer'
              ? `Timer • ${item.timer_mode ?? 'guided'}`
              : 'Basic Self-Care Remedy'}
          </span>
          <h3 style={{ fontSize: '1.08rem', margin: '8px 0 4px' }}>{item.title}</h3>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          style={{ minHeight: 44, padding: '0 12px', fontSize: '0.8rem' }}
          onClick={() => setDismissed(true)}
          aria-label={`Dismiss ${item.title}`}
        >
          Dismiss
        </button>
      </div>

      <p style={{ margin: 0, fontSize: '0.9rem', color: 'var(--ink-muted)' }}>{item.reason}</p>

      {item.steps && item.steps.length > 0 && (
        <ol style={{ margin: '4px 0', paddingLeft: 20, display: 'grid', gap: 6, fontSize: '0.93rem' }}>
          {item.steps.map((s, idx) => (
            <li key={idx}>{s}</li>
          ))}
        </ol>
      )}

      {item.caution_note && (
        <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--amber-ink)', background: 'var(--amber-bg)', padding: '8px 10px', borderRadius: 8 }}>
          <strong>Note:</strong> {item.caution_note}
        </p>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: 4 }}>
        <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
          {item.duration_minutes} min • Effort: {item.effort.replace('_', ' ')} • Reviewed {item.reviewed_at}
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {item.type === 'exercise_timer' && item.preset_id && (
            onStartTimer ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onStartTimer(item.preset_id!)}
              >
                Start Timer
              </button>
            ) : (
              <Link href={`/support?tab=timers&preset=${item.preset_id}`} className="btn btn-primary">
                Start Timer
              </Link>
            )
          )}
          <div style={{ display: 'inline-flex', gap: 4 }} aria-label="Rate helpfulness">
            {[4, 5].map((score) => (
              <button
                key={score}
                type="button"
                className="pill-btn"
                style={{ minHeight: 36, padding: '0 10px', fontSize: '0.78rem' }}
                aria-pressed={rated === score}
                onClick={() => handleRate(score)}
              >
                {rated === score ? 'Helpful ✓' : `${score}/5`}
              </button>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
