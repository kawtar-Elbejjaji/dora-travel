import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { getSlots, searchExperiences, listCategories } from '@/server/catalog';
import { createBookingRequest, partnerAct, travelerAct, getTravelerBooking, getPartnerBooking } from '@/server/bookings';
import { registerTraveler, authenticate } from '@/server/auth-service';
import * as mem from '@/server/memory';
import { listPartnerOffers, getAdminOverview } from '@/server/overview';

const saved = process.env.DATA_MODE;
beforeAll(() => { process.env.DATA_MODE = 'memory'; });
afterAll(() => { if (saved === undefined) delete process.env.DATA_MODE; else process.env.DATA_MODE = saved; });

const login = async (email: string) => authenticate({ email, password: 'DemoDora#2026' });
let key = 0;
async function setup() {
  const surf = (await searchExperiences({ category: 'surf' }, 'fr')).items[0].id;
  const [t1, t2, p1, p2] = await Promise.all(['voyageur@demo.dora.test', 'voyageur2@demo.dora.test', 'partenaire1@demo.dora.test', 'partenaire2@demo.dora.test'].map(login));
  return { surf, t1, t2, p1, p2 };
}
const req = (o: any, i: Partial<Parameters<typeof createBookingRequest>[0]> & { startsAt: string }) =>
  createBookingRequest({ travelerId: o.t1, experienceId: o.surf, participants: 2, idempotencyKey: `m${++key}`, locale: 'fr', ...i });

describe('mode sans base de données', () => {
  it('catalogue : 10 offres, traductions, filtres, proximité', async () => {
    expect((await searchExperiences({}, 'fr')).total).toBe(10);
    expect((await listCategories('de')).find((c) => c.slug === 'surf')?.name).toBe('Surfen');
    expect((await searchExperiences({ category: 'surf' }, 'ar')).items[0].title).toBe('درس تعلم ركوب الأمواج في تاغازوت');
    expect((await searchExperiences({ q: 'hammam' }, 'en')).items.map((i) => i.slug)).toEqual(['demo-hammam-gommage']);
    expect((await searchExperiences({ q: "%'; DROP--" }, 'fr')).total).toBe(0);
    const near = await searchExperiences({ lat: 30.5446, lng: -9.7096, radiusKm: 10, sort: 'distance' }, 'fr');
    const d = near.items.map((i) => i.distanceKm!); expect(near.items.length).toBeGreaterThan(0); expect([...d].sort((a, b) => a - b)).toEqual(d);
    expect((await searchExperiences({ pageSize: 3, page: 2 }, 'fr')).items).toHaveLength(3);
  });
  it('créneaux dans le futur, triés, avec préavis', async () => {
    const o = await setup(); const s = await getSlots(o.surf);
    expect(s.length).toBeGreaterThan(20); expect(new Date(s[0].startsAt).getTime()).toBeGreaterThan(Date.now() + 11 * 3600e3);
    expect(s.map((x) => x.startsAt)).toEqual([...s].map((x) => x.startsAt).sort());
  });
  it('demande = pending_partner, idempotence (double clic), créneau/capacité invalides', async () => {
    const o = await setup(); const [slot, slot2] = await getSlots(o.surf);
    const { booking } = await req(o, { startsAt: slot.startsAt });
    expect(booking.status).toBe('pending_partner'); expect(booking.priceSnapshot.totalMinor).toBe(70000);
    const same = { startsAt: slot2.startsAt, idempotencyKey: 'dbl' };
    const [a, b, c] = await Promise.all([req(o, same), req(o, same), req(o, same)]);
    expect(new Set([a.booking.id, b.booking.id, c.booking.id]).size).toBe(1);
    await expect(req(o, { startsAt: new Date(Date.now() + 3600e3).toISOString() })).rejects.toMatchObject({ code: 'SLOT_UNAVAILABLE' });
    await expect(req(o, { startsAt: slot.startsAt, participants: 9 })).rejects.toMatchObject({ code: 'CAPACITY_EXCEEDED' });
  });
  it('autorisation par objet + workflow partenaire', async () => {
    const o = await setup(); const slot = (await getSlots(o.surf))[3];
    const { booking } = await req(o, { startsAt: slot.startsAt });
    await expect(partnerAct({ bookingId: booking.id, userId: o.p2, action: 'partner_accept', locale: 'fr' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(partnerAct({ bookingId: booking.id, userId: o.t1, action: 'partner_accept', locale: 'fr' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(await getTravelerBooking(o.t2, booking.id, 'fr')).toBeNull(); expect(await getPartnerBooking(o.p2, booking.id, 'fr')).toBeNull();
    expect((await partnerAct({ bookingId: booking.id, userId: o.p1, action: 'partner_accept', locale: 'fr' })).status).toBe('confirmed');
    await expect(partnerAct({ bookingId: booking.id, userId: o.p1, action: 'partner_reject', locale: 'fr' })).rejects.toMatchObject({ code: 'INVALID_TRANSITION' });
    expect((await getTravelerBooking(o.t1, booking.id, 'fr'))!.events.map((e) => e.to_status)).toEqual(['pending_partner', 'confirmed']);
  });
  it('capacité : 2 acceptations concurrentes dépassant la capacité → une seule', async () => {
    const o = await setup(); const slot = (await getSlots(o.surf))[5];
    const a = await req(o, { startsAt: slot.startsAt, participants: 5 });
    const b = await createBookingRequest({ travelerId: o.t2, experienceId: o.surf, startsAt: slot.startsAt, participants: 5, idempotencyKey: 'cap', locale: 'fr' });
    const r = await Promise.allSettled([a, b].map((x) => partnerAct({ bookingId: x.booking.id, userId: o.p1, action: 'partner_accept', locale: 'fr' })));
    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    expect((r.find((x) => x.status === 'rejected') as PromiseRejectedResult).reason.code).toBe('CAPACITY_EXCEEDED');
  });
  it('contre-proposition, annulation, expiration, completed interdit avant la date', async () => {
    const o = await setup(); const s = await getSlots(o.surf);
    const { booking } = await req(o, { startsAt: s[6].startsAt });
    expect((await partnerAct({ bookingId: booking.id, userId: o.p1, action: 'partner_counter', counterStartsAt: s[7].startsAt, locale: 'fr' })).status).toBe('counterproposed');
    await expect(travelerAct({ bookingId: booking.id, userId: o.t2, action: 'traveler_accept_counter', locale: 'fr' })).rejects.toMatchObject({ code: 'NOT_FOUND' });
    const done = await travelerAct({ bookingId: booking.id, userId: o.t1, action: 'traveler_accept_counter', locale: 'fr' });
    expect(done.status).toBe('confirmed'); expect(done.startsAt).toBe(s[7].startsAt); expect(done.counterStartsAt).toBeNull();
    await expect(partnerAct({ bookingId: booking.id, userId: o.p1, action: 'partner_complete', locale: 'fr' })).rejects.toMatchObject({ code: 'NOT_YET' });
    expect((await travelerAct({ bookingId: booking.id, userId: o.t1, action: 'traveler_cancel', locale: 'fr' })).status).toBe('cancelled');
    const exp = await req(o, { startsAt: s[9].startsAt }); await mem._testSetExpiry(exp.booking.id, new Date(Date.now() - 60_000));
    await expect(partnerAct({ bookingId: exp.booking.id, userId: o.p1, action: 'partner_accept', locale: 'fr' })).rejects.toMatchObject({ code: 'EXPIRED' });
    expect((await getTravelerBooking(o.t1, exp.booking.id, 'fr'))!.booking.status).toBe('expired');
  });
  it('comptes : inscription, e-mail déjà pris, authentification', async () => {
    const id = await registerTraveler({ email: 'nouveau@example.test', password: 'MotDePasse-Solide-1', displayName: 'Nouveau', locale: 'fr' });
    await expect(registerTraveler({ email: 'NOUVEAU@example.test', password: 'MotDePasse-Solide-1', displayName: 'X', locale: 'fr' })).rejects.toMatchObject({ code: 'EMAIL_TAKEN' });
    expect(await authenticate({ email: 'nouveau@example.test', password: 'MotDePasse-Solide-1' })).toBe(id);
    await expect(authenticate({ email: 'nouveau@example.test', password: 'faux' })).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
  });
  it('vues partenaire / admin : mêmes résultats que la version SQL', async () => {
    const o = await setup();
    const o1 = await listPartnerOffers(o.p1, 'fr');
    expect(o1.map((x) => x.slug).sort()).toEqual(['demo-initiation-surf-taghazout', 'demo-quad-taghazout', 'demo-yoga-plage-taghazout']);
    expect(await listPartnerOffers(o.t1, 'fr')).toEqual([]);
    const a = await getAdminOverview();
    expect(a.offers.published).toBe(10); expect(a.partners).toHaveLength(3); expect(a.users.admin).toBe(1); expect(a.users.partner).toBe(3);
  });
});
