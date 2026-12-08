import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { formatMoney, formatDuration, isLocale, translator, LOCALE_LABEL } from '@/i18n';
import { getExperience, getSlots, isFavorite, searchExperiences, listFavorites } from '@/server/catalog';
import { currentUser } from '@/lib/auth';
import { BookingForm } from '@/components/BookingForm';
import { FavoriteButton } from '@/components/FavoriteButton';
import { MapView } from '@/components/MapView';
import { ExperienceCard } from '@/components/ExperienceCard';
import { Media, sceneForCategory } from '@/components/Scenery';
import { initials } from '@/i18n';

type P = { params: Promise<{ locale: string; slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const x = await getExperience(slug, locale);
  return x ? { title: x.title, description: x.summary } : {};
}
export default async function ExperiencePage({ params }: P) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const x = await getExperience(slug, locale);
  if (!x) notFound();
  const t = translator(locale); const user = await currentUser();
  const [slots, fav, similar, favs] = await Promise.all([getSlots(x.id), user ? isFavorite(user.id, x.id) : false,
    searchExperiences({ category: x.categorySlug, pageSize: 4 }, locale), user ? listFavorites(user.id, locale) : []]);
  const favIds = new Set(favs.map((f) => f.id)); const others = similar.items.filter((s) => s.id !== x.id).slice(0, 3);
  return (
    <>
      <div className="wrap" style={{ paddingBlockStart: 20 }}>
        <p className="small muted" style={{ margin: '0 0 10px' }}><Link href={`/${locale}/explore`}>{t('nav.explore')}</Link> <span className="sep" aria-hidden="true">›</span> {x.destinationName} <span className="sep" aria-hidden="true">›</span> {x.categoryName}</p>
        <Media variant={sceneForCategory(x.categorySlug)} seed={x.slug} label={x.title}>
          <div style={{ aspectRatio: '21/8', minHeight: 180 }} />
          {x.isDemo && <span className="badge" style={{ position: 'absolute', top: 14, insetInlineStart: 14, zIndex: 2 }}>{t('demo.badge')}</span>}
        </Media>
        <div className="detail">
          <article>
            <span className="small muted">{x.categoryName} · {x.destinationName}</span>
            <h1>{x.title}</h1>
            <div className="meta"><span><span aria-hidden="true">⏱</span> {formatDuration(x.durationMinutes, t)}</span><span><span aria-hidden="true">👥</span> {t('exp.group')} : {x.capacity}</span><span><span aria-hidden="true">🗣</span> {x.languages.map((l) => (LOCALE_LABEL as Record<string, string>)[l] ?? l).join(', ')}</span></div>
            <p style={{ marginBlock: 14 }}><FavoriteButton experienceId={x.id} initial={fav} loggedIn={!!user} /></p>
            <section className="section" style={{ marginBlock: 22 }}><h2>{t('exp.highlights')}</h2><p>{x.description}</p></section>
            <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))' }}>
              <section className="panel"><h3>{t('exp.inclusions')}</h3><ul className="checks">{x.inclusions.map((i) => <li key={i}>{i}</li>)}</ul></section>
              <section className="panel"><h3>{t('exp.exclusions')}</h3><ul className="checks no">{x.exclusions.map((i) => <li key={i}>{i}</li>)}</ul></section>
            </div>
            <section className="section"><h2>{t('exp.cancellation')}</h2><p className="muted">{x.cancellationPolicy}</p></section>
            <section className="section"><h2>{t('exp.provider')}</h2>
              <div className="panel row"><span className="avatar" aria-hidden="true">{initials(x.partnerName)}</span>
                <span><strong>{x.partnerName}</strong><br />{x.partnerIsDemo ? <span className="badge soft">{t('demo.badge')}</span> : <span className="badge">{t('exp.partnerBadge')}</span>}</span></div></section>
            <section className="section"><h2>{t('exp.location')}</h2><MapView pins={[{ id: x.id, title: x.title, lat: x.lat, lng: x.lng, href: '#' }]} /></section>
            <section className="section"><h2>{t('exp.reviews')}</h2><p className="alert info">{t('exp.reviewsSoon')}</p></section>
          </article>
          <aside>
            <div className="book-panel" style={{ marginBlockEnd: 16 }}>
              <span className="small muted">{t('exp.from')}</span>
              <div className="book-price">{formatMoney(x.priceMinor, x.currency, locale)} <span className="small muted" style={{ fontFamily: 'var(--sans)' }}>{t('exp.perPerson')}</span></div>
            </div>
            <BookingForm experienceId={x.id} slots={slots} unitPriceMinor={x.priceMinor} currency={x.currency} capacity={x.capacity} loggedIn={!!user} role={user?.role} />
          </aside>
        </div>
        {others.length > 0 && (<section className="section"><div className="section-head"><h2>{t('exp.similar')}</h2></div>
          <div className="grid">{others.map((s) => <ExperienceCard key={s.id} x={s} locale={locale} t={t} fav={favIds.has(s.id)} loggedIn={!!user} />)}</div></section>)}
      </div>
    </>
  );
}
