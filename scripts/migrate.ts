import fs from 'node:fs';
import path from 'node:path';
import { Pool } from 'pg';
import { poolConfig } from '../src/lib/db-config';

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL manquant (voir .env.example)');
  const pool = new Pool(poolConfig(url));
  if (process.argv.includes('--reset')) {
    if (process.env.NODE_ENV === 'production') throw new Error('--reset interdit en production');
    // Supprime uniquement les tables de l'application (les extensions PostGIS restent en place).
    await pool.query(`DO $$ DECLARE r record; BEGIN
      FOR r IN SELECT tablename FROM pg_tables WHERE schemaname='public' AND tableowner = current_user LOOP
        EXECUTE 'DROP TABLE IF EXISTS public.' || quote_ident(r.tablename) || ' CASCADE';
      END LOOP; END $$;`);
    console.log('Tables applicatives réinitialisées.');
  }
  await pool.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
  const dir = path.join(process.cwd(), 'db', 'migrations');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) {
    const done = await pool.query('SELECT 1 FROM schema_migrations WHERE name=$1', [f]);
    if (done.rowCount) continue;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(fs.readFileSync(path.join(dir, f), 'utf8'));
      await client.query('INSERT INTO schema_migrations(name) VALUES ($1)', [f]);
      await client.query('COMMIT');
      console.log('Migration appliquée :', f);
    } catch (e) { await client.query('ROLLBACK'); throw e; } finally { client.release(); }
  }
  await pool.end();
}
main().catch((e) => { console.error(e); process.exit(1); });
