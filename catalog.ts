import { query } from '@/lib/db';
import { isMemory } from '@/lib/env';
import * as mem from './memory';
import { env } from '@/lib/env';

export const LOCALES = ['fr', 'en', 'ar', 'de'] as const;
export type Locale = (typeof LOCALES)[number];

export interface ExperienceCard {
  id: string; slug: string; title: string; summary: string; priceMinor: number; currency: string;
  durationMinutes: number; capacity: number; categorySlug: string; categoryName: string;
  destinationName: string; lat: number; lng: number; isDemo: boolean; distanceKm: number | null;
}
export interface SearchParams {
  q?: string; category?: string; destination?: string; maxPriceMinor?: number; maxDuration?: number;
  language?: string; lat?: number; lng?: number; radiusKm?: number;
  sort?: 'relevance' | 'price_asc' | 'price_desc' | 'duration_asc' | 'distance'; page?: number; pageSize?: number;
}
const SORTS: Record<string, string> = { // liste blanche : jamais d'interpolation d'entrée utilisateur
  relevance: 'e.created_at DESC', price_asc: 'e.price_minor ASC', price_desc: 'e.price_minor DESC', duration_asc: 'e.duration_minutes ASC'
};
const escapeLike = (s: string) => s.replace(/[\\%_]/g, (m) => '\\' + m);

const CARD_SELECT = (loc: string) => `
  e.id, e.slug, COALESCE(tl.title, tf.title) AS title, left(COALESCE(tl.description, tf.description), 180) AS summary,
  e.price_minor, e.currency, e.duration_minutes, e.capacity, c.slug AS category_slug,
  COALESCE(c.name->>${loc}, c.name->>'fr') AS category_name, COALESCE(d.name->>${loc}, d.name->>'fr') AS destination_name,
  ST_Y(e.location::geometry) AS lat, ST_X(e.location::geometry) AS lng, e.is_demo`;
const CARD_FROM = (loc: string) => `
  FROM experiences e
  JOIN partners p ON p.id = e.partner_id AND p.status = 'active'
  JOIN categories c ON c.id = e.category_id
  JOIN destinations d ON d.id = e.destination_id
  JOIN experience_translations tf ON tf.experience_id = e.id AND tf.locale = 'fr'
  LEFT JOIN experience_translations tl ON tl.experience_id = e.id AND tl.locale = ${loc}`;

function mapCard(r: any): ExperienceCard {
  return {
    id: r.id, slug: r.slug, title: r.title, summary: r.summary, priceMinor: r.price_minor, currency: r.currency.trim(),
    durationMinutes: r.duration_minutes, capacity: r.capacity, categorySlug: r.category_slug, categoryName: r.category_name,
    destinationName: r.destination_name, lat: r.lat, lng: r.lng, isDemo: r.is_demo,
    distanceKm: r.distance_m == null ? null : Math.round(r.distance_m / 100) / 10
  };
}

export async function searchExperiences(p: SearchParams, locale: Locale) {
  if (isMemory()) return mem.searchExperiences(p, locale);
  const params: unknown[] = [locale];
  const add = (v: unknown) => (params.push(v), `$${params.length}`);
  const where = [`e.status = 'published'`];
  if (p.q?.trim()) { const l = add(`%${escapeLike(p.q.trim())}%`); where.push(`(tf.title ILIKE ${l} OR tf.description ILIKE ${l} OR tl.title ILIKE ${l} OR tl.description ILIKE ${l})`); }
  if (p.category) where.push(`c.slug = ${add(p.category)}`);
  if (p.destination) where.push(`d.slug = ${add(p.destination)}`);
  if (p.maxPriceMinor != null) where.push(`e.price_minor <= ${add(p.maxPriceMinor)}`);
  if (p.maxDuration != null) where.push(`e.duration_minutes <= ${add(p.maxDuration)}`);
  if (p.language) where.push(`${add(p.language)} = ANY(e.languages)`);
  const hasGeo = p.lat != null && p.lng != null;
  let distSel = 'NULL::float AS distance_m';
  if (hasGeo) {
    const pt = `ST_SetSRID(ST_MakePoint(${add(p.lng)}, ${add(p.lat)}), 4326)::geography`;
    distSel = `ST_Distance(e.location, ${pt}) AS distance_m`;
    if (p.radiusKm) where.push(`ST_DWithin(e.location, ${pt}, ${add(p.radiusKm * 1000)})`);
  }
  const sort = p.sort === 'distance' && hasGeo ? 'distance_m ASC' : SORTS[p.sort ?? 'relevance'] ?? SORTS.relevance;
  const pageSize = Math.min(Math.max(p.pageSize ?? 12, 1), 50);
  const page = Math.max(p.page ?? 1, 1);
  const whereSql = where.join(' AND ');
  const total = await query(`SELECT count(*)::int AS n ${CARD_FROM('$1')} WHERE ${whereSql}`, params);
  const rows = await query(
    `SELECT ${CARD_SELECT('$1')}, ${distSel} ${CARD_FROM('$1')} WHERE ${whereSql} ORDER BY ${sort}, e.id LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`, params);
  return { items: rows.rows.map(mapCard), total: total.rows[0].n as number, page, pageSize };
}

export interface ExperienceDetail extends ExperienceCard {
  description: string; inclusions: string[]; exclusions: string[]; languages: string[]; accessibility: string[];
  cancellationPolicy: string; partnerName: string; partnerIsDemo: boolean;
}
export async function getExperience(slugOrId: string, locale: Locale): Promise<ExperienceDetail | null> {
  if (isMemory()) return mem.getExperience(slugOrId, locale);
  const isUuid = /^[0-9a-f-]{36}$/i.test(slugOrId);
  const r = await query(
    `SELECT ${CARD_SELECT('$1')}, NULL::float AS distance_m, COALESCE(tl.description, tf.description) AS description,
       COALESCE(tl.inclusions, tf.inclusions) AS inclusions, COALESCE(tl.exclusions, tf.exclusions) AS exclusions,
       e.languages, e.accessibility, COALESCE(e.cancellation_policy->>$1, e.cancellation_policy->>'fr', '') AS cancellation_policy,
       p.display_name AS partner_name, p.is_demo AS partner_is_demo
     ${CARD_FROM('$1')} WHERE e.status='published' AND ${isUuid ? 'e.id::text' : 'e.slug'} = $2`, [locale, slugOrId]);
  const x = r.rows[0];
  if (!x) return null;
  return { ...mapCard(x), description: x.description, inclusions: x.inclusions, exclusions: x.exclusions, languages: x.languages,
    accessibility: x.accessibility, cancellationPolicy: x.cancellation_policy, partnerName: x.partner_name, partnerIsDemo: x.partner_is_demo };
}

export async function listCategories(locale: Locale) {
  if (isMemory()) return mem.listCategories(locale);
  const r = await query(`SELECT slug, icon, COALESCE(name->>$1, name->>'fr') AS name FROM categories ORDER BY position`, [locale]);
  return r.rows as { slug: string; icon: string; name: string }[];
}
export async function listDestinations(locale: Locale) {
  if (isMemory()) return mem.listDestinations(locale);
  const r = await query(`SELECT slug, COALESCE(name->>$1, name->>'fr') AS name FROM destinations ORDER BY slug`, [locale]);
  return r.rows as { slug: string; name: string }[];
}

export interface Slot { startsAt: string; remaining: number }
/** Source unique de vérité des créneaux réservables (règles hebdo, exceptions, places confirmées, préavis). Fuseau Africa/Casablanca. */
export async function getSlots(experienceId: string, db: { query: (text: string, params?: any[]) => Promise<{ rows: any[] }> } = { query }): Promise<Slot[]> {
  if (isMemory()) return mem.getSlots(experienceId);
  const lead = env().BOOKING_MIN_LEAD_HOURS;
  const r = await db.query(
    `WITH days AS (
       SELECT d::date AS day FROM generate_series((now() AT TIME ZONE 'Africa/Casablanca')::date::timestamp,
         ((now() AT TIME ZONE 'Africa/Casablanca')::date + 21)::timestamp, interval '1 day') d),
     slots AS (
       SELECT r.capacity, ((days.day + r.start_time) AT TIME ZONE 'Africa/Casablanca') AS starts_at
       FROM days JOIN availability_rules r ON r.experience_id = $1 AND r.weekday = EXTRACT(dow FROM days.day)::int
       LEFT JOIN availability_exceptions x ON x.experience_id = r.experience_id AND x.date = days.day AND x.closed
       WHERE x.date IS NULL)
     SELECT s.starts_at, s.capacity - COALESCE((SELECT sum(b.participants) FROM booking_requests b
         WHERE b.experience_id = $1 AND b.starts_at = s.starts_at AND b.status = 'confirmed'), 0)::int AS remaining
     FROM slots s WHERE s.starts_at > now() + ($2 || ' hours')::interval ORDER BY s.starts_at`, [experienceId, String(lead)]);
  return r.rows.map((x: any) => ({ startsAt: new Date(x.starts_at).toISOString(), remaining: x.remaining }));
}

export async function experienceIsPublished(id: string): Promise<boolean> {
  if (isMemory()) return mem.experienceIsPublished(id);
  return ((await query(`SELECT 1 FROM experiences WHERE id=$1 AND status='published'`, [id])).rowCount ?? 0) > 0;
}

export async function setFavorite(userId: string, experienceId: string, on: boolean) {
  if (isMemory()) return mem.setFavorite(userId, experienceId, on);
  if (on) await query(`INSERT INTO favorites(user_id, experience_id) SELECT $1, id FROM experiences WHERE id=$2 AND status='published' ON CONFLICT DO NOTHING`, [userId, experienceId]);
  else await query('DELETE FROM favorites WHERE user_id=$1 AND experience_id=$2', [userId, experienceId]);
}
export async function listFavorites(userId: string, locale: Locale) {
  if (isMemory()) return mem.listFavorites(userId, locale);
  const r = await query(`SELECT ${CARD_SELECT('$1')}, NULL::float AS distance_m ${CARD_FROM('$1')}
    JOIN favorites f ON f.experience_id = e.id AND f.user_id = $2 WHERE e.status='published' ORDER BY f.created_at DESC`, [locale, userId]);
  return r.rows.map(mapCard);
}
export async function isFavorite(userId: string, experienceId: string) {
  if (isMemory()) return mem.isFavorite(userId, experienceId);
  const r = await query('SELECT 1 FROM favorites WHERE user_id=$1 AND experience_id=$2', [userId, experienceId]);
  return (r.rowCount ?? 0) > 0;
}
