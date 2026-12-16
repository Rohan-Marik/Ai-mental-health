import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="card-white" style={{ maxWidth: 560, margin: '0 auto' }}>
      <h1 style={{ fontSize: '1.5rem', marginTop: 0 }}>Page Not Found</h1>
      <p style={{ color: 'var(--ink-muted)' }}>
        The page you requested could not be found. You can return home or open Help Now anytime.
      </p>
      <div style={{ display: 'flex', gap: 10 }}>
        <Link href="/" className="btn btn-primary">
          Go Home
        </Link>
        <Link href="/help-now" className="btn btn-secondary">
          Open Help Now
        </Link>
      </div>
    </section>
  );
}
