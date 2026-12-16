'use client';

import type { JournalEntry } from '@mindwell/contracts';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api, getAuthToken } from '@/lib/api';

export default function JournalPage() {
  const router = useRouter();
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);
  const [reflectingId, setReflectingId] = useState<string | null>(null);

  const load = () => {
    api.listJournal().then((r) => setEntries(r.items)).catch(() => {});
  };

  useEffect(() => {
    if (!getAuthToken()) {
      router.replace('/onboarding');
      return;
    }
    load();
  }, [router]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    setSaving(true);
    try {
      await api.createJournal({
        title: title.trim() || 'Private Reflection',
        body: body.trim(),
      });
      setTitle('');
      setBody('');
      load();
    } finally {
      setSaving(false);
    }
  };

  const handleReflect = async (id: string) => {
    setReflectingId(id);
    try {
      await api.reflectJournal(id);
      load();
    } finally {
      setReflectingId(null);
    }
  };

  const handleDelete = async (id: string) => {
    await api.deleteJournal(id);
    load();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <section className="card-white">
        <h1 style={{ fontSize: '1.6rem', margin: '0 0 6px' }}>Private Journal</h1>
        <p style={{ margin: 0, color: 'var(--ink-muted)' }}>
          Journal entries are encrypted at rest, excluded from analytics/logs, and never sent to AI
          unless you explicitly tap &ldquo;Reflect on this entry&rdquo;.
        </p>
      </section>

      <form onSubmit={handleSave} className="card" style={{ display: 'grid', gap: 12 }}>
        <input
          type="text"
          className="input"
          maxLength={120}
          placeholder="Optional title (e.g., Evening thoughts)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          className="textarea"
          maxLength={5000}
          required
          placeholder="Write privately (up to 5,000 characters)..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        <div>
          <button type="submit" className="btn btn-primary" disabled={saving || !body.trim()}>
            {saving ? 'Encrypting & Saving...' : 'Save Private Entry'}
          </button>
        </div>
      </form>

      <div style={{ display: 'grid', gap: 14 }}>
        {entries.map((entry) => (
          <article key={entry.entry_id} className="card-white">
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <h2 style={{ fontSize: '1.1rem', margin: 0 }}>{entry.title}</h2>
              <span style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                {new Date(entry.created_at).toLocaleString('en-IN')}
              </span>
            </div>
            <p style={{ whiteSpace: 'pre-wrap', margin: '10px 0' }}>{entry.body}</p>

            {entry.ai_reflection && (
              <div className="banner-disclosure" style={{ marginBottom: 12 }}>
                <strong>Opt-in Reflection:</strong> {entry.ai_reflection}
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={reflectingId === entry.entry_id}
                onClick={() => handleReflect(entry.entry_id)}
              >
                {reflectingId === entry.entry_id ? 'Reflecting...' : 'Reflect on this entry (Opt-in AI)'}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => handleDelete(entry.entry_id)}
              >
                Delete Entry
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
