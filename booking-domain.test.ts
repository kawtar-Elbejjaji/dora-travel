import { describe, it, expect } from 'vitest';
import { nextStatus, TRANSITIONS, generateReference, type BookingStatus, type BookingAction } from '@/domain/booking';

describe('machine à états des réservations', () => {
  it('confirmed n\'est atteignable que par acceptation partenaire ou acceptation de contre-proposition par le voyageur', () => {
    const toConfirmed = Object.entries(TRANSITIONS).filter(([, t]) => t.to === 'confirmed').map(([a]) => a).sort();
    expect(toConfirmed).toEqual(['partner_accept', 'traveler_accept_counter']);
  });
  it('un voyageur ne peut jamais produire partner_accept (acteurs distincts)', () => {
    expect(TRANSITIONS.partner_accept.actor).toBe('partner');
    expect(TRANSITIONS.traveler_cancel.actor).toBe('traveler');
  });
  it('les états terminaux n\'ont aucune sortie', () => {
    const terminal: BookingStatus[] = ['rejected', 'cancelled', 'completed', 'no_show', 'expired'];
    for (const s of terminal) for (const a of Object.keys(TRANSITIONS) as BookingAction[]) {
      expect(() => nextStatus(s, a)).toThrow();
    }
  });
  it('transitions nominales', () => {
    expect(nextStatus('pending_partner', 'partner_accept')).toBe('confirmed');
    expect(nextStatus('pending_partner', 'partner_counter')).toBe('counterproposed');
    expect(nextStatus('counterproposed', 'traveler_accept_counter')).toBe('confirmed');
    expect(nextStatus('confirmed', 'partner_complete')).toBe('completed');
    expect(() => nextStatus('confirmed', 'partner_accept')).toThrow(/INVALID_TRANSITION|impossible/);
  });
  it('références lisibles, uniques en pratique, sans caractères ambigus', () => {
    const refs = new Set(Array.from({ length: 500 }, generateReference));
    expect(refs.size).toBe(500);
    for (const r of refs) expect(r).toMatch(/^DORA-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/);
  });
});
