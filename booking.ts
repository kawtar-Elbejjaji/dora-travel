import { randomInt } from 'node:crypto';
import { AppError } from '@/lib/errors';

export type BookingStatus =
  | 'pending_partner' | 'counterproposed' | 'confirmed' | 'rejected'
  | 'cancelled' | 'completed' | 'no_show' | 'expired';
export type Actor = 'traveler' | 'partner' | 'system';
export type BookingAction =
  | 'partner_accept' | 'partner_reject' | 'partner_counter'
  | 'traveler_accept_counter' | 'traveler_decline_counter' | 'traveler_cancel'
  | 'partner_cancel' | 'partner_complete' | 'partner_no_show' | 'expire';

export const TRANSITIONS: Record<BookingAction, { actor: Actor; from: BookingStatus[]; to: BookingStatus }> = {
  partner_accept: { actor: 'partner', from: ['pending_partner'], to: 'confirmed' },
  partner_reject: { actor: 'partner', from: ['pending_partner'], to: 'rejected' },
  partner_counter: { actor: 'partner', from: ['pending_partner'], to: 'counterproposed' },
  traveler_accept_counter: { actor: 'traveler', from: ['counterproposed'], to: 'confirmed' },
  traveler_decline_counter: { actor: 'traveler', from: ['counterproposed'], to: 'cancelled' },
  traveler_cancel: { actor: 'traveler', from: ['pending_partner', 'counterproposed', 'confirmed'], to: 'cancelled' },
  partner_cancel: { actor: 'partner', from: ['confirmed'], to: 'cancelled' },
  partner_complete: { actor: 'partner', from: ['confirmed'], to: 'completed' },
  partner_no_show: { actor: 'partner', from: ['confirmed'], to: 'no_show' },
  expire: { actor: 'system', from: ['pending_partner', 'counterproposed'], to: 'expired' }
};

/** Seule source de vérité des transitions. Lève INVALID_TRANSITION si interdite. */
export function nextStatus(current: BookingStatus, action: BookingAction): BookingStatus {
  const t = TRANSITIONS[action];
  if (!t.from.includes(current)) {
    throw new AppError('INVALID_TRANSITION', `Action ${action} impossible depuis l'état ${current}`);
  }
  return t.to;
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sans 0/O/1/I
export function generateReference(): string {
  let s = '';
  for (let i = 0; i < 8; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return `DORA-${s.slice(0, 4)}-${s.slice(4)}`;
}

export interface PriceSnapshot {
  unitPriceMinor: number; currency: string; participants: number; totalMinor: number;
  experienceTitle: string; cancellationPolicy: string; capturedAt: string;
}
export const computeTotal = (unitMinor: number, participants: number) => unitMinor * participants;
