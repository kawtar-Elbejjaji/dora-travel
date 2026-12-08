import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { AppError } from './errors';
import { assertSameOrigin, currentUser, requireRole, type Role, type SessionUser } from './auth';
import { rateLimit } from './rate-limit';
import { LOCALES, type Locale } from '@/server/catalog';

export const clientIp = (req: Request) => req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
export function localeOf(req: Request): Locale {
  const q = new URL(req.url).searchParams.get('locale');
  if (q && (LOCALES as readonly string[]).includes(q)) return q as Locale;
  const h = (req.headers.get('accept-language') ?? '').slice(0, 2).toLowerCase();
  return (LOCALES as readonly string[]).includes(h) ? (h as Locale) : 'fr';
}
export async function json<T>(req: Request): Promise<T> {
  try { return (await req.json()) as T; } catch { throw new AppError('VALIDATION', 'Corps JSON invalide'); }
}
/** Enveloppe commune : erreurs structurées, jamais de stack ni de détail interne dans la réponse. */
export function route(fn: (req: Request, ctx: any) => Promise<Response | object>, opts: { write?: boolean; role?: Role[]; limit?: [number, number] } = {}) {
  return async (req: Request, ctx: any) => {
    try {
      if (opts.write) assertSameOrigin(req);
      const [max, win] = opts.limit ?? (opts.write ? [60, 60_000] : [240, 60_000]);
      if (!rateLimit(`${new URL(req.url).pathname.split('/').slice(0, 4).join('/')}|${clientIp(req)}`, max, win)) throw new AppError('RATE_LIMITED');
      const out = await fn(req, ctx);
      return out instanceof Response ? out : NextResponse.json(out);
    } catch (e) {
      if (e instanceof AppError) return NextResponse.json({ error: { code: e.code, message: e.message, details: e.details } }, { status: e.status });
      if (e instanceof ZodError) return NextResponse.json({ error: { code: 'VALIDATION', message: 'Données invalides', details: e.issues.map((i) => ({ path: i.path.join('.'), message: i.message })) } }, { status: 422 });
      console.error('[api]', e instanceof Error ? e.message : e);
      return NextResponse.json({ error: { code: 'INTERNAL', message: 'Erreur interne' } }, { status: 500 });
    }
  };
}
export async function authed(...roles: Role[]): Promise<SessionUser> {
  const u = await currentUser();
  return roles.length ? requireRole(u, ...roles) : requireRole(u, 'traveler', 'partner', 'moderator', 'admin');
}
