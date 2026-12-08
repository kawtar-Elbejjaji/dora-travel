import Link from 'next/link';
import { Wave } from './Logo';
import { LogoMark } from './Logo';
import type { Locale, T } from '@/i18n';

export function Footer({ locale, t, signedIn }: { locale: Locale; t: T; signedIn: boolean }) {
  return (
    <footer className="site">
      <Wave />
      <div className="wrap">
        <div className="row" style={{ gap: 14 }}><LogoMark size={44} /><span className="tag">{t('footer.tagline')}</span></div>
        <div className="cols">
          <div><h2 className="fh">{t('footer.discover')}</h2><ul>
            <li><Link href={`/${locale}/explore`}>{t('nav.explore')}</Link></li><li><Link href={`/${locale}/destinations`}>{t('nav.destinations')}</Link></li>
            <li><Link href={`/${locale}/map`}>{t('nav.map')}</Link></li><li><Link href={`/${locale}/assistant`}>{t('nav.assistant')} · {t('common.soon')}</Link></li></ul></div>
          <div><h2 className="fh">{t('footer.account')}</h2><ul>
            {signedIn ? (<><li><Link href={`/${locale}/bookings`}>{t('nav.bookings')}</Link></li><li><Link href={`/${locale}/favorites`}>{t('nav.favorites')}</Link></li><li><Link href={`/${locale}/profile`}>{t('nav.profile')}</Link></li></>)
              : (<><li><Link href={`/${locale}/login`}>{t('nav.login')}</Link></li><li><Link href={`/${locale}/register`}>{t('nav.register')}</Link></li></>)}</ul></div>
        </div>
        <p className="legal">{t('footer.legal')}</p>
      </div>
    </footer>
  );
}
