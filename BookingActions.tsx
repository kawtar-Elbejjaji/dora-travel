'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from './client-api';
import { useI18n } from './I18nProvider';

type Btn = { action: string; label: string; cls?: string; confirm?: string; needsSlot?: boolean };
/** Boutons d'action sur une demande. `base` = /api/v1/bookings ou /api/v1/partner/bookings. */
export function BookingActions({ base, id, buttons, altSlots = [] }: { base: string; id: string; buttons: Btn[]; altSlots?: { value: string; label: string }[] }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [busy, setBusy] = useState(false); const [err, setErr] = useState<string | null>(null);
  const [alt, setAlt] = useState(altSlots[0]?.value ?? ''); const [pickAlt, setPickAlt] = useState(false);
  const run = async (b: Btn) => {
    if (b.confirm && !window.confirm(b.confirm)) return;
    setBusy(true); setErr(null);
    const r = await api(`${base}/${id}/${b.action}`, { headers: { 'Accept-Language': locale }, body: b.needsSlot ? { counterStartsAt: alt } : {} });
    setBusy(false);
    if (!r.ok) setErr(r.code ?? 'INTERNAL');
    router.refresh();
  };
  return (
    <div>
      {err && <p role="alert" className="alert">{t(`err.${err}`) === `err.${err}` ? t('common.error') : t(`err.${err}`)}</p>}
      <div className="row">
        {buttons.map((b) => b.needsSlot
          ? <button key={b.action} type="button" className="btn ghost" disabled={busy || altSlots.length === 0} onClick={() => setPickAlt((v) => !v)} aria-expanded={pickAlt}>{b.label}</button>
          : <button key={b.action} type="button" className={`btn ${b.cls ?? ''}`} disabled={busy} onClick={() => run(b)}>{b.label}</button>)}
      </div>
      {pickAlt && (
        <div style={{ marginBlockStart: 8 }}>
          <label htmlFor={`alt-${id}`}>{t('partner.pickAlt')}</label>
          <select id={`alt-${id}`} value={alt} onChange={(e) => setAlt(e.target.value)}>{altSlots.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}</select>
          <p><button type="button" className="btn accent" disabled={busy} onClick={() => run(buttons.find((b) => b.needsSlot)!)}>{t('partner.counter')}</button></p>
        </div>
      )}
    </div>
  );
}
