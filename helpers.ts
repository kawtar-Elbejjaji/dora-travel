import fs from 'node:fs';
import path from 'node:path';
import { pool, query } from '@/lib/db';
import { seedDemo } from '../scripts/seed-data';

export async function resetDb() {
  await query(`DO $$ DECLARE r record; BEGIN
    FOR r IN SELECT tablename FROM pg_tables WHERE schemaname='public' AND tableowner = current_user LOOP
      EXECUTE 'DROP TABLE IF EXISTS public.' || quote_ident(r.tablename) || ' CASCADE'; END LOOP; END $$;`);
  const dir = path.join(process.cwd(), 'db', 'migrations');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) await query(fs.readFileSync(path.join(dir, f), 'utf8'));
  await seedDemo(pool());
}
export const userId = async (email: string) => (await query('SELECT id FROM users WHERE email=$1', [email])).rows[0].id as string;
export const expId = async (slug: string) => (await query('SELECT id FROM experiences WHERE slug=$1', [slug])).rows[0].id as string;
export const closeDb = () => pool().end();
