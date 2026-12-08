import { z } from 'zod';
import { query } from '@/lib/db';
import { AppError } from '@/lib/errors';
import { hashPassword, verifyPassword } from '@/lib/auth';
import { isMemory } from '@/lib/env';
import * as mem from './memory';

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(10, 'min 10').max(200),
  displayName: z.string().trim().min(2).max(80),
  locale: z.enum(['fr', 'en', 'ar', 'de']).default('fr')
});
export const loginSchema = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(200) });

export async function registerTraveler(input: z.infer<typeof registerSchema>) {
  if (isMemory()) return mem.addTraveler(input.email, await hashPassword(input.password), input.displayName, input.locale);
  const r = await query(
    `INSERT INTO users(email, password_hash, display_name, locale) VALUES ($1,$2,$3,$4)
     ON CONFLICT DO NOTHING RETURNING id`, [input.email, await hashPassword(input.password), input.displayName, input.locale]);
  if (!r.rowCount) throw new AppError('EMAIL_TAKEN');
  await query(`INSERT INTO audit_log(actor_user_id, action, entity, entity_id) VALUES ($1::uuid,'user.register','user',$1::text)`, [r.rows[0].id]);
  return r.rows[0].id as string;
}
const DUMMY_HASH = '$argon2id$v=19$m=19456,t=2,p=1$c29tZXNhbHRzb21lc2FsdA$Zm9vYmFyYmF6cXV4Zm9vYmFyYmF6cXV4Zm9vYmFyYmE';
export async function authenticate(input: z.infer<typeof loginSchema>) {
  if (isMemory()) {
    const u = await mem.userByEmail(input.email);
    const ok = await verifyPassword(u?.passwordHash ?? DUMMY_HASH, input.password);
    if (!u || !ok || u.status !== 'active') throw new AppError('INVALID_CREDENTIALS');
    return u.id;
  }
  const r = await query(`SELECT id, password_hash, status FROM users WHERE lower(email)=$1`, [input.email]);
  const u = r.rows[0];
  const ok = await verifyPassword(u?.password_hash ?? DUMMY_HASH, input.password); // temps constant (utilisateur inconnu)
  if (!u || !ok || u.status !== 'active') throw new AppError('INVALID_CREDENTIALS');
  await query(`INSERT INTO audit_log(actor_user_id, action, entity, entity_id) VALUES ($1::uuid,'user.login','user',$1::text)`, [u.id]);
  return u.id as string;
}
