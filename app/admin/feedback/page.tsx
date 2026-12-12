'use client';
import { useCallback, useEffect, useState } from 'react';

type Row = {
  id: string;
  rating: number;
  selected: { topic: string; question: string; answers: string[] }[];
  comment: string;
  reviewed: boolean;
  created_at: string;
};
type Stats = { total: number; average: number; low: number; low_unreviewed: number };
type Filter = 'low' | 'all';

export default function AdminFeedback() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [filter, setFilter] = useState<Filter>('low');
  const [rows, setRows] = useState<Row[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async (f: Filter) => {
    setError('');
    const res = await fetch(`/api/admin/feedback?filter=${f}`, { cache: 'no-store' });
    if (res.status === 401) return setAuthed(false);
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success) {
      setAuthed(true);
      return setError('Could not load feedback. Check DATABASE_URL.');
    }
    setAuthed(true);
    setRows(data.rows);
    setStats(data.stats);
  }, []);

  useEffect(() => {
    load(filter);
  }, [filter, load]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setLoginError('');
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setLoginError(data.error || 'Login failed');
    setPassword('');
    load(filter);
  }

  async function logout() {
    await fetch('/api/admin/logout', { method: 'POST' });
    setRows([]);
    setStats(null);
    setAuthed(false);
  }

  async function toggleReviewed(r: Row) {
    await fetch('/api/admin/feedback', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: r.id, reviewed: !r.reviewed }),
    });
    load(filter);
  }

  async function remove(id: string) {
    await fetch('/api/admin/feedback', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    setConfirmId(null);
    load(filter);
  }

  if (authed === null) return <p className="ad-wrap ad-muted">Loading…</p>;

  if (!authed) {
    return (
      <div className="ad-wrap ad-login">
        <form onSubmit={login} className="ad-card">
          <h1>Hotel Monark</h1>
          <p className="ad-muted">Feedback admin</p>
          <input type="password" autoComplete="current-password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)} />
          {loginError && <p className="ad-error">{loginError}</p>}
          <button className="ad-btn" type="submit">Log in</button>
        </form>
      </div>
    );
  }

  return (
    <div className="ad-wrap">
      <div className="ad-top">
        <h1>Guest Feedback</h1>
        <button className="ad-ghost" onClick={logout}>Log out</button>
      </div>

      {stats && (
        <div className="ad-stats">
          <div><b>{stats.total}</b><span>Total</span></div>
          <div><b>{stats.average.toFixed(1)}★</b><span>Average</span></div>
          <div><b>{stats.low}</b><span>1–2★</span></div>
          <div className={stats.low_unreviewed ? 'warn' : ''}><b>{stats.low_unreviewed}</b><span>To review</span></div>
        </div>
      )}

      <div className="ad-tabs">
        <button className={filter === 'low' ? 'on' : ''} onClick={() => setFilter('low')}>Needs attention (1–2★)</button>
        <button className={filter === 'all' ? 'on' : ''} onClick={() => setFilter('all')}>All feedback</button>
      </div>

      {error && <p className="ad-error">{error}</p>}
      {!error && rows.length === 0 && <p className="ad-muted ad-empty">Nothing here yet.</p>}

      {rows.map(r => (
        <article key={r.id} className={`ad-card ad-item ${r.rating <= 2 ? 'low' : ''} ${r.reviewed ? 'done' : ''}`}>
          <div className="ad-item-head">
            <span className="ad-stars" aria-label={`${r.rating} stars`}>{'★'.repeat(r.rating)}<i>{'★'.repeat(5 - r.rating)}</i></span>
            <time>{new Date(r.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</time>
            {r.reviewed && <span className="ad-badge">Reviewed</span>}
          </div>
          {r.selected.map(s => (
            <p key={s.topic} className="ad-line"><b>{s.topic}:</b> {s.answers.join(' · ')}</p>
          ))}
          {r.comment && <p className="ad-comment">“{r.comment}”</p>}
          {!r.selected.length && !r.comment && <p className="ad-muted">Rating only.</p>}
          <div className="ad-actions">
            <button className="ad-ghost" onClick={() => toggleReviewed(r)}>{r.reviewed ? 'Mark as new' : 'Mark reviewed'}</button>
            {confirmId === r.id ? (
              <>
                <button className="ad-danger" onClick={() => remove(r.id)}>Yes, delete</button>
                <button className="ad-ghost" onClick={() => setConfirmId(null)}>Cancel</button>
              </>
            ) : (
              <button className="ad-danger-ghost" onClick={() => setConfirmId(r.id)}>Delete</button>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}