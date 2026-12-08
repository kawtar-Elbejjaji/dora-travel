import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isLocale, translator } from '@/i18n';
import { listDestinations, searchExperiences } from '@/server/catalog';
import { Media, Scenery, sceneForDestination } from '@/components/Scenery';

export default async function Destinations({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound();
  const t = translator(locale); const dests = await listDestinations(locale);
  const counts = await Promise.all(dests.map((d) => searchExperiences({ destination: d.slug, pageSize: 1 }, locale).then((r) => r.total)));
  return (
    <>
      <section className="page-hero"><div className="scene"><Scenery variant="medina" /></div><div className="wrap"><h1>{t('dest.title')}</h1><p>{t('dest.subtitle')}</p></div></section>
      <div className="wrap section"><h2 className="sr">{t('home.destinations')}</h2><div className="grid dests">{dests.map((d, i) => (
        <Link key={d.slug} className="dest" href={`/${locale}/destinations/${d.slug}`}>
          <Media variant={sceneForDestination(d.slug)} seed={d.slug} /><span className="pin"><span aria-hidden="true">📍</span> {t('hero.badge')} · {t('dest.count', { n: counts[i] })}</span>
          <h3>{d.name}</h3><span className="btn sm">{t('dest.discover')} <span className="flip" aria-hidden="true">→</span></span>
        </Link>))}</div></div>
    </>
  );
}
