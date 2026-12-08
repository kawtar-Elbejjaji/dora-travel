import { Pool } from 'pg';
import { poolConfig } from '../src/lib/db-config';
import { seedDemo, DEMO_PASSWORD } from './seed-data';

async function main() {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') throw new Error('Seed démo interdit en production (ALLOW_DEMO_SEED=true pour forcer).');
  const pool = new Pool(poolConfig(process.env.DATABASE_URL));
  await seedDemo(pool);
  await pool.end();
  console.log('Données de démonstration FICTIVES insérées.');
  console.log(`Comptes démo (dev uniquement) — mot de passe : ${DEMO_PASSWORD}`);
  console.log('  voyageur@demo.dora.test | partenaire1@demo.dora.test | partenaire2@demo.dora.test | partenaire3@demo.dora.test | admin@demo.dora.test');
}
main().catch((e) => { console.error(e); process.exit(1); });
