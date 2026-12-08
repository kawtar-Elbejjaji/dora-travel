import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Suspense } from 'react';
import '../globals.css';
import { isLocale, dirOf, translator, initials } from '@/i18n';
import { I18nProvider } from '@/components/I18nProvider';
import { NavLinks } from '@/components/NavLinks';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { ServiceWorkerRegister } from '@/components/ServiceWorkerRegister';
import { Logo } from '@/components/Logo';
import { Footer } from '@/components/Footer';
import { currentUser } from '@/lib/auth';

export const viewport: Viewport = { themeColor: '#073F3B', width: 'device-width', initialScale: 1 };
export const metadata: Metadata = { title: { default: 'DORA — your travelmate', template: '%s · DORA' }, description: 'DORA — Maroc', manifest: '/manifest.webmanifest', icons: { icon: [{ url: '/icon.svg', type: 'image/svg+xml' }, { url: '/favicon-32.png', sizes: '32x32', type: 'image/png' }], apple: '/apple-touch-icon.png' } };
// Le layout lit la session (cookie) et les pages interrogent les données : jamais de rendu statique.
export const dynamic = 'force-dynamic';

export default async function RootLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = translator(locale);
  const user = await currentUser();
  return (
    <html lang={locale} dir={dirOf(locale)}>
      <head>
        {/* Polices facultatives : sans réseau, les polices de repli du design system s'appliquent. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Playfair+Display:wght@500;600;700&family=Poppins:wght@400;500;600&display=swap" />
      </head>
      <body>
        <I18nProvider locale={locale}>
          <a className="skip" href="#main">{t('nav.skip')}</a>
          <aside className="banner" aria-label={t('demo.badge')}>{t('demo.banner')}</aside>
          <header className="top">
            <div className="wrap">
              <Logo href={`/${locale}`} label={t('brand.logoLabel')} />
              <span className="spacer" />
              <nav className="nav-desktop" aria-label={t('nav.main')}><NavLinks variant="top" role={user?.role ?? null} /></nav>
              <Suspense fallback={null}><LanguageSwitcher /></Suspense>
              {user ? (<>
                <Link className="icon-btn" href={`/${locale}/favorites`} aria-label={t('nav.favorites')}>♡</Link>
                <Link className="avatar" href={`/${locale}/profile`} aria-label={`${t('nav.profile')} — ${user.displayName}`}>{initials(user.displayName)}</Link>
              </>) : <Link className="btn sm" href={`/${locale}/login`}>{t('nav.login')}</Link>}
            </div>
          </header>
          <main id="main" tabIndex={-1}>{children}</main>
          <Footer locale={locale} t={t} signedIn={!!user} />
          <nav className="bottom" aria-label={t('nav.main')}><NavLinks variant="bottom" role={user?.role ?? null} /></nav>
          <ServiceWorkerRegister />
        </I18nProvider>
      </body>
    </html>
  );
}
