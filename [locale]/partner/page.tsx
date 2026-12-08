import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { formatDateTime, formatMoney, isLocale, translator, initials, dayMonth } from '@/i18n';
import { currentUser } from '@/lib/auth';
import { listPartnerBookings } from '@/server/bookings';
import { listPartnerOffers } from '@/server/overview';
import { getSlots } from '@/server/catalog';
import { StatusBadge } from '@/components/StatusBadge';
import { BookingActions } from '@/components/BookingActions';

export default async function PartnerHome({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound();
  const t = translator(locale);
  const user = await currentUser(); if (!user) redirect(`/${locale}/login?next=/${locale}/partner`);
  if (user.role !== 'partner') return <div className="wrap" style={{ paddingBlock: 28 }}><div className="panel"><p role="alert">{t('partner.forbidden')}</p></div></div>;
  const [list, offers] = await Promise.all([listPartnerBookings(user.id, locale), listPartnerOffers(user.id, locale)]);
  const alts = new Map<string, { value: string; label: string }[]>();
  for (const b of list.filter((x) => x.status === 'pending_partner')) {
    if (!alts.has(b.experienceId)) alts.set(b.experienceId, (await getSlots(b.experienceId)).filter((s) => s.remaining > 0).slice(0, 30).map((s) => ({ value: s.startsAt, label: formatDateTime(s.startsAt, locale) })));
  }
  const n = (...st: string[]) => list.filter((b) => st.includes(b.status)).length;
  return (
    <div className="wrap dash">
      <aside className="side" aria-label={t('partner.title')}>
        <div className="who"><span className="avatar" aria-hidden="true">{initials(user.displayName)}</span><strong>{user.displayName}</strong><br /><span className="small" style={{ opacity: .8 }}>{t('role.partner')}</span></div>
        <a href="#top" aria-current="page">{t('partner.menu.dashboard')}</a>
        <a href="#requests">{t('partner.menu.requests')}</a><a href="#offers">{t('partner.menu.offers')}</a>
        <Link href={`/${locale}/profile`}>{t('nav.profile')}</Link>
      </aside>
      <div id="top">
        <h1>{t('partner.title')}</h1>
        <div className="stats" style={{ marginBlockEnd: 8 }}>
          <div className="stat"><b>{list.length}</b><span>{t('partner.stat.requests')}</span></div>
          <div className="stat"><b>{n('pending_partner')}</b><span>{t('partner.stat.pending')}</span></div>
          <div className="stat"><b>{n('confirmed', 'completed')}</b><span>{t('partner.stat.confirmed')}</span></div>
          <div className="stat"><b>{offers.filter((o) => o.status === 'published').length}</b><span>{t('partner.stat.offers')}</span></div>
        </div>
        <section className="section" id="requests"><h2>{t('partner.incoming')}</h2>
          {list.length === 0 ? <div className="panel"><p>{t('partner.noRequests')}</p></div> : (
            <div style={{ display: 'grid', gap: 12 }}>{list.map((b) => { const d = dayMonth(b.startsAt, locale); return (
              <article key={b.id} className="panel"><div className="row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                <div className="datebox"><b>{d.day}</b><span>{d.mon}</span></div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <StatusBadge status={b.status} t={t} />
                  <h3 style={{ marginBlockStart: 6 }}>{b.experienceTitle}</h3>
                  <span className="small">{formatDateTime(b.startsAt, locale)} · {b.participants} {t('bookings.people')} · <span className="price">{formatMoney(b.priceSnapshot.totalMinor, b.priceSnapshot.currency, locale)}</span></span><br />
                  <span className="small muted">{t('partner.traveler')} : {b.travelerName} · <span dir="ltr">{b.reference}</span></span>
                  {b.note && <p className="small" style={{ background: 'var(--ivory)', borderRadius: 12, padding: 10, margin: '8px 0 0' }}>{b.note}</p>}
                  <div style={{ marginBlockStart: 10 }}>
                    {b.status === 'pending_partner' && <BookingActions base="/api/v1/partner/bookings" id={b.id} altSlots={alts.get(b.experienceId) ?? []}
                      buttons={[{ action: 'accept', label: t('partner.accept') }, { action: 'reject', label: t('partner.reject'), cls: 'danger' }, { action: 'counterproposal', label: t('partner.counter'), needsSlot: true }]} />}
                    {b.status === 'confirmed' && new Date(b.startsAt) < new Date() && <BookingActions base="/api/v1/partner/bookings" id={b.id} buttons={[{ action: 'complete', label: t('partner.complete'), cls: 'dark' }]} />}
                  </div>
                </div></div></article>); })}</div>)}
        </section>
        <section className="section" id="offers"><h2>{t('partner.offers')}</h2>
          {offers.length === 0 ? <div className="panel"><p>{t('partner.noOffers')}</p></div> : (
            <div className="panel table-wrap"><table className="t"><thead><tr><th>{t('partner.offers')}</th><th>{t('explore.category')}</th><th>{t('card.from')}</th><th>{t('partner.stat.offers')}</th></tr></thead>
              <tbody>{offers.map((o) => <tr key={o.id}><td><Link href={`/${locale}/experiences/${o.slug}`}>{o.title}</Link></td><td>{o.categoryName}</td><td>{formatMoney(o.priceMinor, o.currency, locale)}</td><td>{t(`offer.status.${o.status}`)}</td></tr>)}</tbody></table></div>)}
          <p className="alert info small" style={{ marginBlockStart: 12 }}>{t('partner.soonList')}</p>
        </section>
      </div>
    </div>
  );
}
