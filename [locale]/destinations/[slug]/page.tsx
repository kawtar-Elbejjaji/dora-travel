import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isLocale, translator } from '@/i18n';
import { listDestinations, searchExperiences, listFavorites } from '@/server/catalog';
import { currentUser } from '@/lib/auth';
import { ExperienceCard } from '@/components/ExperienceCard';
import { MapView } from '@/components/MapView';
import { Scenery, sceneForDestination } from '@/components/Scenery';

export default async function Destination({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params; if (!isLocale(locale)) notFound();
  const dest = (await listDestinations(locale)).find((d) => d.slug === slug); if (!dest) notFound();
  const t = translator(locale); const user = await currentUser();
  const [res, favs] = await Promise.all([searchExperiences({ destination: slug, pageSize: 50 }, locale), user ? listFavorites(user.id, locale) : []]);
  const favIds = new Set(favs.map((f) => f.id));
  const cats = [...new Map(res.items.map((x) => [x.categorySlug, x.categoryName])).entries()];
  return (
    <>
      <section className="page-hero"><div className="scene"><Scenery variant={sceneForDestination(slug)} seed={slug} /></div>
        <div className="wrap"><p className="crumbs"><Link href={`/${locale}/destinations`}>{t('dest.title')}</Link> › {dest.name}</p>
          <h1>{dest.name}</h1><p>{t('dest.count', { n: res.total })}</p></div></section>
      <div className="wrap">
        {cats.length > 0 && (<section className="section"><div className="section-head"><h2>{t('dest.categories')}</h2></div>
          <div className="chips">{cats.map(([s, n]) => <Link key={s} className="chip" href={`/${locale}/explore?destination=${slug}&category=${s}`}>{n}</Link>)}</div></section>)}
        <section className="section"><div className="section-head"><h2>{t('dest.experiencesIn', { name: dest.name })}</h2></div>
          {res.items.length === 0 ? <div className="panel"><p>{t('dest.none')}</p></div>
            : <div className="grid">{res.items.map((x) => <ExperienceCard key={x.id} x={x} locale={locale} t={t} fav={favIds.has(x.id)} loggedIn={!!user} />)}</div>}</section>
        {res.items.length > 0 && (<section className="section"><div className="section-head"><h2>{t('explore.map')}</h2><Link className="link-arrow" href={`/${locale}/map`}>{t('dest.onMap')} <span className="flip" aria-hidden="true">→</span></Link></div>
          <MapView pins={res.items.map((x) => ({ id: x.id, title: x.title, lat: x.lat, lng: x.lng, href: `/${locale}/experiences/${x.slug}` }))} /></section>)}
        <p className="alert info">{t('dest.infoSoon')}</p>
      </div>
    </>
  );
}
