import { useId } from 'react';

/**
 * RECONSTRUCTION VECTORIELLE du logo DORA d'après la maquette fournie (« D » en itinéraire pointillé,
 * trois repères : point, grand point, épingle). Ce n'est PAS le fichier officiel : à remplacer par le logo
 * officiel (SVG) dès qu'il est disponible — voir docs/ASSETS-NEEDED.md.
 */
export function LogoMark({ size = 40, bg }: { size?: number; bg?: string }) {
  const dash = { stroke: '#E9B875', strokeWidth: 2.3, strokeDasharray: '4.4 3.6', strokeLinecap: 'round' as const, fill: 'none' };
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} fill="none" aria-hidden="true" focusable="false">
      {bg && <rect width="64" height="64" rx="14" fill={bg} />}
      <path d="M11.6 13.5L13.6 45" {...dash} />
      <path d="M15.6 7.6C29 4.4 44 8 49 16" {...dash} />
      <path d="M52.6 23C56.8 33 53 44 43.6 50.4C36 55 27 54.6 21 52.6" {...dash} />
      <circle cx="11" cy="8" r="3.7" fill="#E9B875" />
      <circle cx="51.4" cy="19" r="4.6" fill="#E9B875" />
      <path fillRule="evenodd" fill="#E9B875" d="M15 61C10.4 55.4 9 52 9 49a6 6 0 0 1 12 0c0 3-1.4 6.4-6 12zM15 46.8a2.3 2.3 0 1 0 .01 0z" />
    </svg>
  );
}
export function Logo({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} className="logo" aria-label={label}>
      <LogoMark /><span className="word"><b>DORA</b><small>your travelmate</small></span>
    </a>
  );
}
export function RouteLine() {
  const id = useId();
  return (
    <svg className="route" viewBox="0 0 800 400" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path id={id.replace(/:/g, '')} d="M-20 380 C 160 330, 220 120, 470 150 S 700 60, 830 40" stroke="#E9B875" strokeWidth="2" strokeDasharray="3 9" strokeLinecap="round" fill="none" />
    </svg>
  );
}
export function Wave() {
  return <svg className="wave" viewBox="0 0 1440 60" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M0 60V30C180 6 360 6 560 26s420 38 620 14c110-13 200-26 260-30v50z" /></svg>;
}
