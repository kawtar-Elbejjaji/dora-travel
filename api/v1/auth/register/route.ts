import { route, json, clientIp } from '@/lib/api';
import { registerSchema, registerTraveler } from '@/server/auth-service';
import { createSession, SESSION_COOKIE, sessionCookieOptions } from '@/lib/auth';
import { NextResponse } from 'next/server';

export const POST = route(async (req) => {
  const input = registerSchema.parse(await json(req));
  const id = await registerTraveler(input);
  const s = await createSession(id);
  const res = NextResponse.json({ ok: true }, { status: 201 });
  res.cookies.set(SESSION_COOKIE, s.token, sessionCookieOptions(s.maxAge));
  return res;
}, { write: true, limit: [5, 3600_000] });
