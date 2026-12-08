import type { PoolConfig } from 'pg';
/** Config de connexion commune (app, scripts, tests). Supabase/hébergeurs managés : DATABASE_SSL=true.
 *  Sans DATABASE_CA, le certificat n'est pas vérifié (chiffré mais non authentifié) : fournir le CA de l'hébergeur en production. */
export function poolConfig(url: string | undefined): PoolConfig {
  const ssl = process.env.DATABASE_SSL === 'true'
    ? (process.env.DATABASE_CA ? { ca: process.env.DATABASE_CA.replace(/\\n/g, '\n') } : { rejectUnauthorized: false })
    : undefined;
  // Retire sslmode de l'URL : on pilote SSL via l'option ci-dessus (évite les ambiguïtés de vérification de pg).
  const clean = url?.replace(/([?&])sslmode=[^&]*&?/, '$1').replace(/[?&]$/, '');
  return { connectionString: clean, ssl, max: 10 };
}
