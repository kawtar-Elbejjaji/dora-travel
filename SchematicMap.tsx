'use client';
import Link from 'next/link';
import { useI18n } from './I18nProvider';

export interface SPin { id: string; title: string; lat: number; lng: number; href?: string }
/**
 * Aperçu schématique : positions RÉELLES (latitude/longitude, proportions corrigées par cos(lat)) sur un quadrillage,
 * sans fond cartographique ni tracé inventé. Sert de repli quand la carte Google n'est pas disponible.
 */
export function SchematicMap({ pins, selectedId, onSelect }: { pins: SPin[]; selectedId?: string | null; onSelect?: (id: string) => void }) {
  const { t } = useI18n();
  if (pins.length === 0) return null;
  const kx = Math.cos((pins.reduce((a, p) => a + p.lat, 0) / pins.length) * Math.PI / 180);
  const xs = pins.map((p) => p.lng * kx), ys = pins.map((p) => -p.lat);
  const [minX, maxX, minY, maxY] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const spanX = Math.max(maxX - minX, 0.5), spanY = Math.max(maxY - minY, 0.3), cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  const H = 56.25, scale = Math.min(100 * 0.7 / spanX, H * 0.6 / spanY);
  // positions réelles en % du cadre, puis écartement MINIMAL des repères quasi superposés (cibles tactiles ≥ 24 px, WCAG 2.5.8)
  const pts = pins.map((p) => ({ id: p.id, x: 50 + (p.lng * kx - cx) * scale, y: ((H / 2 + (-p.lat - cy) * scale) / H) * 100 }));
  const SX = 10, SY = 20;
  for (let it = 0; it < 60; it++) {
    let moved = false;
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
      let dx = (pts[i].x - pts[j].x) / SX, dy = (pts[i].y - pts[j].y) / SY; let d = Math.hypot(dx, dy);
      if (d >= 1) continue; moved = true;
      if (d < 1e-6) { const a = (i * 2.399963 + j) % (2 * Math.PI); dx = Math.cos(a) * 0.01; dy = Math.sin(a) * 0.01; d = Math.hypot(dx, dy); }
      const push = (1 - d) / 2 / d;
      pts[i].x += dx * push * SX; pts[i].y += dy * push * SY; pts[j].x -= dx * push * SX; pts[j].y -= dy * push * SY;
    }
    for (const q of pts) { q.x = Math.min(94, Math.max(6, q.x)); q.y = Math.min(94, Math.max(26, q.y)); }
    if (!moved) break;
  }
  const at = new Map(pts.map((q) => [q.id, q]));
  const pos = (p: SPin) => ({ left: `${at.get(p.id)!.x}%`, top: `${at.get(p.id)!.y}%` });
  const icon = (
    <svg viewBox="0 0 24 30" aria-hidden="true" focusable="false"><path d="M12 29C5 20 3 16 3 11a9 9 0 0 1 18 0c0 5-2 9-9 18z" /><circle cx="12" cy="11" r="3.6" fill="#FFF7EB" /></svg>
  );
  return (
    <div className={`schem${pins.length === 1 ? ' single' : ''}`} role="group" aria-label={t('map.pinsLabel')}>
      <span className="north" aria-hidden="true">▲<small>{t('map.north')}</small></span>
      {pins.map((p) => {
        const common = { key: p.id, className: 'pin-btn', style: pos(p) };
        const inner = <>{icon}<span className="lbl">{p.title}</span></>;
        if (onSelect) return <button {...common} type="button" aria-label={p.title} aria-pressed={selectedId === p.id} onClick={() => onSelect(p.id)}>{inner}</button>;
        if (p.href && p.href !== '#') return <Link {...common} href={p.href} aria-label={p.title}>{inner}</Link>;
        return <span {...common} role="img" aria-label={p.title}>{inner}</span>;
      })}
    </div>
  );
}
