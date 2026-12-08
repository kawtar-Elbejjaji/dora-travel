import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { formatDateTime, formatMoney, isLocale, translator, dayMonth } from '@/i18n';
import { currentUser } from '@/lib/auth';
import { listTravelerBookings } from '@/server/bookings';
import { StatusBadge } from '@/components/StatusBadge';

const TABS: Record<string, string[] | null> = { all: null, pending: ['pending_partner', 'counterproposed'], confirmed: ['confirmed'], completed: ['completed'], cancelled: ['cancelled', 'rejected', 'expired', 'no_show'] };

export default async function Bookings({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound();
  const user = await currentUser(); if (!user) redirect(`/${locale}/login?next=/${locale}/bookings`);
  if (user.role === 'partner') redirect(`/${locale}/partner`); if (user.role === 'admin' || user.role === 'moderator') redirect(`/${locale}/admin`);
  const t = translator(locale); const { tab: raw } = await searchParams; const tab = raw && raw in TABS ? raw : 'all';
  const all = await listTravelerBookings(user.id, locale); const filter = TABS[tab];
  const list = filter ? all.filter((b) => filter.includes(b.status)) : all;
  return (
    <div className="wrap" style={{ paddingBlock: '28px 8px' }}>
      <h1>{t('bookings.title')}</h1>
      <nav className="tabs" aria-label={t('bookings.title')}>{Object.keys(TABS).map((k) => (
        <Link key={k} className="chip" href={k === 'all' ? `/${locale}/bookings` : `/${locale}/bookings?tab=${k}`} aria-current={tab === k}>
          {t(`bookings.tab.${k}`)} <span className="small" style={{ opacity: .75 }}>({TABS[k] ? all.filter((b) => TABS[k]!.includes(b.status)).length : all.length})</span></Link>))}</nav>
      {list.length === 0 ? <div className="panel"><p>{t('bookings.empty')}</p><Link className="btn" href={`/${locale}/explore`}>{t('nav.explore')}</Link></div> : (
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(320px,1fr))' }}>{list.map((b) => { const d = dayMonth(b.startsAt, locale); return (
          <article key={b.id} className="bcard">
            <div className="datebox"><b>{d.day}</b><span>{d.mon}</span></div>
            <div style={{ minWidth: 0 }}><StatusBadge status={b.status} t={t} />
              <h2 className="h3" style={{ marginBlockStart: 6 }}><Link href={`/${locale}/bookings/${b.id}`}>{b.experienceTitle}</Link></h2>
              <span className="small muted">{formatDateTime(b.startsAt, locale)}</span><br />
              <span className="small">{b.participants} {t('bookings.people')} · <span className="price">{formatMoney(b.priceSnapshot.totalMinor, b.priceSnapshot.currency, locale)}</span></span><br />
              <span className="small muted">{t('bookings.reference')} : <span dir="ltr">{b.reference}</span></span></div>
          </article>); })}</div>
      )}
    </div>
  );
}
