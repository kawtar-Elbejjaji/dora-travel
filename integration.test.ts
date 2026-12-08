import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { query } from '@/lib/db';
import { getSlots, searchExperiences, listCategories } from '@/server/catalog';
import { createBookingRequest, partnerAct, travelerAct, getTravelerBooking, getPartnerBooking } from '@/server/bookings';
import { registerTraveler, authenticate } from '@/server/auth-service';
import { listPartnerOffers, getAdminOverview } from '@/server/overview';
import { resetDb, userId, expId, closeDb } from './helpers';

let surf: string, traveler: string, traveler2: string, partner1: string, partner2: string;
let key = 0;
const req = (over: Partial<Parameters<typeof createBookingRequest>[0]> & { startsAt: string }) =>
  createBookingRequest({ travelerId: traveler, experienceId: surf, participants: 2, idempotencyKey: `k${++key}`, locale: 'fr', ...over });

beforeAll(async () => {
  await resetDb();
  surf = await expId('demo-initiation-surf-taghazout');
  traveler = await userId('voyageur@demo.dora.test'); traveler2 = await userId('voyageur2@demo.dora.test');
  partner1 = await userId('partenaire1@demo.dora.test'); partner2 = await userId('partenaire2@demo.dora.test');
});
afterAll(closeDb);

describe('catalogue et recherche (PostGIS)', () => {
  it('liste les catégories traduites avec repli sur le français', async () => {
    expect((await listCategories('de')).find((c) => c.slug === 'surf')?.name).toBe('Surfen');
  });
  it('filtre par catégorie, texte et pagination serveur', async () => {
    const r = await searchExperiences({ category: 'surf' }, 'fr');
    expect(r.total).toBe(1);
    const q = await searchExperiences({ q: 'hammam' }, 'en');
    expect(q.items.map((i) => i.slug)).toEqual(['demo-hammam-gommage']);
    const page = await searchExperiences({ pageSize: 3, page: 2 }, 'fr');
    expect(page.items).toHaveLength(3); expect(page.total).toBe(10);
  });
  it('proximité : rayon + distance triée', async () => {
    const r = await searchExperiences({ lat: 30.5446, lng: -9.7096, radiusKm: 10, sort: 'distance' }, 'fr');
    expect(r.items.length).toBeGreaterThan(0);
    expect(r.items.every((i) => i.distanceKm! <= 10)).toBe(true);
    expect(r.items.every((i) => ['taghazout'].includes(i.slug.split('-').pop()!) || i.destinationName)).toBe(true);
    const d = r.items.map((i) => i.distanceKm!); expect([...d].sort((a, b) => a - b)).toEqual(d);
  });
  it('résiste aux entrées hostiles (tri inconnu, LIKE, injection)', async () => {
    const r = await searchExperiences({ q: "%'; DROP TABLE experiences;--", sort: 'price_asc; DROP' as any }, 'fr');
    expect(r.total).toBe(0);
    expect((await searchExperiences({}, 'fr')).total).toBe(10);
  });
  it('affiche la traduction demandée (arabe) ', async () => {
    const r = await searchExperiences({ category: 'surf' }, 'ar');
    expect(r.items[0].title).toBe('درس تعلم ركوب الأمواج في تاغازوت');
  });
});

describe('demande de réservation', () => {
  it('crée une demande « pending_partner » avec instantané de prix, jamais « confirmed »', async () => {
    const [slot] = await getSlots(surf);
    const { booking, replayed } = await req({ startsAt: slot.startsAt });
    expect(replayed).toBe(false);
    expect(booking.status).toBe('pending_partner');
    expect(booking.priceSnapshot).toMatchObject({ unitPriceMinor: 35000, totalMinor: 70000, currency: 'MAD', participants: 2 });
    expect(booking.reference).toMatch(/^DORA-/);
  });
  it('refuse un créneau inexistant, trop proche ou une capacité dépassée', async () => {
    await expect(req({ startsAt: new Date(Date.now() + 3600e3).toISOString() })).rejects.toMatchObject({ code: 'SLOT_UNAVAILABLE' });
    const [slot] = await getSlots(surf);
    await expect(req({ startsAt: slot.startsAt, participants: 9 })).rejects.toMatchObject({ code: 'CAPACITY_EXCEEDED' });
  });
  it('idempotence : même clé = une seule demande, même en soumissions simultanées (double clic)', async () => {
    const slot = (await getSlots(surf))[2];
    const same = { startsAt: slot.startsAt, idempotencyKey: 'double-clic' };
    const [a, b, c] = await Promise.all([req(same), req(same), req(same)]);
    expect(new Set([a.booking.id, b.booking.id, c.booking.id]).size).toBe(1);
    const n = await query(`SELECT count(*)::int n FROM booking_requests WHERE idempotency_key='double-clic'`);
    expect(n.rows[0].n).toBe(1);
  });
});

describe('réponse partenaire et autorisation par objet', () => {
  it('seul le partenaire propriétaire peut répondre (IDOR → 404), le voyageur ne peut pas accepter', async () => {
    const slot = (await getSlots(surf))[3];
    const { booking } = await req({ startsAt: slot.startsAt });
    await expect(partnerAct({ bookingId: booking.id, userId: partner2, action: 'partner_accept', locale: 'fr' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(partnerAct({ bookingId: booking.id, userId: traveler, action: 'partner_accept', locale: 'fr' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(await getTravelerBooking(traveler2, booking.id, 'fr')).toBeNull();      // autre voyageur
    expect(await getPartnerBooking(partner2, booking.id, 'fr')).toBeNull();        // autre partenaire
    const ok = await partnerAct({ bookingId: booking.id, userId: partner1, action: 'partner_accept', locale: 'fr' });
    expect(ok.status).toBe('confirmed');
    const detail = await getTravelerBooking(traveler, booking.id, 'fr');
    expect(detail!.events.map((e) => e.to_status)).toEqual(['pending_partner', 'confirmed']);
    await expect(partnerAct({ bookingId: booking.id, userId: partner1, action: 'partner_reject', locale: 'fr' })).rejects.toMatchObject({ code: 'INVALID_TRANSITION' });
  });

  it('capacité : deux acceptations simultanées dépassant la capacité → une seule confirmée', async () => {
    const slot = (await getSlots(surf))[5];
    const a = await req({ startsAt: slot.startsAt, participants: 5 });
    const b = await createBookingRequest({ travelerId: traveler2, experienceId: surf, startsAt: slot.startsAt, participants: 5, idempotencyKey: 'x', locale: 'fr' });
    const res = await Promise.allSettled([
      partnerAct({ bookingId: a.booking.id, userId: partner1, action: 'partner_accept', locale: 'fr' }),
      partnerAct({ bookingId: b.booking.id, userId: partner1, action: 'partner_accept', locale: 'fr' })
    ]);
    expect(res.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const rejected = res.find((r) => r.status === 'rejected') as PromiseRejectedResult;
    expect(rejected.reason.code).toBe('CAPACITY_EXCEEDED');
    const sum = await query(`SELECT COALESCE(sum(participants),0)::int n FROM booking_requests WHERE experience_id=$1 AND starts_at=$2 AND status='confirmed'`, [surf, slot.startsAt]);
    expect(sum.rows[0].n).toBe(5);
  });

  it('contre-proposition : acceptée par le voyageur → confirmed sur le nouveau créneau', async () => {
    const slots = await getSlots(surf);
    const { booking } = await req({ startsAt: slots[6].startsAt });
    const c = await partnerAct({ bookingId: booking.id, userId: partner1, action: 'partner_counter', counterStartsAt: slots[7].startsAt, locale: 'fr' });
    expect(c.status).toBe('counterproposed');
    await expect(travelerAct({ bookingId: booking.id, userId: traveler2, action: 'traveler_accept_counter', locale: 'fr' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    const done = await travelerAct({ bookingId: booking.id, userId: traveler, action: 'traveler_accept_counter', locale: 'fr' });
    expect(done.status).toBe('confirmed');
    expect(done.startsAt).toBe(slots[7].startsAt);
    expect(done.counterStartsAt).toBeNull();
  });

  it('refus d\'une contre-proposition vers un créneau inexistant', async () => {
    const slots = await getSlots(surf);
    const { booking } = await req({ startsAt: slots[8].startsAt });
    await expect(partnerAct({ bookingId: booking.id, userId: partner1, action: 'partner_counter', counterStartsAt: '2030-01-01T00:00:00Z', locale: 'fr' })).rejects.toMatchObject({ code: 'SLOT_UNAVAILABLE' });
  });

  it('demande expirée : acceptation impossible, état « expired » persisté', async () => {
    const { booking } = await req({ startsAt: (await getSlots(surf))[9].startsAt });
    await query(`UPDATE booking_requests SET expires_at = now() - interval '1 minute' WHERE id=$1`, [booking.id]);
    await expect(partnerAct({ bookingId: booking.id, userId: partner1, action: 'partner_accept', locale: 'fr' })).rejects.toMatchObject({ code: 'EXPIRED' });
    expect((await getTravelerBooking(traveler, booking.id, 'fr'))!.booking.status).toBe('expired');
  });

  it('annulation voyageur, et « completed » impossible avant la date du créneau', async () => {
    const { booking } = await req({ startsAt: (await getSlots(surf))[10].startsAt });
    await partnerAct({ bookingId: booking.id, userId: partner1, action: 'partner_accept', locale: 'fr' });
    await expect(partnerAct({ bookingId: booking.id, userId: partner1, action: 'partner_complete', locale: 'fr' })).rejects.toMatchObject({ code: 'NOT_YET' });
    const c = await travelerAct({ bookingId: booking.id, userId: traveler, action: 'traveler_cancel', locale: 'fr' });
    expect(c.status).toBe('cancelled');
  });
});

describe('comptes', () => {
  it('inscription, e-mail déjà pris (insensible à la casse), authentification', async () => {
    const id = await registerTraveler({ email: 'nouveau@example.test', password: 'MotDePasse-Solide-1', displayName: 'Nouveau', locale: 'fr' });
    await expect(registerTraveler({ email: 'NOUVEAU@example.test', password: 'MotDePasse-Solide-1', displayName: 'X', locale: 'fr' })).rejects.toMatchObject({ code: 'EMAIL_TAKEN' });
    expect(await authenticate({ email: 'nouveau@example.test', password: 'MotDePasse-Solide-1' })).toBe(id);
    await expect(authenticate({ email: 'nouveau@example.test', password: 'faux' })).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    await expect(authenticate({ email: 'inconnu@example.test', password: 'faux' })).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    const h = await query(`SELECT password_hash FROM users WHERE id=$1`, [id]);
    expect(h.rows[0].password_hash).toMatch(/^\$argon2id\$/);
  });
});

describe('vues de lecture partenaire / admin (SQL)', () => {
  it('offres du partenaire : seulement les siennes, avec statut réel', async () => {
    const o1 = await listPartnerOffers(partner1, 'fr'); const o2 = await listPartnerOffers(partner2, 'en');
    expect(o1.map((o) => o.slug).sort()).toEqual(['demo-initiation-surf-taghazout', 'demo-quad-taghazout', 'demo-yoga-plage-taghazout']);
    expect(o1.every((o) => o.status === 'published')).toBe(true);
    expect(o2).toHaveLength(3); expect(o2.some((o) => o1.some((x) => x.id === o.id))).toBe(false);
    expect((await listPartnerOffers(traveler, 'fr'))).toEqual([]);
  });
  it('vue admin : compteurs cohérents avec la base', async () => {
    const a = await getAdminOverview();
    const n = (await query('SELECT count(*)::int n FROM booking_requests')).rows[0].n;
    expect(Object.values(a.bookings).reduce((x, y) => x + y, 0)).toBe(n);
    expect(a.offers.published).toBe(10); expect(a.partners).toHaveLength(3); expect(a.partners.reduce((x, p) => x + p.offers, 0)).toBe(10);
    expect(a.users.admin).toBe(1); expect(a.users.partner).toBe(3);
  });
});
