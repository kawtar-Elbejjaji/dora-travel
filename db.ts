import { Pool, type PoolClient, type QueryResultRow } from 'pg';
import { env } from './env';
import { poolConfig } from './db-config';

const g = globalThis as unknown as { __doraPool?: Pool };
export function pool(): Pool {
  if (!env().DATABASE_URL) throw new Error('DATABASE_URL absent : mode sans base actif');
  if (!g.__doraPool) g.__doraPool = new Pool(poolConfig(env().DATABASE_URL));
  return g.__doraPool;
}
export async function query<T extends QueryResultRow = any>(text: string, params: unknown[] = []) {
  return pool().query<T>(text, params);
}
export type Tx = PoolClient;
export async function tx<T>(fn: (c: Tx) => Promise<T>): Promise<T> {
  const c = await pool().connect();
  try {
    await c.query('BEGIN');
    const out = await fn(c);
    await c.query('COMMIT');
    return out;
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}
