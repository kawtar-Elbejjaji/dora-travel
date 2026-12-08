import { createHash, randomBytes } from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';
import { cookies } from 'next/headers';
import { query } from './db';
import { env, isMemory } from './env';
import * as mem from '@/server/memory';
import { AppError } from './errors';

export const SESSION_COOKIE = 'dora_session';
export type Role = 'traveler' | 'partner' | 'moderator' | 'admin';
export interface SessionUser { id: string; email: string; displayName: string; role: Role; locale: string }

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
export const hashPassword = (p: string) => hash(p); // argon2id par défaut
export const verifyPassword = (h: string, p: string) => verify(h, p).catch(() => false);

export async function createSession(userId: string) {
  const token = randomBytes(32).toString('base64url');
  const ttl = env().SESSION_TTL_HOURS;
  if (isMemory()) { await mem.putSession(sha256(token), userId, Date.now() + ttl * 3600e3); return { token, maxAge: ttl * 3600 }; }
  await query(`INSERT INTO sessions(token_hash, user_id, expires_at) VALUES ($1,$2, now() + ($3 || ' hours')::interval)`, [sha256(token), userId, String(ttl)]);
  return { token, maxAge: ttl * 3600 };
}
export async function destroySession(token: string) {
  if (isMemory()) return mem.dropSession(sha256(token));
  await query('DELETE FROM sessions WHERE token_hash=$1', [sha256(token)]);
}
export async function userFromToken(token: string | undefined): Promise<SessionUser | null> {
  if (!token) return null;
  if (isMemory()) return (await mem.userBySession(sha256(token))) as SessionUser | null;
  const r = await query(
    `SELECT u.id, u.email, u.display_name, u.role, u.locale FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash=$1 AND s.expires_at > now() AND u.status='active'`, [sha256(token)]);
  const u = r.rows[0];
  return u ? { id: u.id, email: u.email, displayName: u.display_name, role: u.role, locale: u.locale } : null;
}
export async function currentUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  return userFromToken(jar.get(SESSION_COOKIE)?.value);
}
export function sessionCookieOptions(maxAge: number) {
  return { httpOnly: true, sameSite: 'lax' as const, secure: env().SESSION_COOKIE_SECURE === 'true', path: '/', maxAge };
}
/** Protection CSRF complémentaire à SameSite=Lax : l'en-tête Origin d'une écriture doit correspondre à l'hôte. */
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get('origin');
  if (!origin) return;
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  if (new URL(origin).host !== host) throw new AppError('BAD_ORIGIN');
}
export function requireRole(u: SessionUser | null, ...roles: Role[]): SessionUser {
  if (!u) throw new AppError('UNAUTHORIZED');
  if (!roles.includes(u.role)) throw new AppError('FORBIDDEN');
  return u;
}
