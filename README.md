# DORA — Web app / PWA touristique (pilote Agadir–Souss-Massa)

Lot 1 « fondations + découverte + demande de réservation » — **MVP partiel, voir `docs/TODO.md`** pour ce qui n'est pas fait.
Toutes les offres, partenaires et prix du seed sont **fictifs** (badge « Données fictives » dans l'UI).

## Stack
Next.js 15 (App Router) · TypeScript 6 · PostgreSQL 16 + PostGIS · SQL migrations · Zod · Argon2id · Vitest.
Monolithe modulaire : `src/domain` (règles pures) · `src/server` (services) · `src/app/api/v1` (REST) · `src/app/[locale]` (UI).

## Essayer le site SANS base de données (le plus simple)
```bash
npm install
npm run dev          # http://localhost:3000 — aucune configuration requise
```
Sans `DATABASE_URL`, l'application tourne avec des **données en mémoire** : 10 offres fictives, comptes démo, mêmes règles métier (statuts, capacité, idempotence, droits).
**Limites :** tout est perdu à l'arrêt du serveur ; un seul processus ; pas pour la production. Pour passer à une vraie base plus tard : renseigner `DATABASE_URL` (voir Supabase plus bas), `npm run db:migrate && npm run db:seed` — aucun changement de code.

## Lancer en local avec PostgreSQL
```bash
# 1. PostgreSQL 16 + PostGIS requis. Créer la base et les extensions (en superutilisateur, une seule fois) :
#    CREATE USER dora WITH PASSWORD 'dora_dev_only' CREATEDB; CREATE DATABASE dora OWNER dora;
#    \c dora  →  CREATE EXTENSION postgis; CREATE EXTENSION pgcrypto; CREATE EXTENSION pg_trgm;
#    (idem pour une base dora_test, utilisée par les tests)
cp .env.example .env.local        # puis ajuster
npm install
npm run db:migrate && npm run db:seed
npm run dev                       # http://localhost:3000
```
Comptes démo (dev uniquement, mot de passe `DemoDora#2026`) : `voyageur@demo.dora.test`, `partenaire1..3@demo.dora.test`, `admin@demo.dora.test`.

## Utiliser Supabase comme base de données
1. Créer un projet Supabase (région proche de vos utilisateurs ; choisir en connaissance de cause pour la Loi 09-08 : région des données hors Maroc = transfert à faire valider).
2. *Database > Extensions* : activer `postgis`, `pgcrypto`, `pg_trgm`.
3. Copier `.env.example` en `.env.local` (lu automatiquement par `npm run dev`, `db:migrate` et `db:seed`). Utiliser l'URL du **Session pooler** (IPv4) ; si le mot de passe contient des caractères spéciaux (`@ : / # ?`), les encoder en URL. Renseigner `DATABASE_URL` (chaîne de connexion), `DATABASE_SSL=true`, puis `npm run db:migrate` (avec l'URL en port 5432) ; le seed démo est réservé aux environnements de test.
4. Vérifier dans *Authentication/Security Advisors* qu'aucune table n'est signalée « RLS disabled » (la migration 002 les verrouille).
5. Ne JAMAIS mettre la clé `service_role` dans le code client. Ce projet n'utilise ni la clé `anon` ni le client Supabase : l'accès se fait côté serveur uniquement.
6. Activer les sauvegardes (plan payant pour PITR) et **tester une restauration**.

## Tests et vérifications
```bash
npm run typecheck
npm test                  # unitaires (machine à états, i18n) + intégration PostgreSQL réelle (DATABASE_URL_TEST, base VIDÉE à chaque run)
npm run build && npm start
BASE=http://localhost:3000 scripts/smoke.sh   # parcours HTTP voyageur → partenaire
```

## Configuration manuelle requise
| Élément | Action |
|---|---|
| Google Maps | Créer une clé navigateur restreinte (référents HTTP + API Maps JavaScript), budget et alertes de quota ; la mettre dans `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`. **Non testé avec une vraie clé** ; sans clé, la liste fonctionne seule. |
| Production | `SESSION_COOKIE_SECURE=true`, HTTPS, base managée avec sauvegardes **et test de restauration**, secrets en coffre. Ne pas lancer le seed démo. |
| E-mails | Aucun envoi réel pour l'instant (voir TODO). |
| Juridique | CGU, confidentialité, politique d'annulation, Loi 09-08 / CNDP : à faire valider par un conseil local. |

## API (extrait) — préfixe `/api/v1`
`POST auth/register|login|logout`, `GET auth/me` · `GET experiences`, `experiences/:id`, `experiences/:id/slots` · `POST bookings` (en-tête `Idempotency-Key` obligatoire), `GET bookings/me|:id`, `POST bookings/:id/cancel|accept-counterproposal|decline-counterproposal` · `GET partner/bookings`, `POST partner/bookings/:id/accept|reject|counterproposal|complete|no-show|cancel` · `POST|DELETE favorites`.
Erreurs : `{ "error": { "code", "message" } }`.
