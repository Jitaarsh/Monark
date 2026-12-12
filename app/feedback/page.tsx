'use client';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';

type Question = { topic: string; question: string; options: string[] };
type Step = 'welcome' | 'rating' | 'questions' | 'review' | 'thanks';

const LABELS = ['', 'Very poor', 'Poor', 'Average', 'Good', 'Excellent'];

export default function FeedbackPage() {
  const [step, setStep] = useState<Step>('welcome');
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<number, string[]>>({});
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [googleUrl, setGoogleUrl] = useState('');
  const sessionId = useRef('');
  const [review, setReview] = useState('');
  const [reviewLoading, setReviewLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    sessionId.current = crypto.randomUUID();
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  async function pickRating(r: number) {
    setRating(r);
    setError('');
    setLoading(true);
    setAnswers({});
    try {
      const res = await fetch('/api/feedback/questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating: r }),
      });
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.questions)) throw new Error();
      setQuestions(data.questions);
      setStep('questions');
    } catch {
      setError('Could not load the questions. Please check your connection and tap a star again.');
    } finally {
      setLoading(false);
    }
  }

  function toggle(qi: number, opt: string) {
    setAnswers(prev => {
      const cur = prev[qi] || [];
      return { ...prev, [qi]: cur.includes(opt) ? cur.filter(o => o !== opt) : [...cur, opt] };
    });
  }

  const selected = questions
    .map((q, i) => ({ topic: q.topic, question: q.question, answers: answers[i] || [] }))
    .filter(s => s.answers.length > 0);

  async function loadReview() {
  setReview('');
  setCopied(false);
  setReviewLoading(true);
  try {
    const res = await fetch('/api/feedback/review', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rating, selected, comment }),
    });
    const data = await res.json();
    if (data.review) setReview(data.review);
  } catch {
    /* guest can still write their own */
  } finally {
    setReviewLoading(false);
  }
}

function legacyCopy(text: string) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  ta.setSelectionRange(0, text.length);
  try { document.execCommand('copy'); } catch {}
  document.body.removeChild(ta);
}

function copyReview() {
  const text = review.trim();
  if (!text) return;
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).catch(() => legacyCopy(text));
  } else {
    legacyCopy(text); // plain http (LAN testing) has no navigator.clipboard
  }
  setCopied(true);
}
  
  async function submit() {
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, selected, comment, sessionId: sessionId.current }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error();
      setGoogleUrl(data.googleUrl || '');
      setStep('thanks');
      loadReview();
    } catch {
      setError('Something went wrong while submitting. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const progress = { welcome: 0, rating: 25, questions: 50, review: 75, thanks: 100 }[step];

  return (
    <>
      <header className="fb-hero">
        <svg className="fb-arches" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <path d="M30 300V120a45 45 0 0 1 90 0V300M75 300V80M120 300V190a60 60 0 0 1 120 0V300M280 300V90a40 40 0 0 1 80 0V300M320 300V60" />
        </svg>
        <div className="fb-hero-in">
          <div className="fb-logo-wrap">
            <div className="fb-orb fb-o1" aria-hidden="true">
              <Image src="/logo-left.png" alt="" width={54} height={54} priority />
            </div>
            <Image src="/logo-monark.png" alt="Hotel Monark - AC Rooms" width={310} height={147} priority className="fb-logo" />
            <div className="fb-orb fb-o2" aria-hidden="true">
              <Image src="/logo-right.png" alt="" width={46} height={46} priority />
            </div>
          </div>
          <p className="fb-tag">Guest Feedback · <b>Tell us about your stay</b></p>
        </div>
        <svg className="fb-wave" viewBox="0 0 1440 70" preserveAspectRatio="none" aria-hidden="true">
          <path fill="#f5fbf6" d="M0 40C240 80 480 0 720 30s480 40 720 0v40H0z" />
        </svg>
      </header>

      <main className="fb-main">
        {step !== 'welcome' && step !== 'thanks' && (
          <div className="fb-progress" aria-hidden="true">
            <span style={{ width: `${progress}%` }} />
          </div>
        )}

        {step === 'welcome' && (
          <section className="fb-card fb-center">
            <h1>Thank you for staying with us!</h1>
            <p className="fb-sub">We&apos;d love to hear about your experience. Your feedback helps us improve. It takes less than a minute, and no sign-up is needed.</p>
            <button className="fb-btn" onClick={() => setStep('rating')}>Share My Experience</button>
          </section>
        )}

        {step === 'rating' && (
          <section className="fb-card fb-center">
            <h2>How was your stay?</h2>
            <p className="fb-sub">Tap a star to rate your overall experience.</p>
            <div className="fb-stars" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Overall rating">
              {[1, 2, 3, 4, 5].map(n => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={rating === n}
                  aria-label={`${n} star${n > 1 ? 's' : ''} – ${LABELS[n]}`}
                  className={`fb-star ${(hover || rating) >= n ? 'on' : ''}`}
                  disabled={loading}
                  onMouseEnter={() => setHover(n)}
                  onClick={() => pickRating(n)}
                >
                  ★
                </button>
              ))}
            </div>
            <p className="fb-rating-label">{loading ? 'Preparing your questions…' : LABELS[hover || rating] || ' '}</p>
            {error && <p className="fb-error">{error}</p>}
            <button className="fb-link" onClick={() => setStep('welcome')}>← Back</button>
          </section>
        )}

        {step === 'questions' && (
          <section>
            <div className="fb-card">
              <h2>Tell us about your experience</h2>
              <p className="fb-sub">Select whatever applies. Skip anything you don&apos;t want to answer.</p>
            </div>
            {questions.map((q, qi) => (
              <div className="fb-card fb-q" key={qi}>
                <span className="fb-topic">{q.topic}</span>
                <p className="fb-qtext">{q.question}</p>
                <div className="fb-chips">
                  {q.options.map(opt => {
                    const on = (answers[qi] || []).includes(opt);
                    return (
                      <button key={opt} type="button" aria-pressed={on} className={`fb-chip ${on ? 'on' : ''}`} onClick={() => toggle(qi, opt)}>
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            <div className="fb-card">
              <label htmlFor="fb-comment" className="fb-qtext">Anything else you&apos;d like to add? <span className="fb-opt">(optional)</span></label>
              <textarea
                id="fb-comment"
                className="fb-textarea"
                rows={4}
                maxLength={1000}
                placeholder="Write in your own words…"
                value={comment}
                onChange={e => setComment(e.target.value)}
              />
              <div className="fb-actions">
                <button className="fb-link" onClick={() => setStep('rating')}>← Change rating</button>
                <button className="fb-btn" onClick={() => setStep('review')}>Review</button>
              </div>
            </div>
          </section>
        )}

        {step === 'review' && (
          <section className="fb-card">
            <h2>Review your feedback</h2>
            <div className="fb-review-rating">
              <span className="fb-stars-static" aria-hidden="true">{'★'.repeat(rating)}<i>{'★'.repeat(5 - rating)}</i></span>
              <b>{LABELS[rating]}</b>
            </div>
            {selected.length === 0 && !comment.trim() && <p className="fb-sub">You haven&apos;t selected any topics. Only your rating will be sent.</p>}
            {selected.map(s => (
              <div className="fb-review-item" key={s.topic}>
                <span className="fb-topic">{s.topic}</span>
                <p>{s.answers.join(' · ')}</p>
              </div>
            ))}
            {comment.trim() && (
              <div className="fb-review-item">
                <span className="fb-topic">Your comment</span>
                <p>{comment.trim()}</p>
              </div>
            )}
            {error && <p className="fb-error">{error}</p>}
            <div className="fb-actions">
              <button className="fb-link" onClick={() => setStep('questions')} disabled={submitting}>← Edit</button>
              <button className="fb-btn" onClick={submit} disabled={submitting}>{submitting ? 'Submitting…' : 'Submit Feedback'}</button>
            </div>
          </section>
        )}

        {step === 'thanks' && (
  <section className="fb-card fb-center">
    <div className="fb-check" aria-hidden="true">✓</div>
    <h2>Thank you for sharing your experience!</h2>
    <p className="fb-sub">
      {rating <= 2
        ? 'We are sorry your stay did not meet expectations. Our management team will read your feedback carefully.'
        : 'Your feedback has been submitted and helps us improve our hospitality.'}
    </p>
    {googleUrl && (
      <div className="fb-review-box">
        <p className="fb-sub">Want to share it on Google too? We wrote a review from your answers. Edit it if you like.</p>
        {reviewLoading ? (
          <p className="fb-sub">Writing your review…</p>
        ) : (
          <textarea
            className="fb-textarea"
            rows={5}
            maxLength={700}
            value={review}
            onChange={e => { setReview(e.target.value); setCopied(false); }}
          />
        )}
        <a className="fb-btn fb-btn-orange" href={googleUrl} target="_blank" rel="noopener noreferrer" onClick={copyReview}>
          Copy review &amp; open Google
        </a>
        <p className="fb-sub">
          {copied ? '✓ Copied! Paste it in the Google review box and tap Post.' : 'It is copied automatically. Just paste it and tap Post.'}
        </p>
      </div>
    )}
  </section>
)}
      </main>
    </>
  );
}