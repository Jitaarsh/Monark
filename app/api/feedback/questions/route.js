import { NextResponse } from 'next/server';
import { generateQuestions } from '@/lib/groq';
import { rateLimit, clientIp } from '@/lib/rateLimit';

export async function POST(req) {
  if (!rateLimit(`q:${clientIp(req)}`, 20, 10 * 60 * 1000)) {
    return NextResponse.json({ success: false }, { status: 429 });
  }
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false }, { status: 400 });
  }
  const rating = Number(body?.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ success: false }, { status: 400 });
  }
  const { questions } = await generateQuestions(rating);
  return NextResponse.json({ success: true, questions });
}