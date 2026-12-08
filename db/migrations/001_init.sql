-- DORA — migration 001 : schéma fondation (identité, catalogue, disponibilités, réservations, audit)
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  password_hash text NOT NULL,
  display_name text NOT NULL,
  role text NOT NULL DEFAULT 'traveler' CHECK (role IN ('traveler','partner','moderator','admin')),
  locale text NOT NULL DEFAULT 'fr' CHECK (locale IN ('fr','en','ar','de')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended')),
  email_verified_at timestamptz,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_lower_uq ON users (lower(email));

CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sessions_user_idx ON sessions (user_id);

CREATE TABLE partners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id uuid NOT NULL REFERENCES users(id),
  display_name text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','suspended')),
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE destinations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name jsonb NOT NULL,                       -- {"fr":"…","en":"…","ar":"…","de":"…"}
  center geography(Point,4326) NOT NULL
);

CREATE TABLE categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name jsonb NOT NULL,
  icon text NOT NULL DEFAULT 'compass',
  position int NOT NULL DEFAULT 0
);

CREATE TABLE experiences (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  partner_id uuid NOT NULL REFERENCES partners(id),
  destination_id uuid NOT NULL REFERENCES destinations(id),
  category_id uuid NOT NULL REFERENCES categories(id),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','submitted','published','suspended')),
  price_minor integer NOT NULL CHECK (price_minor >= 0),   -- prix par personne en centimes
  currency char(3) NOT NULL DEFAULT 'MAD',
  duration_minutes integer NOT NULL CHECK (duration_minutes > 0),
  capacity integer NOT NULL CHECK (capacity > 0),          -- places max par créneau
  location geography(Point,4326) NOT NULL,
  languages text[] NOT NULL DEFAULT '{}',
  accessibility text[] NOT NULL DEFAULT '{}',
  cancellation_policy jsonb NOT NULL DEFAULT '{}',          -- textes par langue, À VALIDER juridiquement
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX experiences_location_gix ON experiences USING gist (location);
CREATE INDEX experiences_filter_idx ON experiences (status, destination_id, category_id);

CREATE TABLE experience_translations (
  experience_id uuid NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
  locale text NOT NULL CHECK (locale IN ('fr','en','ar','de')),
  title text NOT NULL,
  description text NOT NULL,
  inclusions text[] NOT NULL DEFAULT '{}',
  exclusions text[] NOT NULL DEFAULT '{}',
  PRIMARY KEY (experience_id, locale)
);
CREATE INDEX exp_tr_title_trgm ON experience_translations USING gin (title gin_trgm_ops);
CREATE INDEX exp_tr_desc_trgm ON experience_translations USING gin (description gin_trgm_ops);

CREATE TABLE media_assets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  experience_id uuid NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
  url text NOT NULL,
  alt jsonb NOT NULL DEFAULT '{}',
  position int NOT NULL DEFAULT 0,
  rights_confirmed boolean NOT NULL DEFAULT false
);

-- Récurrence hebdomadaire (fuseau Africa/Casablanca) + exceptions de fermeture
CREATE TABLE availability_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  experience_id uuid NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
  weekday smallint NOT NULL CHECK (weekday BETWEEN 0 AND 6),  -- 0 = dimanche
  start_time time NOT NULL,
  capacity integer NOT NULL CHECK (capacity > 0),
  UNIQUE (experience_id, weekday, start_time)
);
CREATE TABLE availability_exceptions (
  experience_id uuid NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
  date date NOT NULL,
  closed boolean NOT NULL DEFAULT true,
  PRIMARY KEY (experience_id, date)
);

CREATE TABLE booking_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),           -- non devinable
  reference text NOT NULL UNIQUE,
  traveler_id uuid NOT NULL REFERENCES users(id),
  experience_id uuid NOT NULL REFERENCES experiences(id),
  starts_at timestamptz NOT NULL,
  participants integer NOT NULL CHECK (participants > 0),
  status text NOT NULL CHECK (status IN ('pending_partner','counterproposed','confirmed','rejected','cancelled','completed','no_show','expired')),
  counter_starts_at timestamptz,
  price_snapshot jsonb NOT NULL,                            -- prix/conditions figés à l'envoi
  note text,
  idempotency_key text NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (traveler_id, idempotency_key)
);
CREATE INDEX booking_slot_idx ON booking_requests (experience_id, starts_at, status);
CREATE INDEX booking_traveler_idx ON booking_requests (traveler_id, created_at DESC);

CREATE TABLE booking_events (
  id bigserial PRIMARY KEY,
  booking_id uuid NOT NULL REFERENCES booking_requests(id) ON DELETE CASCADE,
  from_status text,
  to_status text NOT NULL,
  actor_user_id uuid REFERENCES users(id),
  actor_role text NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX booking_events_idx ON booking_events (booking_id, id);

CREATE TABLE favorites (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  experience_id uuid NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, experience_id)
);

CREATE TABLE notifications (
  id bigserial PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}',
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_idx ON notifications (user_id, created_at DESC);

CREATE TABLE audit_log (
  id bigserial PRIMARY KEY,
  actor_user_id uuid REFERENCES users(id),
  action text NOT NULL,
  entity text NOT NULL,
  entity_id text,
  meta jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);
