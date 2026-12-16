'use client';

import type { CheckinRecord, RecommendationsResponse, UserProfile } from '@mindwell/contracts';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PercentageBalanceCard } from '@/components/PercentageBalanceCard';
import { RemedyCard } from '@/components/RemedyCard';
import { api, getAuthToken } from '@/lib/api';

export default function HomePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [latestCheckin, setLatestCheckin] = useState<CheckinRecord | null>(null);
  const [recs, setRecs] = useState<RecommendationsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getAuthToken()) {
      router.replace('/onboarding');
      return;
    }
    Promise.all([api.getMe(), api.listCheckins(1), api.getRecommendations()])
      .then(([me, checkins, recData]) => {
        setUser(me);
        setLatestCheckin(checkins.items[0] ?? null);
        setRecs(recData);
      })
      .catch(() => {
        router.replace('/onboarding');
      })
      .finally(() => setLoading(false));
  }, [router]);

  if (loading) {
    return <p>Loading your MindWell space...</p>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <section className="card-white" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: '1.6rem', margin: '0 0 6px' }}>Welcome back</h1>
          <p style={{ margin: 0, color: 'var(--ink-muted)' }}>
            Take a quiet 60-second pulse check or launch a breathing or yoga timer anytime.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link href="/checkin" className="btn btn-primary">
            Start 60s Check-in
          </Link>
          <Link href="/support?tab=timers" className="btn btn-secondary">
            Open Exercise Timers
          </Link>
        </div>
      </section>

      {latestCheckin ? (
        <PercentageBalanceCard
          result={latestCheckin.percentage_result}
          hidden={user ? !user.preferences.show_percentages : false}
        />
      ) : (
        <section className="card">
          <h2 style={{ fontSize: '1.15rem', marginTop: 0 }}>No check-in yet today</h2>
          <p style={{ color: 'var(--ink-muted)', marginBottom: 14 }}>
            Submit an optional 1–5 check-in to see your deterministic Wellbeing Balance Percentage
            and tailored basic remedies.
          </p>
          <Link href="/checkin" className="btn btn-primary">
            Log First Check-in
          </Link>
        </section>
      )}

      {recs && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.2rem', margin: 0 }}>Recommended Next Steps (Optional)</h2>
            <Link href="/support" style={{ fontSize: '0.9rem', fontWeight: 600 }}>
              Open Assistant &amp; Library
            </Link>
          </div>
          <div className="banner-disclosure">{recs.assistant_summary}</div>
          <div style={{ display: 'grid', gap: 14 }}>
            {recs.items.map((item) => (
              <RemedyCard key={item.content_id} item={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
