import { query, tx, type Tx } from '@/lib/db';
import { env, isMemory } from '@/lib/env';
import * as mem from './memory';
import { AppError } from '@/lib/errors';
import {
  type BookingAction, type BookingStatus, type PriceSnapshot,
  computeTotal, generateReference, nextStatus
} from '@/domain/booking';
import { getSlots, type Locale } from './catalog';

export interface BookingView {
  id: string; reference: string; status: BookingStatus; startsAt: string; counterStartsAt: string | null;
  participants: number; note: string | null; priceSnapshot: PriceSnapshot; expiresAt: string; createdAt: string;
  experienceId: string; experienceSlug: string; experienceTitle: string; travelerName?: string;
}
const VIEW_SELECT = `b.id, b.reference, b.status, b.starts_at, b.counter_starts_at, b.participants, b.note, b.price_snapshot,
  b.expires_at, b.created_at, e.id AS experience_id, e.slug AS experience_slug,
  COALESCE(tl.title, tf.title) AS experience_title, u.display_name AS traveler_name`;
const VIEW_FROM = `FROM booking_requests b JOIN experiences e ON e.id = b.experience_id
  JOIN partners p ON p.id = e.partner_id JOIN users u ON u.id = b.traveler_id
  JOIN experience_translations tf ON tf.experience_id = e.id AND tf.locale='fr'
  LEFT JOIN experience_translations tl ON tl.experience_id = e.id AND tl.locale = $1`;
const toView = (r: any): BookingView => ({
  id: r.id, reference: r.reference, status: r.status, startsAt: new Date(r.starts_at).toISOString(),
  counterStartsAt: r.counter_starts_at ? new Date(r.counter_starts_at).toISOString() : null,
  participants: r.participants, note: r.note, priceSnapshot: r.price_snapshot, expiresAt: new Date(r.expires_at).toISOString(),
  createdAt: new Date(r.created_at).toISOString(), experienceId: r.experience_id, experienceSlug: r.experience_slug,
  experienceTitle: r.experience_title, travelerName: r.traveler_name
});

async function lockSlot(c: Tx, experienceId: string, startsAt: Date) {
  await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 0))', [`${experienceId}|${startsAt.toISOString()}`]);
}
async function notify(c: Tx, userId: string, type: string, payload: object) {
  await c.query('INSERT INTO notifications(user_id, type, payload) VALUES ($1,$2,$3)', [userId, type, payload]);
}
async function logEvent(c: Tx, bookingId: string, from: string | null, to: string, actorId: string | null, role: string, reason?: string) {
  await c.query('INSERT INTO booking_events(booking_id, from_status, to_status, actor_user_id, actor_role, reason) VALUES ($1,$2,$3,$4,$5,$6)',
    [bookingId, from, to, actorId, role, reason ?? null]);
}

export interface CreateBookingInput {
  travelerId: string; experienceId: string; startsAt: string; participants: number; note?: string; idempotencyKey: string; locale: Locale;
}
/** Crée une DEMANDE (jamais une confirmation). Idempotente sur (voyageur, Idempotency-Key). */
export async function createBookingRequest(i: CreateBookingInput): Promise<{ booking: BookingView; replayed: boolean }> {
  if (isMemory()) return mem.createBookingRequest(i);
  const startsAt = new Date(i.startsAt);
  if (Number.isNaN(startsAt.getTime())) throw new AppError('VALIDATION', 'startsAt invalide');
  return tx(async (c) => {
    // Sérialise les soumissions concurrentes d'une même clé : la 2e voit la demande de la 1re (rejeu) au lieu de heurter l'unicité.
    await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1, 1))', [`idem|${i.travelerId}|${i.idempotencyKey}`]);
    const existing = await c.query('SELECT id FROM booking_requests WHERE traveler_id=$1 AND idempotency_key=$2', [i.travelerId, i.idempotencyKey]);
    if (existing.rowCount) return { booking: (await getBookingById(c, existing.rows[0].id, i.locale))!, replayed: true };

    const ex = await c.query(
      `SELECT e.id, e.price_minor, e.currency, COALESCE(e.cancellation_policy->>$2, e.cancellation_policy->>'fr', '') AS policy,
         COALESCE(tl.title, tf.title) AS title, p.owner_user_id
       FROM experiences e JOIN partners p ON p.id = e.partner_id AND p.status='active'
       JOIN experience_translations tf ON tf.experience_id=e.id AND tf.locale='fr'
       LEFT JOIN experience_translations tl ON tl.experience_id=e.id AND tl.locale=$2
       WHERE e.id=$1 AND e.status='published'`, [i.experienceId, i.locale]);
    const e = ex.rows[0];
    if (!e) throw new AppError('NOT_FOUND');
    await lockSlot(c, i.experienceId, startsAt);
    const slot = (await getSlots(i.experienceId, c)).find((s) => new Date(s.startsAt).getTime() === startsAt.getTime());
    if (!slot) throw new AppError('SLOT_UNAVAILABLE');
    if (slot.remaining < i.participants) throw new AppError('CAPACITY_EXCEEDED');

    const snapshot: PriceSnapshot = {
      unitPriceMinor: e.price_minor, currency: e.currency.trim(), participants: i.participants,
      totalMinor: computeTotal(e.price_minor, i.participants), experienceTitle: e.title,
      cancellationPolicy: e.policy, capturedAt: new Date().toISOString()
    };
    const ins = await c.query(
      `INSERT INTO booking_requests(reference, traveler_id, experience_id, starts_at, participants, status, price_snapshot, note, idempotency_key, expires_at)
       VALUES ($1,$2,$3,$4,$5,'pending_partner',$6,$7,$8, now() + ($9 || ' hours')::interval) RETURNING id`,
      [generateReference(), i.travelerId, i.experienceId, startsAt, i.participants, snapshot, i.note?.slice(0, 500) ?? null, i.idempotencyKey, String(env().BOOKING_EXPIRY_HOURS)]);
    const id = ins.rows[0].id as string;
    await logEvent(c, id, null, 'pending_partner', i.travelerId, 'traveler');
    await notify(c, e.owner_user_id, 'booking.requested', { bookingId: id });
    return { booking: (await getBookingById(c, id, i.locale))!, replayed: false };
  });
}

async function getBookingById(c: { query: (t: string, p?: any[]) => Promise<{ rows: any[] }> }, id: string, locale: Locale) {
  const r = await c.query(`SELECT ${VIEW_SELECT} ${VIEW_FROM} WHERE b.id = $2`, [locale, id]);
  return r.rows[0] ? toView(r.rows[0]) : null;
}

/** Passe en `expired` les demandes sans réponse. À appeler aussi depuis une tâche planifiée (TODO prod). */
export async function expireStaleBookings() {
  if (isMemory()) return mem.expireStaleBookings();
  await tx(async (c) => {
    const r = await c.query(`UPDATE booking_requests SET status='expired', updated_at=now()
      WHERE status IN ('pending_partner','counterproposed') AND expires_at < now() RETURNING id, status, traveler_id`);
    for (const b of r.rows) {
      await logEvent(c, b.id, 'pending_partner', 'expired', null, 'system', 'no_response');
      await notify(c, b.traveler_id, 'booking.expired', { bookingId: b.id });
    }
  });
}

type ActInput = { bookingId: string; userId: string; action: BookingAction; reason?: string; counterStartsAt?: string; locale: Locale };
/** Applique une transition. `side` : 'partner' (propriétaire de l'offre) ou 'traveler' (auteur de la demande). */
async function act(side: 'partner' | 'traveler', i: ActInput): Promise<BookingView> {
  if (isMemory()) return mem.act(side, i);
  let expired = false;
  const out = await tx(async (c) => {
    const probe = await c.query(
      `SELECT b.experience_id, b.starts_at, b.counter_starts_at, b.traveler_id, p.owner_user_id
       FROM booking_requests b JOIN experiences e ON e.id=b.experience_id JOIN partners p ON p.id=e.partner_id WHERE b.id=$1`, [i.bookingId]);
    const pr = probe.rows[0];
    // Autorisation par objet : 404 (et non 403) pour ne pas révéler l'existence d'une demande d'autrui.
    if (!pr || (side === 'partner' ? pr.owner_user_id : pr.traveler_id) !== i.userId) throw new AppError('NOT_FOUND');

    const targetSlot = new Date(i.action === 'traveler_accept_counter' ? pr.counter_starts_at : pr.starts_at);
    await lockSlot(c, pr.experience_id, targetSlot);
    const cur = (await c.query('SELECT * FROM booking_requests WHERE id=$1 FOR UPDATE', [i.bookingId])).rows[0];
    const to = nextStatus(cur.status, i.action);

    if (['partner_accept', 'traveler_accept_counter'].includes(i.action) && new Date(cur.expires_at) < new Date()) {
      await c.query(`UPDATE booking_requests SET status='expired', updated_at=now() WHERE id=$1`, [cur.id]);
      await logEvent(c, cur.id, cur.status, 'expired', null, 'system', 'no_response');
      expired = true; return null;
    }
    let startsAt: Date = cur.starts_at;
    let counter: Date | null = cur.counter_starts_at;
    if (i.action === 'partner_counter') {
      if (!i.counterStartsAt) throw new AppError('VALIDATION', 'counterStartsAt requis');
      const alt = new Date(i.counterStartsAt);
      const ok = (await getSlots(cur.experience_id, c)).find((s) => new Date(s.startsAt).getTime() === alt.getTime() && s.remaining >= cur.participants);
      if (!ok || alt.getTime() === new Date(cur.starts_at).getTime()) throw new AppError('SLOT_UNAVAILABLE');
      counter = alt;
    }
    if (to === 'confirmed') {
      const slot = i.action === 'traveler_accept_counter' ? new Date(cur.counter_starts_at) : new Date(cur.starts_at);
      const cap = await c.query(
        `SELECT capacity FROM availability_rules WHERE experience_id=$1 AND weekday = EXTRACT(dow FROM ($2::timestamptz AT TIME ZONE 'Africa/Casablanca'))::int
           AND start_time = ($2::timestamptz AT TIME ZONE 'Africa/Casablanca')::time`, [cur.experience_id, slot]);
      if (!cap.rowCount) throw new AppError('SLOT_UNAVAILABLE');
      const taken = await c.query(`SELECT COALESCE(sum(participants),0)::int AS n FROM booking_requests WHERE experience_id=$1 AND starts_at=$2 AND status='confirmed' AND id<>$3`, [cur.experience_id, slot, cur.id]);
      if (taken.rows[0].n + cur.participants > cap.rows[0].capacity) throw new AppError('CAPACITY_EXCEEDED');
      startsAt = slot; counter = null;
    }
    if (i.action === 'partner_complete' && new Date(cur.starts_at) > new Date()) throw new AppError('NOT_YET');
    if (['traveler_decline_counter', 'traveler_cancel', 'partner_cancel', 'partner_reject'].includes(i.action)) counter = null;

    await c.query('UPDATE booking_requests SET status=$2, starts_at=$3, counter_starts_at=$4, updated_at=now() WHERE id=$1', [cur.id, to, startsAt, counter]);
    await logEvent(c, cur.id, cur.status, to, i.userId, side, i.reason);
    await notify(c, side === 'partner' ? cur.traveler_id : pr.owner_user_id, `booking.${to}`, { bookingId: cur.id });
    return getBookingById(c, cur.id, i.locale);
  });
  if (expired) throw new AppError('EXPIRED');
  return out!;
}
export const partnerAct = (i: Omit<ActInput, 'action'> & { action: Extract<BookingAction, `partner_${string}`> }) => act('partner', i);
export const travelerAct = (i: Omit<ActInput, 'action'> & { action: Extract<BookingAction, `traveler_${string}`> }) => act('traveler', i);

export async function listTravelerBookings(userId: string, locale: Locale) {
  if (isMemory()) return mem.listTravelerBookings(userId, locale);
  await expireStaleBookings();
  const r = await query(`SELECT ${VIEW_SELECT} ${VIEW_FROM} WHERE b.traveler_id=$2 ORDER BY b.created_at DESC`, [locale, userId]);
  return r.rows.map(toView);
}
export async function listPartnerBookings(userId: string, locale: Locale) {
  if (isMemory()) return mem.listPartnerBookings(userId, locale);
  await expireStaleBookings();
  const r = await query(`SELECT ${VIEW_SELECT} ${VIEW_FROM} WHERE p.owner_user_id=$2 ORDER BY (b.status='pending_partner') DESC, b.starts_at ASC`, [locale, userId]);
  return r.rows.map(toView);
}
export async function getTravelerBooking(userId: string, id: string, locale: Locale) {
  if (isMemory()) return mem.getTravelerBooking(userId, id, locale);
  const r = await query(`SELECT ${VIEW_SELECT} ${VIEW_FROM} WHERE b.id=$2 AND b.traveler_id=$3`, [locale, id, userId]);
  if (!r.rows[0]) return null;
  const ev = await query(`SELECT from_status, to_status, actor_role, reason, created_at FROM booking_events WHERE booking_id=$1 ORDER BY id`, [id]);
  return { booking: toView(r.rows[0]), events: ev.rows as { from_status: string | null; to_status: string; actor_role: string; reason: string | null; created_at: string }[] };
}
export async function getPartnerBooking(userId: string, id: string, locale: Locale) {
  if (isMemory()) return mem.getPartnerBooking(userId, id, locale);
  const r = await query(`SELECT ${VIEW_SELECT} ${VIEW_FROM} WHERE b.id=$2 AND p.owner_user_id=$3`, [locale, id, userId]);
  return r.rows[0] ? toView(r.rows[0]) : null;
}
export async function unreadNotificationCount(userId: string) {
  if (isMemory()) return mem.unreadNotificationCount(userId);
  const r = await query('SELECT count(*)::int AS n FROM notifications WHERE user_id=$1 AND read_at IS NULL', [userId]);
  return r.rows[0].n as number;
}
