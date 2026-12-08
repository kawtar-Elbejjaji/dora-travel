import { notFound } from 'next/navigation';
import { isLocale, translator } from '@/i18n';
import { listCategories, searchExperiences } from '@/server/catalog';
import { MapExplorer } from '@/components/MapExplorer';
import { Scenery } from '@/components/Scenery';

export default async function MapPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound();
  const t = translator(locale);
  const [res, cats] = await Promise.all([searchExperiences({ pageSize: 50 }, locale), listCategories(locale)]);
  return (
    <>
      <section className="page-hero"><div className="scene"><Scenery variant="valley" /></div><div className="wrap"><h1>{t('map.title')}</h1><p>{t('map.subtitle')}</p></div></section>
      <div className="wrap section">
        <MapExplorer categories={cats.map((c) => ({ slug: c.slug, name: c.name }))}
          items={res.items.map((x) => ({ id: x.id, slug: x.slug, title: x.title, categorySlug: x.categorySlug, categoryName: x.categoryName, destinationName: x.destinationName, lat: x.lat, lng: x.lng, priceMinor: x.priceMinor, currency: x.currency, isDemo: x.isDemo }))} />
      </div>
    </>
  );
}
