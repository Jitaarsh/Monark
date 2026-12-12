import { NextResponse } from 'next/server';
import { getFeedback } from '@/lib/db';
import { rateLimit, clientIp } from '@/lib/rateLimit';

const clean = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

export async function POST(req) {
  if (!rateLimit(`s:${clientIp(req)}`, 10, 10 * 60 * 1000)) {
    return NextResponse.json({ success: false }, { status: 429 });
  }
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false }, { status: 400 });
  }

  const rating = Number(body?.rating);
  const sessionId = clean(body?.sessionId, 64);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5 || sessionId.length < 8) {
    return NextResponse.json({ success: false }, { status: 400 });
  }

  const selected = (Array.isArray(body?.selected) ? body.selected : [])
    .slice(0, 5)
    .map(s => ({
      topic: clean(s?.topic, 40),
      question: clean(s?.question, 140),
      answers: (Array.isArray(s?.answers) ? s.answers : []).slice(0, 5).map(a => clean(a, 50)).filter(Boolean),
    }))
    .filter(s => s.topic && s.answers.length);
  const comment = typeof body?.comment === 'string' ? body.comment.trim().slice(0, 1000) : '';

  try {
    const col = await getFeedback();
    await col.insertOne({ sessionId, rating, selected, comment, reviewed: false, createdAt: new Date() });
  } catch (err) {
    // 11000 = same session submitted twice (double tap). Already stored, so treat as success.
    if (err?.code !== 11000) {
      console.error('Feedback save error:', err instanceof Error ? err.message : err);
      return NextResponse.json({ success: false }, { status: 500 });
    }
  }

  return NextResponse.json({ success: true, googleUrl: process.env.GOOGLE_REVIEW_URL || '' });
}