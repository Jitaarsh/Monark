import { NextResponse } from 'next/server';
import { COOKIE, cookieOptions, makeToken, passwordOk } from '@/lib/adminAuth';
import { rateLimit, clientIp } from '@/lib/rateLimit';

export async function POST(req) {
  if (!rateLimit(`login:${clientIp(req)}`, 8, 15 * 60 * 1000)) {
    return NextResponse.json({ success: false, error: 'Too many attempts. Try later.' }, { status: 429 });
  }
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false }, { status: 400 });
  }
  if (!passwordOk(body?.password)) {
    return NextResponse.json({ success: false, error: 'Wrong password' }, { status: 401 });
  }
  const res = NextResponse.json({ success: true });
  res.cookies.set(COOKIE, makeToken(), cookieOptions);
  return res;
}