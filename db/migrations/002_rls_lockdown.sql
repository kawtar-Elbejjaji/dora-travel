-- Verrouillage pour Supabase (sans effet gênant sur un PostgreSQL classique).
-- Supabase expose le schéma public via une API (PostgREST) accessible avec la clé publique `anon`.
-- RLS activé SANS politique = aucun accès via cette API. Le serveur DORA se connecte avec le rôle propriétaire
-- (qui contourne le RLS) : l'application n'est pas affectée.
DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tableowner = current_user LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', r.tablename);
  END LOOP;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon';
    EXECUTE 'REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon';
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    EXECUTE 'REVOKE ALL ON ALL TABLES IN SCHEMA public FROM authenticated';
    EXECUTE 'REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM authenticated';
  END IF;
END $$;
-- RAPPEL : toute future table doit activer le RLS dans sa propre migration.
