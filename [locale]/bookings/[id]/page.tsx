import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { formatDateTime, formatMoney, isLocale, translator } from '@/i18n';
import { currentUser } from '@/lib/auth';
import { getTravelerBooking } from '@/server/bookings';
import { StatusBadge } from '@/components/StatusBadge';
import { BookingActions } from '@/components/BookingActions';

export default async function BookingDetail({ params, searchParams }: { params: Promise<{ locale: string; id: string }>; searchParams: Promise<{ sent?: string }> }) {
  const { locale, id } = await params; if (!isLocale(locale)) notFound();
  const user = await currentUser(); if (!user) redirect(`/${locale}/login`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const r = await getTravelerBooking(user.id, id, locale); if (!r) notFound();
  const { sent } = await searchParams; const { booking: b, events } = r; const t = translator(locale);
  const help = t(`status.help.${b.status}`) !== `status.help.${b.status}` ? t(`status.help.${b.status}`) : null;
  const buttons = [
    ...(b.status === 'counterproposed' ? [{ action: 'accept-counterproposal', label: t('bookings.acceptCounter') }, { action: 'decline-counterproposal', label: t('bookings.declineCounter'), cls: 'ghost' }] : []),
    ...(['pending_partner', 'counterproposed', 'confirmed'].includes(b.status) ? [{ action: 'cancel', label: t('bookings.cancel'), cls: 'danger', confirm: t('bookings.confirmCancel') }] : [])
  ];
  return (
    <div className="wrap" style={{ paddingBlock: '24px 8px', maxWidth: 860 }}>
      <p><Link href={`/${locale}/bookings`}>← {t('bookings.title')}</Link></p>
      {sent === '1' && b.status === 'pending_partner' && (
        <div className="success" role="status">
          <svg viewBox="0 0 80 80" fill="none" aria-hidden="true"><circle cx="40" cy="40" r="36" fill="#0B514A" /><path d="M24 41l11 11 21-24" stroke="#E9B875" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <h2 style={{ marginBlockStart: 10 }}>{t('bookings.sent.title')}</h2><p className="muted">{t('bookings.sent.body')}</p>
          <Link className="btn dark" href={`/${locale}/bookings`}>{t('bookings.viewAll')}</Link>
        </div>)}
      <h1>{b.experienceTitle}</h1>
      <p><StatusBadge status={b.status} t={t} /></p>
      {help && <p className="alert info" role="status">{help}</p>}
      <div className="panel">
        <h2 style={{ fontSize: '1.15rem' }}>{t('bookings.details')}</h2>
        <dl className="kv">
          <dt>{t('bookings.reference')}</dt><dd dir="ltr">{b.reference}</dd>
          <dt>{t('req.date')}</dt><dd>{formatDateTime(b.startsAt, locale)}</dd>
          {b.counterStartsAt && (<><dt>{t('bookings.counterAt')}</dt><dd>{formatDateTime(b.counterStartsAt, locale)}</dd></>)}
          <dt>{t('req.participants')}</dt><dd>{b.participants}</dd>
          <dt>{t('req.total')}</dt><dd>{formatMoney(b.priceSnapshot.totalMinor, b.priceSnapshot.currency, locale)} ({formatMoney(b.priceSnapshot.unitPriceMinor, b.priceSnapshot.currency, locale)} {t('exp.perPerson')})</dd>
          {['pending_partner', 'counterproposed'].includes(b.status) && (<><dt>{t('bookings.expiresOn')}</dt><dd>{formatDateTime(b.expiresAt, locale)}</dd></>)}
          <dt>{t('exp.cancellation')}</dt><dd>{b.priceSnapshot.cancellationPolicy}</dd>
        </dl>
        <p className="small muted">{t('req.paymentNotice')} {t('bookings.cancelPolicyNote')}</p>
        {buttons.length > 0 && <BookingActions base="/api/v1/bookings" id={b.id} buttons={buttons} />}
      </div>
      <h2 style={{ marginBlockStart: 28 }}>{t('bookings.history')}</h2>
      <ol className="timeline">{events.map((e, i) => <li key={i}><StatusBadge status={e.to_status} t={t} /> <span className="small muted">{formatDateTime(new Date(e.created_at).toISOString(), locale)}</span></li>)}</ol>
    </div>
  );
}
