import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { isLocale, translator } from '@/i18n';
import { currentUser } from '@/lib/auth';
import { listFavorites } from '@/server/catalog';
import { ExperienceCard } from '@/components/ExperienceCard';

export default async function Favorites({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound();
  const user = await currentUser(); if (!user) redirect(`/${locale}/login?next=/${locale}/favorites`);
  const t = translator(locale); const list = await listFavorites(user.id, locale);
  return (
    <div className="wrap" style={{ paddingBlock: '28px 8px' }}>
      <h1>{t('fav.title')}</h1>
      {list.length === 0 ? <div className="panel"><p>{t('fav.empty')}</p><Link className="btn" href={`/${locale}/explore`}>{t('nav.explore')}</Link></div>
        : <div className="grid">{list.map((x) => <ExperienceCard key={x.id} x={x} locale={locale} t={t} fav loggedIn level={2} />)}</div>}
    </div>
  );
}
