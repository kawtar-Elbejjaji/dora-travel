import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isLocale, translator } from '@/i18n';
import { listCategories, listDestinations, searchExperiences, listFavorites } from '@/server/catalog';
import { currentUser } from '@/lib/auth';
import { ExperienceCard } from '@/components/ExperienceCard';
import { HeroScene, Media, CategoryIcon, sceneForDestination } from '@/components/Scenery';
import { RouteLine, Wave } from '@/components/Logo';

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = translator(locale);
  const user = await currentUser();
  const [cats, dests, featured, favs] = await Promise.all([listCategories(locale), listDestinations(locale), searchExperiences({ pageSize: 6 }, locale), user ? listFavorites(user.id, locale) : []]);
  const counts = await Promise.all(dests.map((d) => searchExperiences({ destination: d.slug, pageSize: 1 }, locale).then((r) => r.total)));
  const favIds = new Set(favs.map((f) => f.id));
  return (
    <>
      <section className="hero">
        <div className="scene"><HeroScene /></div>
        <RouteLine />
        <div className="wrap">
          <span className="pill"><span aria-hidden="true">📍</span> {t('hero.badge')}</span>
          <h1>{t('home.title.pre')} <em>{t('home.title.hl')}</em></h1>
          <p className="lead">{t('home.subtitle')}</p>
          <form action={`/${locale}/explore`} role="search" className="searchbar">
            <label htmlFor="q" className="sr">{t('explore.query')}</label>
            <input id="q" name="q" type="search" placeholder={t('home.search.placeholder')} />
            <button className="btn" type="submit">{t('home.search.button')}</button>
          </form>
        </div>
        <Wave />
      </section>

      <div className="wrap">
        <section className="section" aria-labelledby="h-cats">
          <div className="section-head"><h2 id="h-cats">{t('home.categories')}</h2><Link className="link-arrow" href={`/${locale}/explore`}>{t('home.exploreCategories')} <span className="flip" aria-hidden="true">→</span></Link></div>
          <div className="cat-grid">{cats.map((c) => <Link key={c.slug} className="cat" href={`/${locale}/explore?category=${c.slug}`}><CategoryIcon slug={c.slug} />{c.name}</Link>)}</div>
        </section>

        <section className="section" aria-labelledby="h-dest">
          <div className="section-head"><h2 id="h-dest">{t('home.destinations')}</h2><Link className="link-arrow" href={`/${locale}/destinations`}>{t('home.moreDestinations')} <span className="flip" aria-hidden="true">→</span></Link></div>
          <div className="grid dests">{dests.map((d, i) => (
            <Link key={d.slug} className="dest" href={`/${locale}/destinations/${d.slug}`}>
              <Media variant={sceneForDestination(d.slug)} seed={d.slug} />
              <span className="pin"><span aria-hidden="true">📍</span> {t('hero.badge')} · {t('dest.count', { n: counts[i] })}</span>
              <h3>{d.name}</h3>
              <span className="btn sm">{t('dest.discover')} <span className="flip" aria-hidden="true">→</span></span>
            </Link>))}</div>
        </section>

        <section className="section" aria-labelledby="h-feat">
          <div className="section-head"><h2 id="h-feat">{t('home.featured')}</h2><Link className="link-arrow" href={`/${locale}/explore`}>{t('home.viewAll')} <span className="flip" aria-hidden="true">→</span></Link></div>
          <div className="grid">{featured.items.map((x) => <ExperienceCard key={x.id} x={x} locale={locale} t={t} fav={favIds.has(x.id)} loggedIn={!!user} />)}</div>
        </section>

        <section className="section" aria-labelledby="h-how">
          <div className="section-head"><h2 id="h-how">{t('home.how.title')}</h2></div>
          <div className="steps">{[1, 2, 3].map((n) => <div key={n} className="step"><span className="n">{n}</span><h3>{t(`home.how.${n}.title`)}</h3><p className="muted" style={{ margin: 0 }}>{t(`home.how.${n}.body`)}</p></div>)}</div>
        </section>
      </div>
    </>
  );
}
