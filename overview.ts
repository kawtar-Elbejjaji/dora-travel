// Lectures agrégées (partenaire / admin) — données réelles uniquement, aucune écriture.
import { query } from '@/lib/db';
import { isMemory } from '@/lib/env';
import * as mem from './memory';
import type { Locale } from './catalog';

export interface PartnerOffer { id: string; slug: string; status: string; title: string; priceMinor: number; currency: string; categoryName: string }
export async function listPartnerOffers(userId: string, locale: Locale): Promise<PartnerOffer[]> {
  if (isMemory()) return mem.partnerOffers(userId, locale);
  const r = await query(`SELECT e.id, e.slug, e.status, e.price_minor, e.currency, COALESCE(tl.title, tf.title) AS title, COALESCE(c.name->>$1, c.name->>'fr') AS category
    FROM experiences e JOIN partners p ON p.id = e.partner_id JOIN categories c ON c.id = e.category_id
    JOIN experience_translations tf ON tf.experience_id = e.id AND tf.locale='fr'
    LEFT JOIN experience_translations tl ON tl.experience_id = e.id AND tl.locale = $1
    WHERE p.owner_user_id = $2 ORDER BY e.created_at DESC`, [locale, userId]);
  return r.rows.map((x: any) => ({ id: x.id, slug: x.slug, status: x.status, title: x.title, priceMinor: x.price_minor, currency: x.currency.trim(), categoryName: x.category }));
}

export interface AdminOverview {
  users: Record<string, number>; offers: Record<string, number>; bookings: Record<string, number>;
  partners: { id: string; name: string; status: string; isDemo: boolean; offers: number }[];
}
export async function getAdminOverview(): Promise<AdminOverview> {
  if (isMemory()) return mem.adminOverview();
  const group = async (sql: string) => Object.fromEntries((await query(sql)).rows.map((r: any) => [r.k, r.n as number]));
  const [users, offers, bookings, partners] = await Promise.all([
    group('SELECT role AS k, count(*)::int AS n FROM users GROUP BY role'),
    group('SELECT status AS k, count(*)::int AS n FROM experiences GROUP BY status'),
    group('SELECT status AS k, count(*)::int AS n FROM booking_requests GROUP BY status'),
    query(`SELECT p.id, p.display_name, p.status, p.is_demo, (SELECT count(*) FROM experiences e WHERE e.partner_id = p.id)::int AS offers FROM partners p ORDER BY p.created_at`)]);
  return { users, offers, bookings, partners: partners.rows.map((p: any) => ({ id: p.id, name: p.display_name, status: p.status, isDemo: p.is_demo, offers: p.offers })) };
}
