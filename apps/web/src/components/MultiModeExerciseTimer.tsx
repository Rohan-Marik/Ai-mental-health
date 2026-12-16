'use client';

import type { ExerciseTimerPreset } from '@mindwell/contracts';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api';

interface Props {
  presets: ExerciseTimerPreset[];
  initialPresetId?: string;
  hideSecondsDefault?: boolean;
}

function playGentleChime(enabled: boolean) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.9);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.9);
  } catch {
    // Web Audio blocked or unavailable
  }
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function MultiModeExerciseTimer({
  presets,
  initialPresetId,
  hideSecondsDefault = false,
}: Props) {
  const [selectedId, setSelectedId] = useState(
    initialPresetId && presets.some((p) => p.preset_id === initialPresetId)
      ? initialPresetId
      : presets[0]?.preset_id ?? '',
  );
  const preset = presets.find((p) => p.preset_id === selectedId) ?? presets[0];

  const [durationSec, setDurationSec] = useState(preset?.default_duration_sec ?? 180);
  const [status, setStatus] = useState<'idle' | 'running' | 'paused' | 'completed'>('idle');
  const [elapsedMs, setElapsedMs] = useState(0);
  const [chimeEnabled, setChimeEnabled] = useState(true);
  const [hideSeconds, setHideSeconds] = useState(hideSecondsDefault);

  const lastTickRef = useRef<number | null>(null);
  const lastPhaseIndexRef = useRef<number>(0);

  useEffect(() => {
    if (initialPresetId && presets.some((p) => p.preset_id === initialPresetId)) {
      setSelectedId(initialPresetId);
    }
  }, [initialPresetId, presets]);

  useEffect(() => {
    if (!preset) return;
    setDurationSec(preset.default_duration_sec);
    setStatus('idle');
    setElapsedMs(0);
    lastPhaseIndexRef.current = 0;
  }, [preset?.preset_id]);

  // Drift-free monotonic wall-clock delta timer (FR-07, FR-17)
  useEffect(() => {
    if (status !== 'running') {
      lastTickRef.current = null;
      return;
    }
    lastTickRef.current = Date.now();

    const interval = setInterval(() => {
      const now = Date.now();
      const delta = now - (lastTickRef.current ?? now);
      lastTickRef.current = now;

      setElapsedMs((prev) => {
        const next = prev + delta;
        if (next >= durationSec * 1000) {
          setStatus('completed');
          playGentleChime(chimeEnabled);
          if (preset) {
            api
              .logTimerCompletion({
                preset_id: preset.preset_id,
                mode: preset.mode,
                completed_seconds: durationSec,
              })
              .catch(() => {});
          }
          return durationSec * 1000;
        }
        return next;
      });
    }, 200);

    return () => clearInterval(interval);
  }, [status, durationSec, chimeEnabled, preset]);

  if (!preset) return null;

  const elapsedSec = Math.floor(elapsedMs / 1000);
  const remainingSec = Math.max(0, durationSec - elapsedSec);
  const cycleSec = preset.phases.reduce((acc, p) => acc + p.seconds, 0);
  const cyclePos = elapsedSec % cycleSec;

  let acc = 0;
  let currentPhaseIdx = 0;
  let phaseElapsed = 0;
  for (let i = 0; i < preset.phases.length; i++) {
    const p = preset.phases[i];
    if (cyclePos < acc + p.seconds) {
      currentPhaseIdx = i;
      phaseElapsed = cyclePos - acc;
      break;
    }
    acc += p.seconds;
  }

  const currentPhase = preset.phases[currentPhaseIdx];
  const phaseProgressPct = Math.min(100, Math.round(((phaseElapsed + 1) / currentPhase.seconds) * 100));
  const totalProgressPct = Math.min(100, Math.round((elapsedMs / (durationSec * 1000)) * 100));

  if (status === 'running' && currentPhaseIdx !== lastPhaseIndexRef.current) {
    lastPhaseIndexRef.current = currentPhaseIdx;
    playGentleChime(chimeEnabled);
  }

  return (
    <section className="card-white" aria-label="Multi-Mode Guided Exercise Timer">
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 }}>
        <div>
          <span className="badge">{preset.mode.toUpperCase()} TIMER</span>
          <h2 style={{ fontSize: '1.35rem', margin: '8px 0 4px' }}>{preset.title}</h2>
          <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.92rem' }}>
            {preset.subtitle}
          </p>
        </div>

        <div style={{ minWidth: 220 }}>
          <label htmlFor="preset-select" style={{ fontSize: '0.82rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
            Choose Exercise Preset
          </label>
          <select
            id="preset-select"
            className="select"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
          >
            {presets.map((p) => (
              <option key={p.preset_id} value={p.preset_id}>
                [{p.mode}] {p.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Phase & Progress Visual */}
      <div
        style={{
          marginTop: 20,
          padding: 28,
          borderRadius: 16,
          background: 'var(--timer-bg)',
          border: '1px solid var(--border)',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <div
          style={{
            width: 156,
            height: 156,
            borderRadius: '50%',
            background: `conic-gradient(var(--accent) ${(status === 'completed' ? 100 : phaseProgressPct) * 3.6}deg, var(--track-bg) 0deg)`,
            display: 'grid',
            placeItems: 'center',
            marginBottom: 16,
            transition: 'transform 300ms ease',
            transform:
              status === 'running' && currentPhase.label.toLowerCase().includes('inhale')
                ? 'scale(1.06)'
                : 'scale(1)',
          }}
        >
          <div
            style={{
              width: 132,
              height: 132,
              borderRadius: '50%',
              background: 'var(--canvas)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 10,
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            {!hideSeconds ? (
              <div
                className="tabular-nums"
                style={{ fontSize: '2rem', fontWeight: 700, color: 'var(--accent)', lineHeight: 1.1 }}
              >
                {formatClock(remainingSec)}
              </div>
            ) : (
              <div style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--accent)' }}>
                {status === 'completed' ? 'Done' : 'Pacing'}
              </div>
            )}
            <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)', marginTop: 4 }} className="tabular-nums">
              {totalProgressPct}% complete
            </div>
          </div>
        </div>

        <div
          aria-live="polite"
          style={{ fontSize: '1.45rem', fontWeight: 700, color: 'var(--ink)' }}
        >
          {status === 'completed' ? 'Session Complete' : currentPhase.label}
        </div>
        {currentPhase.instruction && status !== 'completed' && (
          <p style={{ margin: '6px 0 0', color: 'var(--ink-muted)', maxWidth: 420 }}>
            {currentPhase.instruction}
          </p>
        )}
      </div>

      {/* Controls */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 16, alignItems: 'center' }}>
        {status === 'idle' || status === 'completed' ? (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setElapsedMs(0);
              lastPhaseIndexRef.current = 0;
              setStatus('running');
              playGentleChime(chimeEnabled);
            }}
          >
            {status === 'completed' ? 'Restart Timer' : 'Start Timer'}
          </button>
        ) : status === 'running' ? (
          <button type="button" className="btn btn-primary" onClick={() => setStatus('paused')}>
            Pause
          </button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={() => setStatus('running')}>
            Resume
          </button>
        )}

        {(status === 'running' || status === 'paused') && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setStatus('idle');
              setElapsedMs(0);
            }}
          >
            Stop &amp; Reset
          </button>
        )}

        <div style={{ display: 'flex', gap: 6, marginLeft: 'auto', flexWrap: 'wrap' }}>
          {[60, 180, 300, 600].map((sec) => (
            <button
              key={sec}
              type="button"
              className="pill-btn tabular-nums"
              aria-pressed={durationSec === sec}
              disabled={status === 'running'}
              onClick={() => {
                setDurationSec(sec);
                setElapsedMs(0);
              }}
            >
              {sec / 60}m
            </button>
          ))}
        </div>
      </div>

      {/* Comfort Toggles & Suitability Caution */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, marginTop: 16, fontSize: '0.88rem' }}>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={chimeEnabled}
            onChange={(e) => setChimeEnabled(e.target.checked)}
          />
          Gentle bell chime on phase change
        </label>
        <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={hideSeconds}
            onChange={(e) => setHideSeconds(e.target.checked)}
          />
          Hide ticking seconds (phase bar only)
        </label>
      </div>

      <div
        style={{
          marginTop: 14,
          padding: '10px 12px',
          borderRadius: 8,
          background: 'var(--amber-bg)',
          color: 'var(--amber-ink)',
          fontSize: '0.85rem',
        }}
      >
        <strong>Suitability Caution:</strong> {preset.caution_note}
        {preset.mobility_alternative && ` Alternative: ${preset.mobility_alternative}`}
      </div>
    </section>
  );
}
