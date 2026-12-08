import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { isLocale, translator, initials, LOCALE_LABEL } from '@/i18n';
import { currentUser } from '@/lib/auth';
import { listFavorites } from '@/server/catalog';
import { listTravelerBookings } from '@/server/bookings';
import { LogoutButton } from '@/components/LogoutButton';

export default async function Profile({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound();
  const user = await currentUser(); if (!user) redirect(`/${locale}/login?next=/${locale}/profile`);
  const t = translator(locale);
  const traveler = user.role === 'traveler';
  const [favs, bookings] = await Promise.all([listFavorites(user.id, locale), traveler ? listTravelerBookings(user.id, locale) : []]);
  return (
    <div className="wrap dash">
      <aside className="side" aria-label={t('profile.title')}>
        <div className="who"><span className="avatar" aria-hidden="true">{initials(user.displayName)}</span><strong>{user.displayName}</strong><br /><span className="small" style={{ opacity: .8 }}>{t(`role.${user.role}`)}</span></div>
        <Link href={`/${locale}/profile`} aria-current="page">{t('profile.menu.profile')}</Link>
        {traveler && <Link href={`/${locale}/bookings`}>{t('profile.menu.bookings')}</Link>}
        <Link href={`/${locale}/favorites`}>{t('profile.menu.favorites')}</Link>
        <span className="soon">{t('profile.menu.reviews')} <em>{t('common.soon')}</em></span>
        <span className="soon">{t('profile.menu.notifications')} <em>{t('common.soon')}</em></span>
        <span className="soon">{t('profile.menu.settings')} <em>{t('common.soon')}</em></span>
      </aside>
      <div>
        <h1>{t('profile.title')}</h1><p className="muted">{t('profile.subtitle')}</p>
        <div className="panel"><dl className="kv">
          <dt>{t('auth.name')}</dt><dd>{user.displayName}</dd><dt>{t('auth.email')}</dt><dd dir="ltr">{user.email}</dd>
          <dt>{t('profile.role')}</dt><dd>{t(`role.${user.role}`)}</dd><dt>{t('profile.language')}</dt><dd>{LOCALE_LABEL[locale]}</dd></dl></div>
        <div className="stats" style={{ marginBlock: 16 }}>
          {traveler && <div className="stat"><b>{bookings.length}</b><span>{t('profile.stat.bookings')}</span></div>}
          <div className="stat"><b>{favs.length}</b><span>{t('profile.stat.favorites')}</span></div>
        </div>
        <p className="alert info small">{t('profile.editSoon')}</p>
        <div className="row"><LogoutButton /></div>
      </div>
    </div>
  );
}
