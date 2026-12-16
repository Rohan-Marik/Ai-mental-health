'use client';

import { SEED_RESOURCES, SEED_TIMER_PRESETS } from '@mindwell/content';
import {
  AI_DISCLOSURE_BANNER,
  type ExerciseTimerPreset,
  type ResourceItem,
} from '@mindwell/contracts';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { MultiModeExerciseTimer } from '@/components/MultiModeExerciseTimer';
import { api, getAuthToken } from '@/lib/api';

type Tab = 'assistant' | 'timers' | 'remedies' | 'library';

interface ChatMsg {
  id: string;
  role: 'user' | 'assistant' | 'system_safety';
  content: string;
  action_chips?: Array<{
    id: string;
    label: string;
    kind: 'remedy' | 'timer' | 'percentage_review' | 'help_now';
    target_id?: string;
    timer_mode?: 'breathing' | 'yoga' | 'grounding';
  }>;
}

function SupportInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as Tab) || 'assistant';
  const initialPreset = searchParams.get('preset') || undefined;

  const [tab, setTab] = useState<Tab>(initialTab);
  const [presets, setPresets] = useState<ExerciseTimerPreset[]>(SEED_TIMER_PRESETS);
  const [selectedPresetId, setSelectedPresetId] = useState<string | undefined>(initialPreset);
  const [resources, setResources] = useState<ResourceItem[]>(SEED_RESOURCES);
  const [searchQ, setSearchQ] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Assistant state
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello. Ask me any question about mental health, stress, anxiety, sleep, mood, or burnout—or ask about your check-in Wellbeing Balance Percentage and breathing/yoga timers. How can I support you right now?',
      action_chips: [
        {
          id: 'c1',
          label: 'Start 3-min Box Breathing',
          kind: 'timer',
          target_id: 'timer_box_breathing_3m',
          timer_mode: 'breathing',
        },
        {
          id: 'c2',
          label: '5-min Gentle Desk Yoga',
          kind: 'timer',
          target_id: 'timer_desk_yoga_5m',
          timer_mode: 'yoga',
        },
      ],
    },
  ]);
  const [composer, setComposer] = useState('');
  const [sending, setSending] = useState(false);
  const [safetyHalted, setSafetyHalted] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    api.getTimerPresets().then((r) => setPresets(r.presets)).catch(() => {});
    api.listResources().then((r) => setResources(r.items)).catch(() => {});
  }, []);

  const ensureSession = async (): Promise<string | null> => {
    if (sessionId) return sessionId;
    if (!getAuthToken()) {
      router.push('/onboarding');
      return null;
    }
    const s = await api.createChatSession();
    setSessionId(s.session_id);
    return s.session_id;
  };

  const sendMessageText = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || sending || safetyHalted) return;
    setComposer('');
    setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: 'user', content: text }]);
    setSending(true);
    try {
      let sid = await ensureSession();
      if (!sid) return;
      let res;
      try {
        res = await api.sendChatMessage(sid, text);
      } catch (err) {
        if ((err as { code?: string }).code === 'SESSION_NOT_FOUND') {
          const fresh = await api.createChatSession();
          setSessionId(fresh.session_id);
          sid = fresh.session_id;
          res = await api.sendChatMessage(sid, text);
        } else {
          throw err;
        }
      }
      if (res.halt_timers_and_chat) {
        setSafetyHalted(true);
      }
      setMessages((prev) => [
        ...prev,
        {
          id: res.turn.turn_id,
          role: res.turn.role,
          content: res.turn.content,
          action_chips: res.turn.action_chips,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: 'system_safety',
          content:
            (err as Error).message ||
            'Assistant unavailable right now. Offline remedies, exercise timers, and Help Now remain available.',
          action_chips: [{ id: 'help', label: 'Open Help Now (14416 / 112)', kind: 'help_now' }],
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendMessageText(composer);
  };

  const filteredResources = resources.filter((r) => {
    if (tab === 'remedies' && r.type !== 'basic_remedy') return false;
    if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
    if (searchQ.trim()) {
      const q = searchQ.toLowerCase();
      return (
        r.title.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }} role="tablist" aria-label="Support tools">
        {(
          [
            ['assistant', 'Guided Assistant'],
            ['timers', 'Exercise Timers'],
            ['remedies', 'Basic Remedies'],
            ['library', 'Resource Library'],
          ] as Array<[Tab, string]>
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={`pill-btn ${tab === key ? 'active' : ''}`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'assistant' && (
        <section className="card-white" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="banner-disclosure" role="note">
            <strong>AI &amp; Non-Clinical Disclosure:</strong> {AI_DISCLOSURE_BANNER}
          </div>

          {safetyHalted && (
            <div className="banner-safety" role="alert">
              <strong>Support Escalation:</strong> Standard assistant coaching and exercise timers
              have been paused. Please connect directly with Tele-MANAS (
              <a href="tel:14416">14416</a>) or Emergency Services (<a href="tel:112">112</a>).
              <div style={{ marginTop: 10 }}>
                <Link href="/help-now" className="btn btn-primary">
                  Open Help Now Directory
                </Link>
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gap: 12, maxHeight: 440, overflowY: 'auto', padding: '4px 0' }}>
            {messages.map((m) => (
              <div
                key={m.id}
                style={{
                  alignSelf: m.role === 'user' ? 'end' : 'start',
                  background:
                    m.role === 'user'
                      ? 'var(--accent)'
                      : m.role === 'system_safety'
                        ? 'var(--amber-bg)'
                        : 'var(--surface)',
                  color: m.role === 'user' ? '#FFFFFF' : 'var(--ink)',
                  border: m.role === 'user' ? 'none' : '1px solid var(--border)',
                  borderRadius: 12,
                  padding: '12px 14px',
                  maxWidth: '90%',
                }}
              >
                <div style={{ whiteSpace: 'pre-wrap' }}>{m.content}</div>
                {m.action_chips && m.action_chips.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                    {m.action_chips.map((chip) => {
                      if (chip.kind === 'help_now') {
                        return (
                          <Link key={chip.id} href="/help-now" className="btn btn-primary" style={{ minHeight: 38, fontSize: '0.85rem' }}>
                            {chip.label}
                          </Link>
                        );
                      }
                      if (chip.kind === 'timer' && chip.target_id) {
                        return (
                          <button
                            key={chip.id}
                            type="button"
                            className="btn btn-secondary"
                            style={{ minHeight: 38, fontSize: '0.85rem' }}
                            onClick={() => {
                              setSelectedPresetId(chip.target_id);
                              setTab('timers');
                            }}
                          >
                            {chip.label}
                          </button>
                        );
                      }
                      return (
                        <button
                          key={chip.id}
                          type="button"
                          className="btn btn-secondary"
                          style={{ minHeight: 38, fontSize: '0.85rem' }}
                          onClick={() => setTab('remedies')}
                        >
                          {chip.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
            {sending && (
              <div
                style={{
                  alignSelf: 'start',
                  background: 'var(--surface)',
                  color: 'var(--ink-muted)',
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: '10px 14px',
                  fontSize: '0.9rem',
                }}
                aria-live="polite"
              >
                Thinking...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {!safetyHalted && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {[
                'Why do I feel anxious?',
                'How can I sleep better?',
                'How to handle burnout?',
                'Explain my check-in %',
              ].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  className="pill-btn"
                  style={{ fontSize: '0.8rem', padding: '5px 10px' }}
                  disabled={sending}
                  onClick={() => void sendMessageText(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSend} style={{ display: 'flex', gap: 10 }}>
            <input
              type="text"
              className="input"
              placeholder={
                safetyHalted
                  ? 'Assistant paused — please use Help Now above'
                  : 'Ask any mental health or wellbeing question...'
              }
              value={composer}
              disabled={safetyHalted || sending}
              onChange={(e) => setComposer(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" disabled={safetyHalted || sending || !composer.trim()}>
              {sending ? 'Sending...' : 'Send'}
            </button>
          </form>
        </section>
      )}

      {tab === 'timers' && (
        <MultiModeExerciseTimer presets={presets} initialPresetId={selectedPresetId} />
      )}

      {(tab === 'remedies' || tab === 'library') && (
        <section style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card" style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <input
              type="search"
              className="input"
              style={{ flex: '1 1 240px' }}
              placeholder="Search clinician-reviewed remedies & guides..."
              value={searchQ}
              onChange={(e) => setSearchQ(e.target.value)}
            />
            <select
              className="select"
              style={{ flex: '0 1 200px' }}
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
            >
              <option value="all">All Categories</option>
              <option value="stress_relief">Stress Relief</option>
              <option value="screen_fatigue">Screen Fatigue</option>
              <option value="energy_sleep">Energy &amp; Daylight</option>
              <option value="sleep_support">Sleep Support</option>
              <option value="grounding">Grounding</option>
              <option value="education">Education</option>
              <option value="help_seeking">Help Seeking</option>
            </select>
          </div>

          {filteredResources.length === 0 ? (
            <p className="card">No published resources match your search.</p>
          ) : (
            <div style={{ display: 'grid', gap: 14 }}>
              {filteredResources.map((r) => (
                <article key={r.content_id} className="card-white">
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <span className="badge">{r.type.replace('_', ' ')}</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                      v{r.version} • Reviewed {r.reviewed_at} by {r.author}
                    </span>
                  </div>
                  <h2 style={{ fontSize: '1.15rem', margin: '10px 0 6px' }}>{r.title}</h2>
                  <p style={{ margin: '0 0 10px', color: 'var(--ink-muted)' }}>{r.summary}</p>
                  {r.body && <p style={{ margin: '0 0 10px' }}>{r.body}</p>}
                  {r.steps.length > 0 && (
                    <ol style={{ margin: '0 0 10px', paddingLeft: 20, display: 'grid', gap: 4 }}>
                      {r.steps.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ol>
                  )}
                  {r.caution_note && (
                    <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--amber-ink)' }}>
                      <strong>Caution:</strong> {r.caution_note}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default function SupportPage() {
  return (
    <Suspense fallback={<p>Loading Support &amp; Timers...</p>}>
      <SupportInner />
    </Suspense>
  );
}
