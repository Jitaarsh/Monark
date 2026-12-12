import { NextResponse } from 'next/server';
import { generateReview } from '@/lib/groq';
import { rateLimit, clientIp } from '@/lib/rateLimit';

const clean = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

export async function POST(req) {
  if (!rateLimit(`r:${clientIp(req)}`, 15, 10 * 60 * 1000)) {
    return NextResponse.json({ success: false }, { status: 429 });
  }
  const body = await req.json().catch(() => null);
  const rating = Number(body?.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ success: false }, { status: 400 });
  }
  const selected = (Array.isArray(body?.selected) ? body.selected : [])
    .slice(0, 5)
    .map(s => ({
      topic: clean(s?.topic, 40),
      answers: (Array.isArray(s?.answers) ? s.answers : []).slice(0, 5).map(a => clean(a, 50)).filter(Boolean),
    }))
    .filter(s => s.topic && s.answers.length);
  const comment = clean(body?.comment, 500);

  const review = await generateReview(rating, selected, comment);
  return NextResponse.json({ success: true, review });
}