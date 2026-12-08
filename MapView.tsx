'use client';
import { useEffect, useRef, useState } from 'react';
import { useI18n } from './I18nProvider';
import { SchematicMap } from './SchematicMap';

export interface Pin { id: string; title: string; lat: number; lng: number; href: string }
export const MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
const KEY = MAPS_KEY;
let loader: Promise<void> | null = null;
export function loadMaps(): Promise<void> {
  const w = window as any;
  if (w.google?.maps) return Promise.resolve();
  loader ??= new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(KEY!)}&v=weekly`;
    s.async = true; s.onload = () => res(); s.onerror = () => rej(new Error('maps'));
    document.head.appendChild(s);
  });
  return loader;
}
/** Carte Google Maps avec repli : sans clé, ou en cas d'échec, la liste reste la source d'information. */
export function MapView({ pins }: { pins: Pin[] }) {
  const { t } = useI18n();
  const el = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(!KEY);
  useEffect(() => {
    if (!KEY || !el.current || pins.length === 0) return;
    let cancelled = false;
    loadMaps().then(() => {
      if (cancelled || !el.current) return;
      const g = (window as any).google.maps;
      const map = new g.Map(el.current, { center: { lat: pins[0].lat, lng: pins[0].lng }, zoom: 9, mapTypeControl: false, streetViewControl: false });
      const b = new g.LatLngBounds();
      for (const p of pins) {
        const m = new g.Marker({ map, position: { lat: p.lat, lng: p.lng }, title: p.title });
        m.addListener('click', () => { window.location.href = p.href; });
        b.extend(m.getPosition());
      }
      if (pins.length > 1) map.fitBounds(b, 48);
    }).catch(() => setFailed(true));
    return () => { cancelled = true; };
  }, [pins]);
  if (failed) {
    const one = pins.length === 1 ? pins[0] : null;
    return (
      <div>
        <SchematicMap pins={pins} />
        <p className="small muted" style={{ margin: '8px 0 0' }}>{t('map.schematic')}</p>
        {one && <p style={{ margin: '8px 0 0' }}><a className="btn ghost sm" href={`https://www.google.com/maps/search/?api=1&query=${one.lat},${one.lng}`} target="_blank" rel="noopener noreferrer">{t('map.openGoogle')} <span aria-hidden="true">↗</span></a></p>}
      </div>
    );
  }
  return <div ref={el} className="map" role="region" aria-label={t('explore.map')} />;
}
