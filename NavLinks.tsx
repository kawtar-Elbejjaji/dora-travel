'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useI18n } from './I18nProvider';

const ICONS: Record<string, string> = {
  home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  explore: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4 6l-2 6-6 2 2-6z',
  map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
  bookings: 'M7 2v3M17 2v3M3 8h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z',
  profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0z',
  dest: 'M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12zM12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  assistant: 'M4 5h16v11H9l-5 4zM9 10h.01M15 10h.01'
};
export function NavLinks({ variant, role }: { variant: 'top' | 'bottom'; role: string | null }) {
  const { locale, t } = useI18n();
  const path = usePathname();
  const work = role === 'partner' ? { href: 'partner', label: variant === 'bottom' ? t('nav.partner.short') : t('nav.partner') } : role === 'admin' || role === 'moderator' ? { href: 'admin', label: variant === 'bottom' ? t('nav.admin.short') : t('nav.admin') } : { href: 'bookings', label: t('nav.bookings') };
  const items = variant === 'top'
    ? [{ p: '', label: t('nav.home'), icon: 'home' }, { p: 'explore', label: t('nav.explore'), icon: 'explore' }, { p: 'destinations', label: t('nav.destinations'), icon: 'dest' },
       { p: 'map', label: t('nav.map'), icon: 'map' }, { p: work.href, label: work.label, icon: 'bookings' }, { p: 'assistant', label: t('nav.assistant'), icon: 'assistant', soon: true }]
    : [{ p: '', label: t('nav.home'), icon: 'home' }, { p: 'explore', label: t('nav.explore'), icon: 'explore' }, { p: 'map', label: t('nav.map'), icon: 'map' },
       { p: work.href, label: work.label, icon: 'bookings' }, { p: 'profile', label: t('nav.profile'), icon: 'profile' }];
  return (
    <>
      {items.map((i) => {
        const href = `/${locale}${i.p ? '/' + i.p : ''}`;
        const cur = i.p === '' ? path === href : path === href || path.startsWith(href + '/');
        return (
          <Link key={href} href={href} aria-current={cur ? 'page' : undefined} className={'soon' in i && i.soon ? 'nav-soon' : undefined}>
            {variant === 'bottom' && <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[i.icon]} /></svg>}
            {i.label}{'soon' in i && i.soon && <span className="tag">{t('common.soon')}</span>}
          </Link>
        );
      })}
    </>
  );
}
