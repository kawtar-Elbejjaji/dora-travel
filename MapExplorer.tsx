'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useI18n } from './I18nProvider';
import { MAPS_KEY, loadMaps } from './MapView';
import { SchematicMap } from './SchematicMap';
import { formatMoney } from '@/i18n';

export interface MapItem { id: string; slug: string; title: string; categorySlug: string; categoryName: string; destinationName: string; lat: number; lng: number; priceMinor: number; currency: string; isDemo: boolean }

/** Carte complète : filtre par catégorie, fiche d'information au clic. Sans clé Google Maps : la liste reste entièrement utilisable. */
export function MapExplorer({ items, categories }: { items: MapItem[]; categories: { slug: string; name: string }[] }) {
  const { t, locale } = useI18n();
  const [cat, setCat] = useState(''); const [sel, setSel] = useState<string | null>(null); const [failed, setFailed] = useState(!MAPS_KEY);
  const el = useRef<HTMLDivElement>(null); const mapRef = useRef<any>(null); const markers = useRef<Map<string, any>>(new Map());
  const shown = useMemo(() => items.filter((i) => !cat || i.categorySlug === cat), [items, cat]);
  const selected = shown.find((i) => i.id === sel) ?? null;

  useEffect(() => {
    if (!MAPS_KEY || !el.current) return; let cancelled = false;
    loadMaps().then(() => {
      if (cancelled || !el.current) return; const g = (window as any).google.maps;
      mapRef.current = new g.Map(el.current, { center: { lat: 30.45, lng: -9.4 }, zoom: 8, mapTypeControl: false, streetViewControl: false });
    }).catch(() => setFailed(true));
    return () => { cancelled = true; };
  }, []);
  useEffect(() => {
    const map = mapRef.current; if (!map) return; const g = (window as any).google.maps;
    markers.current.forEach((m) => m.setMap(null)); markers.current.clear(); const b = new g.LatLngBounds();
    for (const i of shown) { const m = new g.Marker({ map, position: { lat: i.lat, lng: i.lng }, title: i.title }); m.addListener('click', () => setSel(i.id)); markers.current.set(i.id, m); b.extend(m.getPosition()); }
    if (shown.length > 1) map.fitBounds(b, 56); else if (shown.length === 1) { map.setCenter({ lat: shown[0].lat, lng: shown[0].lng }); map.setZoom(11); }
  }, [shown, failed]);
  useEffect(() => { const m = selected && markers.current.get(selected.id); if (m && mapRef.current) mapRef.current.panTo(m.getPosition()); }, [selected]);

  return (
    <div className="map-layout">
      <div className="ml-chips">
        <div className="chips" role="group" aria-label={t('map.allCategories')}>
          <button type="button" className={`chip${!cat ? ' on' : ''}`} aria-pressed={!cat} onClick={() => setCat('')}>{t('map.allCategories')}</button>
          {categories.map((c) => <button key={c.slug} type="button" className={`chip${cat === c.slug ? ' on' : ''}`} aria-pressed={cat === c.slug} onClick={() => setCat(c.slug)}>{c.name}</button>)}
        </div>
      </div>
      <div className="ml-list">
        <h2 style={{ fontSize: '1.1rem' }}>{t('map.list')} · {t('explore.count', { n: shown.length })}</h2>
        <ul className="scroll-list" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {shown.map((i) => (
            <li key={i.id}><button type="button" onClick={() => setSel(i.id)} aria-pressed={sel === i.id} className="bcard" style={{ width: '100%', textAlign: 'start', cursor: 'pointer', font: 'inherit', borderColor: sel === i.id ? 'var(--gold)' : undefined }}>
              <span><strong>{i.title}</strong><br /><span className="small muted">{i.categoryName} · {i.destinationName}</span><br /><span className="price small">{formatMoney(i.priceMinor, i.currency, locale)}</span></span>
            </button></li>
          ))}
        </ul>
      </div>
      <div className="ml-map" style={{ position: 'relative' }}>
        {failed ? (<div><SchematicMap pins={shown} selectedId={sel} onSelect={setSel} /><p className="small muted" style={{ margin: '8px 0 0' }}>{t('map.schematic')}</p></div>) : <div ref={el} className="map" role="region" aria-label={t('explore.map')} />}
        <div aria-live="polite" style={{ marginBlockStart: 12 }}>
          {selected ? (
            <div className="info-card">
              <span className="small muted">{selected.categoryName} · {selected.destinationName}</span>
              <h3>{selected.title}</h3>
              <span><span className="small muted">{t('card.from')}</span> <span className="price">{formatMoney(selected.priceMinor, selected.currency, locale)}</span></span>
              {selected.isDemo && <span className="badge soft" style={{ justifySelf: 'start' }}>{t('demo.badge')}</span>}
              <Link className="btn sm" style={{ justifySelf: 'start', marginBlockStart: 6 }} href={`/${locale}/experiences/${selected.slug}`}>{t('map.seeMore')}</Link>
            </div>
          ) : <p className="small muted">{t('map.select')}</p>}
        </div>
      </div>
    </div>
  );
}
