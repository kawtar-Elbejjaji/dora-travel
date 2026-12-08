'use client';
import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from './client-api';
import { useI18n } from './I18nProvider';
import { formatDateTime, formatMoney } from '@/i18n';

export interface SlotOpt { startsAt: string; remaining: number }
export function BookingForm(p: { experienceId: string; slots: SlotOpt[]; unitPriceMinor: number; currency: string; capacity: number; loggedIn: boolean; role?: string }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [slot, setSlot] = useState(p.slots.find((s) => s.remaining > 0)?.startsAt ?? '');
  const [n, setN] = useState(1); const [note, setNote] = useState('');
  const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const key = useRef(crypto.randomUUID());   // une clé par « intention » : un double clic renvoie la même demande
  const remaining = useMemo(() => p.slots.find((s) => s.startsAt === slot)?.remaining ?? 0, [slot, p.slots]);
  const max = Math.max(1, Math.min(remaining, p.capacity));
  const fresh = () => { key.current = crypto.randomUUID(); setErr(null); };

  if (!p.loggedIn) return (<div className="book-panel"><h2 style={{ marginBlockStart: 0 }}>{t('req.title')}</h2><p>{t('req.loginRequired')}</p>
    <Link className="btn" href={`/${locale}/login`}>{t('nav.login')}</Link></div>);
  if (p.role && p.role !== 'traveler') return null;
  if (p.slots.length === 0) return (<div className="book-panel"><h2 style={{ marginBlockStart: 0 }}>{t('req.title')}</h2><p className="muted">{t('req.noSlots')}</p></div>);

  return (
    <form className="book-panel" noValidate onSubmit={async (e) => {
      e.preventDefault(); if (busy) return; setBusy(true); setErr(null);
      const r = await api('/api/v1/bookings', { headers: { 'Idempotency-Key': key.current, 'Accept-Language': locale }, body: { experienceId: p.experienceId, startsAt: slot, participants: n, note: note || undefined } });
      setBusy(false);
      if (!r.ok) { setErr(r.code ?? 'INTERNAL'); return; }
      router.push(`/${locale}/bookings/${r.data.booking.id}?sent=1`);
    }}>
      <h2 style={{ marginBlockStart: 0 }}>{t('req.title')}</h2>
      {err && <p role="alert" className="alert">{err === 'OFFLINE' ? t('common.offline') : (t(`err.${err}`) === `err.${err}` ? t('common.error') : t(`err.${err}`))}</p>}
      <label htmlFor="slot">{t('req.date')}</label>
      <select id="slot" value={slot} onChange={(e) => { setSlot(e.target.value); setN(1); fresh(); }}>
        {p.slots.map((s) => <option key={s.startsAt} value={s.startsAt} disabled={s.remaining < 1}>{formatDateTime(s.startsAt, locale)} — {t('req.remaining', { n: s.remaining })}</option>)}
      </select>
      <p className="small muted" style={{ margin: '4px 0 0' }}>{t('req.timezone')}</p>
      <label htmlFor="n">{t('req.participants')}</label>
      <input id="n" type="number" min={1} max={max} value={n} inputMode="numeric" onChange={(e) => { setN(Math.min(max, Math.max(1, Number(e.target.value) || 1))); fresh(); }} />
      <label htmlFor="note">{t('req.note')}</label>
      <textarea id="note" rows={3} maxLength={500} value={note} onChange={(e) => { setNote(e.target.value); fresh(); }} />
      <p style={{ fontSize: '1.1rem' }}><strong>{t('req.total')} : <span className="price">{formatMoney(p.unitPriceMinor * n, p.currency, locale)}</span></strong></p>
      <p className="small">{t('req.paymentNotice')}</p>
      <p className="alert info small">{t('req.requestNotice')}</p>
      <button className="btn block" type="submit" disabled={busy || !slot || remaining < 1}>{busy ? t('req.sending') : t('req.send')}</button>
    </form>
  );
}
