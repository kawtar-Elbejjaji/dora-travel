import { route, json, clientIp } from '@/lib/api';
import { authenticate, loginSchema } from '@/server/auth-service';
import { createSession, SESSION_COOKIE, sessionCookieOptions } from '@/lib/auth';
import { rateLimit } from '@/lib/rate-limit';
import { AppError } from '@/lib/errors';
import { NextResponse } from 'next/server';

export const POST = route(async (req) => {
  const input = loginSchema.parse(await json(req));
  // limitation par adresse e-mail en plus de la limite par IP (anti-bourrage d'identifiants)
  if (!rateLimit(`login-email|${input.email}`, 8, 15 * 60_000)) throw new AppError('RATE_LIMITED');
  const id = await authenticate(input);
  const s = await createSession(id);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, s.token, sessionCookieOptions(s.maxAge));
  return res;
}, { write: true, limit: [20, 15 * 60_000] });
