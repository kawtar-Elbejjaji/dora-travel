import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isLocale, translator, formatDuration } from '@/i18n';
import { listCategories, listDestinations, searchExperiences, listFavorites, type SearchParams } from '@/server/catalog';
import { currentUser } from '@/lib/auth';
import { ExperienceCard } from '@/components/ExperienceCard';
import { MapView } from '@/components/MapView';
import { FiltersShell } from '@/components/FiltersShell';
import { Scenery } from '@/components/Scenery';

const SORTS = ['relevance', 'price_asc', 'price_desc', 'duration_asc'] as const;
const PRICES = [200, 300, 400, 600]; const DURATIONS = [90, 120, 180, 300];
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
const posNum = (v?: string) => { const n = Number(v); return v && Number.isFinite(n) && n > 0 ? n : undefined; };

export default async function Explore({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const sp = await searchParams; const t = translator(locale); const user = await currentUser();
  const q = one(sp.q)?.slice(0, 100), category = one(sp.category), destination = one(sp.destination);
  const maxPrice = posNum(one(sp.maxPrice)), maxDuration = posNum(one(sp.maxDuration));
  const sort = (SORTS as readonly string[]).includes(one(sp.sort) ?? '') ? (one(sp.sort) as SearchParams['sort']) : 'relevance';
  const view = one(sp.view) === 'list' ? 'list' : 'grid'; const page = Math.floor(posNum(one(sp.page)) ?? 1);
  const [cats, dests, res, favs] = await Promise.all([listCategories(locale), listDestinations(locale),
    searchExperiences({ q, category, destination, maxPriceMinor: maxPrice ? Math.round(maxPrice * 100) : undefined, maxDuration: maxDuration ? Math.floor(maxDuration) : undefined, sort, page, pageSize: 9 }, locale),
    user ? listFavorites(user.id, locale) : []]);
  const favIds = new Set(favs.map((f) => f.id)); const pages = Math.max(1, Math.ceil(res.total / res.pageSize));
  const qs = (over: Record<string, string | number>) => {
    const u = new URLSearchParams(); const base: Record<string, any> = { q, category, destination, maxPrice, maxDuration, sort, view, ...over };
    for (const [k, v] of Object.entries(base)) if (v !== undefined && v !== '' && !(k === 'sort' && v === 'relevance') && !(k === 'view' && v === 'grid') && !(k === 'page' && v === 1)) u.set(k, String(v));
    return `/${locale}/explore${u.size ? `?${u}` : ''}`;
  };
  const filtered = !!(q || category || destination || maxPrice || maxDuration);
  return (
    <>
      <section className="page-hero"><div className="scene"><Scenery variant="dunes" /></div>
        <div className="wrap"><h1>{t('explore.title')}</h1><p>{t('explore.heroSub')}</p></div></section>
      <div className="wrap explore">
        <FiltersShell title={t('explore.filters')}>
            <label htmlFor="q">{t('explore.query')}</label><input id="q" name="q" type="search" defaultValue={q} />
            <label>{t('explore.category')}</label>
            <div className="radio-list">
              <label><input type="radio" name="category" value="" defaultChecked={!category} /> {t('explore.all')}</label>
              {cats.map((c) => <label key={c.slug}><input type="radio" name="category" value={c.slug} defaultChecked={category === c.slug} /> {c.name}</label>)}
            </div>
            <label htmlFor="destination">{t('explore.destination')}</label>
            <select id="destination" name="destination" defaultValue={destination ?? ''}><option value="">{t('explore.all')}</option>{dests.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}</select>
            <label htmlFor="maxPrice">{t('explore.priceLabel')}</label>
            <select id="maxPrice" name="maxPrice" defaultValue={maxPrice ?? ''}><option value="">{t('explore.allPrices')}</option>{PRICES.map((p) => <option key={p} value={p}>{t('explore.priceUpTo', { n: p })}</option>)}</select>
            <label htmlFor="maxDuration">{t('explore.maxDuration')}</label>
            <select id="maxDuration" name="maxDuration" defaultValue={maxDuration ?? ''}><option value="">{t('explore.durationAny')}</option>{DURATIONS.map((d) => <option key={d} value={d}>≤ {formatDuration(d, t)}</option>)}</select>
            <label htmlFor="sort">{t('explore.sort')}</label>
            <select id="sort" name="sort" defaultValue={sort}>{SORTS.map((s) => <option key={s} value={s}>{t(`explore.sort.${s}`)}</option>)}</select>
            {view === 'list' && <input type="hidden" name="view" value="list" />}
            <div className="row" style={{ marginBlockStart: 16 }}>
              <button className="btn" type="submit">{t('explore.apply')}</button>
              {filtered && <Link className="btn ghost" href={`/${locale}/explore`}>{t('explore.reset')}</Link>}
            </div>
            <p className="small muted">{t('explore.soonFilters')}</p>
          </FiltersShell>
        <div>
          <div className="toolbar">
            <p role="status" aria-live="polite" style={{ margin: 0, fontWeight: 600 }}>{t('explore.count', { n: res.total })}</p>
            <div className="seg" role="group" aria-label={t('explore.view.label')}>
              <Link href={qs({ view: 'grid', page: 1 })} aria-current={view === 'grid'}>{t('explore.view.grid')}</Link>
              <Link href={qs({ view: 'list', page: 1 })} aria-current={view === 'list'}>{t('explore.view.list')}</Link>
            </div>
          </div>
          {res.items.length === 0 ? <div className="panel"><p>{t('explore.noResults')}</p></div> : (
            <div className={`grid${view === 'list' ? ' list' : ''}`} style={{ gridTemplateColumns: view === 'list' ? '1fr' : undefined }}>
              {res.items.map((x) => <ExperienceCard key={x.id} x={x} locale={locale} t={t} fav={favIds.has(x.id)} loggedIn={!!user} layout={view} level={2} />)}
            </div>
          )}
          {pages > 1 && (
            <nav className="row" style={{ justifyContent: 'center', marginBlock: 24 }} aria-label={t('explore.pagination')}>
              {page > 1 && <Link className="btn ghost sm" href={qs({ page: page - 1 })} rel="prev">{t('explore.prev')}</Link>}
              <span className="muted small">{t('explore.page', { p: page, max: pages })}</span>
              {page < pages && <Link className="btn ghost sm" href={qs({ page: page + 1 })} rel="next">{t('explore.next')}</Link>}
            </nav>
          )}
          {res.items.length > 0 && (<section className="section"><div className="section-head"><h2>{t('explore.map')}</h2><Link className="link-arrow" href={`/${locale}/map`}>{t('dest.onMap')} <span className="flip" aria-hidden="true">→</span></Link></div>
            <MapView pins={res.items.map((x) => ({ id: x.id, title: x.title, lat: x.lat, lng: x.lng, href: `/${locale}/experiences/${x.slug}` }))} /></section>)}
        </div>
      </div>
    </>
  );
}
