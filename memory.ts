// MODE SANS BASE DE DONNÉES — mêmes règles métier que la version PostgreSQL, état en mémoire du processus.
// Tout est réinitialisé au redémarrage. Les fonctions sont synchrones après `ready()` : pas de course possible (Node mono-thread).
import { randomUUID } from 'node:crypto';
import { hash } from '@node-rs/argon2';
import { AppError } from '@/lib/errors';
import { env } from '@/lib/env';
import { nextStatus, generateReference, computeTotal, type BookingAction, type BookingStatus, type PriceSnapshot } from '@/domain/booking';
import { DESTINATIONS, CATEGORIES, EXPS, PARTNERS, DESC, DEMO_NOTE, INCL, EXCL, POLICY, L, DEMO_PASSWORD } from './demo-data';
import type { ExperienceCard, ExperienceDetail, SearchParams, Slot, Locale } from './catalog';
import type { BookingView } from './bookings';

interface MUser { id: string; email: string; passwordHash: string; displayName: string; role: 'traveler' | 'partner' | 'moderator' | 'admin'; locale: string; status: 'active' | 'suspended' }
interface MPartner { id: string; ownerUserId: string; displayName: string; status: 'active' | 'pending' | 'suspended'; isDemo: boolean }
interface MExp {
  id: string; slug: string; partnerId: string; destSlug: string; catSlug: string; priceMinor: number; currency: string; durationMinutes: number;
  capacity: number; lat: number; lng: number; languages: string[]; policy: Record<string, string>; isDemo: boolean; createdAt: number;
  rules: { weekday: number; time: string; capacity: number }[]; t: Record<string, { title: string; description: string; inclusions: string[]; exclusions: string[] }>;
}
interface MBooking {
  id: string; reference: string; travelerId: string; experienceId: string; startsAt: Date; participants: number; status: BookingStatus;
  counterStartsAt: Date | null; priceSnapshot: PriceSnapshot; note: string | null; idempotencyKey: string; expiresAt: Date; createdAt: Date;
}
interface State {
  users: MUser[]; sessions: Map<string, { userId: string; expiresAt: number }>; partners: MPartner[]; experiences: MExp[]; bookings: MBooking[];
  events: { bookingId: string; from: string | null; to: string; role: string; reason: string | null; at: Date }[];
  favorites: { userId: string; experienceId: string }[]; notifications: { userId: string; type: string; bookingId: string; at: Date }[];
}

const g = globalThis as unknown as { __doraMem?: Promise<State> };
const ready = (): Promise<State> => (g.__doraMem ??= init());
const li = (l: string) => Math.max(0, (L as readonly string[]).indexOf(l));

async function init(): Promise<State> {
  const pw = await hash(DEMO_PASSWORD);
  const mk = (email: string, displayName: string, role: MUser['role']): MUser => ({ id: randomUUID(), email, passwordHash: pw, displayName, role, locale: 'fr', status: 'active' });
  const users = [mk('voyageur@demo.dora.test', 'Voyageur Démo', 'traveler'), mk('voyageur2@demo.dora.test', 'Voyageur Démo 2', 'traveler'), mk('admin@demo.dora.test', 'Admin Démo', 'admin')];
  const partners: MPartner[] = PARTNERS.map((name, i) => {
    const u = mk(`partenaire${i + 1}@demo.dora.test`, name, 'partner'); users.push(u);
    return { id: randomUUID(), ownerUserId: u.id, displayName: name, status: 'active', isDemo: true };
  });
  const experiences: MExp[] = EXPS.map((e, idx) => ({
    id: randomUUID(), slug: e.slug, partnerId: partners[e.partner].id, destSlug: e.dest, catSlug: e.cat, priceMinor: e.mad * 100, currency: 'MAD',
    durationMinutes: e.min, capacity: e.cap, lat: e.lat, lng: e.lng, languages: ['fr', 'en'], isDemo: true, createdAt: idx,
    policy: Object.fromEntries(L.map((l, i) => [l, POLICY[i]])),
    rules: e.days.flatMap((weekday) => e.times.map((time) => ({ weekday, time, capacity: e.cap }))),
    t: Object.fromEntries(L.map((l, i) => [l, { title: e.t[i], description: `${DESC[e.cat][i]} ${DEMO_NOTE[i]}`, inclusions: INCL[i], exclusions: EXCL[i] }]))
  }));
  return { users, sessions: new Map(), partners, experiences, bookings: [], events: [], favorites: [], notifications: [] };
}

/* ---------- fuseau Africa/Casablanca (gère le décalage variable, ex. Ramadan) ---------- */
const TZ = 'Africa/Casablanca';
const fmt = new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
function casaParts(d: Date) {
  const p = Object.fromEntries(fmt.formatToParts(d).map((x) => [x.type, Number(x.value)]));
  return { y: p.year, m: p.month, d: p.day, hh: p.hour, mm: p.minute, wd: new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay(), ss: p.second };
}
const offsetMs = (ts: number) => { const p = casaParts(new Date(ts)); return Date.UTC(p.y, p.m - 1, p.d, p.hh, p.mm, p.ss) - Math.floor(ts / 1000) * 1000; };
function localToUtc(y: number, m: number, d: number, hh: number, mm: number): Date {
  const guess = Date.UTC(y, m - 1, d, hh, mm); const o = offsetMs(guess); let t = guess - o; const o2 = offsetMs(t); if (o2 !== o) t = guess - o2; return new Date(t);
}

function slotsFor(S: State, e: MExp): Slot[] {
  const now = Date.now(); const lead = env().BOOKING_MIN_LEAD_HOURS; const t0 = casaParts(new Date(now)); const out: Slot[] = [];
  for (let k = 0; k <= 21; k++) {
    const base = new Date(Date.UTC(t0.y, t0.m - 1, t0.d + k));
    const y = base.getUTCFullYear(), m = base.getUTCMonth() + 1, d = base.getUTCDate(), wd = base.getUTCDay();
    for (const r of e.rules.filter((x) => x.weekday === wd)) {
      const [hh, mm] = r.time.split(':').map(Number); const at = localToUtc(y, m, d, hh, mm);
      if (at.getTime() <= now + lead * 3600e3) continue;
      const taken = S.bookings.filter((b) => b.experienceId === e.id && b.status === 'confirmed' && b.startsAt.getTime() === at.getTime()).reduce((a, b) => a + b.participants, 0);
      out.push({ startsAt: at.toISOString(), remaining: r.capacity - taken });
    }
  }
  return out.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}
function ruleCapacity(e: MExp, at: Date): number | null {
  const p = casaParts(at); const hhmm = `${String(p.hh).padStart(2, '0')}:${String(p.mm).padStart(2, '0')}`;
  return e.rules.find((r) => r.weekday === p.wd && r.time === hhmm)?.capacity ?? null;
}

/* ---------- catalogue ---------- */
const tr = (e: MExp, l: Locale) => e.t[l] ?? e.t.fr;
const dest = (slug: string) => DESTINATIONS.find((d) => d.slug === slug)!;
const cat = (slug: string) => CATEGORIES.find((c) => c.slug === slug)!;
function haversineM(lat1: number, lng1: number, lat2: number, lng2: number) {
  const r = (x: number) => (x * Math.PI) / 180; const a = Math.sin(r(lat2 - lat1) / 2) ** 2 + Math.cos(r(lat1)) * Math.cos(r(lat2)) * Math.sin(r(lng2 - lng1) / 2) ** 2;
  return 6371008.8 * 2 * Math.asin(Math.sqrt(a));
}
function card(e: MExp, l: Locale, distM: number | null = null): ExperienceCard {
  return { id: e.id, slug: e.slug, title: tr(e, l).title, summary: tr(e, l).description.slice(0, 180), priceMinor: e.priceMinor, currency: e.currency, durationMinutes: e.durationMinutes,
    capacity: e.capacity, categorySlug: e.catSlug, categoryName: cat(e.catSlug).name[li(l)], destinationName: dest(e.destSlug).name[li(l)], lat: e.lat, lng: e.lng, isDemo: e.isDemo,
    distanceKm: distM == null ? null : Math.round(distM / 100) / 10 };
}
const published = (S: State) => S.experiences.filter((e) => S.partners.find((p) => p.id === e.partnerId)?.status === 'active');

export async function searchExperiences(p: SearchParams, locale: Locale) {
  const S = await ready(); const q = p.q?.trim().toLowerCase(); const hasGeo = p.lat != null && p.lng != null;
  let rows = published(S).map((e) => ({ e, d: hasGeo ? haversineM(p.lat!, p.lng!, e.lat, e.lng) : null })).filter(({ e, d }) => {
    if (q && ![e.t.fr, e.t[locale]].some((x) => x && (x.title.toLowerCase().includes(q) || x.description.toLowerCase().includes(q)))) return false;
    if (p.category && e.catSlug !== p.category) return false; if (p.destination && e.destSlug !== p.destination) return false;
    if (p.maxPriceMinor != null && e.priceMinor > p.maxPriceMinor) return false; if (p.maxDuration != null && e.durationMinutes > p.maxDuration) return false;
    if (p.language && !e.languages.includes(p.language)) return false;
    if (hasGeo && p.radiusKm && d! > p.radiusKm * 1000) return false; return true;
  });
  const cmp: Record<string, (a: any, b: any) => number> = {
    relevance: (a, b) => b.e.createdAt - a.e.createdAt, price_asc: (a, b) => a.e.priceMinor - b.e.priceMinor, price_desc: (a, b) => b.e.priceMinor - a.e.priceMinor,
    duration_asc: (a, b) => a.e.durationMinutes - b.e.durationMinutes, distance: (a, b) => a.d - b.d };
  rows.sort(p.sort === 'distance' && hasGeo ? cmp.distance : cmp[p.sort ?? 'relevance'] ?? cmp.relevance);
  const pageSize = Math.min(Math.max(p.pageSize ?? 12, 1), 50); const page = Math.max(p.page ?? 1, 1);
  return { items: rows.slice((page - 1) * pageSize, page * pageSize).map(({ e, d }) => card(e, locale, d)), total: rows.length, page, pageSize };
}
export async function getExperience(slugOrId: string, locale: Locale): Promise<ExperienceDetail | null> {
  const S = await ready(); const e = published(S).find((x) => x.slug === slugOrId || x.id === slugOrId); if (!e) return null;
  const t = tr(e, locale); const partner = S.partners.find((p) => p.id === e.partnerId)!;
  return { ...card(e, locale), description: t.description, inclusions: t.inclusions, exclusions: t.exclusions, languages: e.languages, accessibility: [],
    cancellationPolicy: e.policy[locale] ?? e.policy.fr ?? '', partnerName: partner.displayName, partnerIsDemo: partner.isDemo };
}
export async function listCategories(locale: Locale) { await ready(); return CATEGORIES.map((c) => ({ slug: c.slug, icon: c.icon, name: c.name[li(locale)] })); }
export async function listDestinations(locale: Locale) { await ready(); return [...DESTINATIONS].sort((a, b) => a.slug.localeCompare(b.slug)).map((d) => ({ slug: d.slug, name: d.name[li(locale)] })); }
export async function getSlots(experienceId: string): Promise<Slot[]> { const S = await ready(); const e = S.experiences.find((x) => x.id === experienceId); return e ? slotsFor(S, e) : []; }
export async function experienceIsPublished(id: string) { const S = await ready(); return published(S).some((e) => e.id === id); }
export async function setFavorite(userId: string, experienceId: string, on: boolean) {
  const S = await ready(); S.favorites = S.favorites.filter((f) => !(f.userId === userId && f.experienceId === experienceId));
  if (on && published(S).some((e) => e.id === experienceId)) S.favorites.unshift({ userId, experienceId });
}
export async function listFavorites(userId: string, locale: Locale) {
  const S = await ready(); return S.favorites.filter((f) => f.userId === userId).map((f) => S.experiences.find((e) => e.id === f.experienceId)!).filter(Boolean).map((e) => card(e, locale));
}
export async function isFavorite(userId: string, experienceId: string) { const S = await ready(); return S.favorites.some((f) => f.userId === userId && f.experienceId === experienceId); }

/* ---------- comptes ---------- */
export async function putSession(tokenHash: string, userId: string, expiresAt: number) { (await ready()).sessions.set(tokenHash, { userId, expiresAt }); }
export async function dropSession(tokenHash: string) { (await ready()).sessions.delete(tokenHash); }
export async function userBySession(tokenHash: string) {
  const S = await ready(); const s = S.sessions.get(tokenHash); if (!s || s.expiresAt < Date.now()) return null;
  const u = S.users.find((x) => x.id === s.userId); return u && u.status === 'active' ? { id: u.id, email: u.email, displayName: u.displayName, role: u.role, locale: u.locale } : null;
}
export async function userByEmail(email: string) { return (await ready()).users.find((u) => u.email.toLowerCase() === email.toLowerCase()) ?? null; }
export async function addTraveler(email: string, passwordHash: string, displayName: string, locale: string) {
  const S = await ready(); if (S.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) throw new AppError('EMAIL_TAKEN');
  const u: MUser = { id: randomUUID(), email, passwordHash, displayName, role: 'traveler', locale, status: 'active' }; S.users.push(u); return u.id;
}

/* ---------- réservations ---------- */
const iso = (d: Date | null) => (d ? d.toISOString() : null);
function view(S: State, b: MBooking, l: Locale): BookingView {
  const e = S.experiences.find((x) => x.id === b.experienceId)!;
  return { id: b.id, reference: b.reference, status: b.status, startsAt: b.startsAt.toISOString(), counterStartsAt: iso(b.counterStartsAt), participants: b.participants, note: b.note,
    priceSnapshot: b.priceSnapshot, expiresAt: b.expiresAt.toISOString(), createdAt: b.createdAt.toISOString(), experienceId: e.id, experienceSlug: e.slug,
    experienceTitle: tr(e, l).title, travelerName: S.users.find((u) => u.id === b.travelerId)?.displayName };
}
const log = (S: State, b: MBooking, from: string | null, to: string, role: string, reason?: string) => S.events.push({ bookingId: b.id, from, to, role, reason: reason ?? null, at: new Date() });
const notify = (S: State, userId: string, type: string, b: MBooking) => S.notifications.push({ userId, type, bookingId: b.id, at: new Date() });
const ownerOf = (S: State, b: MBooking) => S.partners.find((p) => p.id === S.experiences.find((e) => e.id === b.experienceId)!.partnerId)!.ownerUserId;

export async function createBookingRequest(i: { travelerId: string; experienceId: string; startsAt: string; participants: number; note?: string; idempotencyKey: string; locale: Locale }) {
  const S = await ready(); const startsAt = new Date(i.startsAt); if (Number.isNaN(startsAt.getTime())) throw new AppError('VALIDATION', 'startsAt invalide');
  const dup = S.bookings.find((b) => b.travelerId === i.travelerId && b.idempotencyKey === i.idempotencyKey);
  if (dup) return { booking: view(S, dup, i.locale), replayed: true };
  const e = published(S).find((x) => x.id === i.experienceId); if (!e) throw new AppError('NOT_FOUND');
  const slot = slotsFor(S, e).find((s) => new Date(s.startsAt).getTime() === startsAt.getTime());
  if (!slot) throw new AppError('SLOT_UNAVAILABLE'); if (slot.remaining < i.participants) throw new AppError('CAPACITY_EXCEEDED');
  const b: MBooking = { id: randomUUID(), reference: generateReference(), travelerId: i.travelerId, experienceId: e.id, startsAt, participants: i.participants, status: 'pending_partner', counterStartsAt: null,
    priceSnapshot: { unitPriceMinor: e.priceMinor, currency: e.currency, participants: i.participants, totalMinor: computeTotal(e.priceMinor, i.participants), experienceTitle: tr(e, i.locale).title,
      cancellationPolicy: e.policy[i.locale] ?? e.policy.fr ?? '', capturedAt: new Date().toISOString() },
    note: i.note?.slice(0, 500) ?? null, idempotencyKey: i.idempotencyKey, expiresAt: new Date(Date.now() + env().BOOKING_EXPIRY_HOURS * 3600e3), createdAt: new Date() };
  S.bookings.push(b); log(S, b, null, 'pending_partner', 'traveler'); notify(S, ownerOf(S, b), 'booking.requested', b);
  return { booking: view(S, b, i.locale), replayed: false };
}
export async function expireStaleBookings() {
  const S = await ready(); const now = new Date();
  for (const b of S.bookings) if (['pending_partner', 'counterproposed'].includes(b.status) && b.expiresAt < now) { const from = b.status; b.status = 'expired'; log(S, b, from, 'expired', 'system', 'no_response'); notify(S, b.travelerId, 'booking.expired', b); }
}
export async function act(side: 'partner' | 'traveler', i: { bookingId: string; userId: string; action: BookingAction; reason?: string; counterStartsAt?: string; locale: Locale }): Promise<BookingView> {
  const S = await ready(); const b = S.bookings.find((x) => x.id === i.bookingId);
  if (!b || (side === 'partner' ? ownerOf(S, b) : b.travelerId) !== i.userId) throw new AppError('NOT_FOUND');
  const e = S.experiences.find((x) => x.id === b.experienceId)!; const from = b.status; const to = nextStatus(from, i.action);
  if (['partner_accept', 'traveler_accept_counter'].includes(i.action) && b.expiresAt < new Date()) { b.status = 'expired'; log(S, b, from, 'expired', 'system', 'no_response'); throw new AppError('EXPIRED'); }
  let counter = b.counterStartsAt; let startsAt = b.startsAt;
  if (i.action === 'partner_counter') {
    if (!i.counterStartsAt) throw new AppError('VALIDATION', 'counterStartsAt requis'); const alt = new Date(i.counterStartsAt);
    const ok = slotsFor(S, e).find((s) => new Date(s.startsAt).getTime() === alt.getTime() && s.remaining >= b.participants);
    if (!ok || alt.getTime() === b.startsAt.getTime()) throw new AppError('SLOT_UNAVAILABLE'); counter = alt;
  }
  if (to === 'confirmed') {
    const slot = i.action === 'traveler_accept_counter' ? b.counterStartsAt! : b.startsAt; const cap = ruleCapacity(e, slot); if (cap == null) throw new AppError('SLOT_UNAVAILABLE');
    const taken = S.bookings.filter((x) => x.experienceId === e.id && x.status === 'confirmed' && x.startsAt.getTime() === slot.getTime() && x.id !== b.id).reduce((a, x) => a + x.participants, 0);
    if (taken + b.participants > cap) throw new AppError('CAPACITY_EXCEEDED'); startsAt = slot; counter = null;
  }
  if (i.action === 'partner_complete' && b.startsAt > new Date()) throw new AppError('NOT_YET');
  if (['traveler_decline_counter', 'traveler_cancel', 'partner_cancel', 'partner_reject'].includes(i.action)) counter = null;
  b.status = to; b.startsAt = startsAt; b.counterStartsAt = counter; log(S, b, from, to, side, i.reason);
  notify(S, side === 'partner' ? b.travelerId : ownerOf(S, b), `booking.${to}`, b);
  return view(S, b, i.locale);
}
export async function listTravelerBookings(userId: string, locale: Locale) {
  await expireStaleBookings(); const S = await ready();
  return S.bookings.filter((b) => b.travelerId === userId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).map((b) => view(S, b, locale));
}
export async function listPartnerBookings(userId: string, locale: Locale) {
  await expireStaleBookings(); const S = await ready();
  return S.bookings.filter((b) => ownerOf(S, b) === userId).sort((a, b) => Number(b.status === 'pending_partner') - Number(a.status === 'pending_partner') || a.startsAt.getTime() - b.startsAt.getTime()).map((b) => view(S, b, locale));
}
export async function getTravelerBooking(userId: string, id: string, locale: Locale) {
  const S = await ready(); const b = S.bookings.find((x) => x.id === id && x.travelerId === userId); if (!b) return null;
  return { booking: view(S, b, locale), events: S.events.filter((e) => e.bookingId === id).map((e) => ({ from_status: e.from, to_status: e.to, actor_role: e.role, reason: e.reason, created_at: e.at.toISOString() })) };
}
export async function getPartnerBooking(userId: string, id: string, locale: Locale) {
  const S = await ready(); const b = S.bookings.find((x) => x.id === id && ownerOf(S, x) === userId); return b ? view(S, b, locale) : null;
}
export async function unreadNotificationCount(userId: string) { return (await ready()).notifications.filter((n) => n.userId === userId).length; }
/** Test uniquement : force l'expiration d'une demande. */
export async function _testSetExpiry(id: string, d: Date) { const b = (await ready()).bookings.find((x) => x.id === id); if (b) b.expiresAt = d; }

/* ---------- vues de lecture (partenaire / admin) ---------- */
export async function partnerOffers(userId: string, locale: Locale) {
  const S = await ready(); const ids = S.partners.filter((p) => p.ownerUserId === userId).map((p) => p.id);
  return S.experiences.filter((e) => ids.includes(e.partnerId)).sort((a, b) => b.createdAt - a.createdAt).map((e) => ({
    id: e.id, slug: e.slug, status: 'published', title: tr(e, locale).title, priceMinor: e.priceMinor, currency: e.currency, categoryName: cat(e.catSlug).name[li(locale)] }));
}
const count = <T,>(rows: T[], key: (x: T) => string) => rows.reduce<Record<string, number>>((a, r) => { const k = key(r); a[k] = (a[k] ?? 0) + 1; return a; }, {});
export async function adminOverview() {
  const S = await ready();
  return { users: count(S.users, (u) => u.role),
    partners: S.partners.map((p) => ({ id: p.id, name: p.displayName, status: p.status, isDemo: p.isDemo, offers: S.experiences.filter((e) => e.partnerId === p.id).length })),
    offers: count(S.experiences, () => 'published'), bookings: count(S.bookings, (b) => b.status) };
}
