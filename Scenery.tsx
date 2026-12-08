import { useId } from 'react';
/*
 * Illustrations vectorielles ORIGINALES (aucune photo, aucun fichier externe, aucun droit à gérer).
 * Elles tiennent lieu de photographies en attendant des images licenciées : `Media` accepte une `photo`
 * qui recouvre l'illustration (voir docs/ASSETS-NEEDED.md pour la liste des prises de vue à fournir).
 * Variations déterministes via `seed` (ex. slug) : miroir, position du soleil, ambiance, nombre de palmiers.
 */
export type SceneVariant = 'agadir' | 'taghazout' | 'tafraout' | 'surf' | 'nature' | 'culture' | 'gastronomie' | 'wellness' | 'adventure'
  | 'coast' | 'dunes' | 'medina' | 'valley'; // alias historiques
const ALIAS: Record<string, SceneVariant> = { coast: 'agadir', dunes: 'adventure', medina: 'culture', valley: 'nature' };
const hash = (s: string) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const C = { t9: '#073F3B', t7: '#0B514A', t5: '#137A6C', gold: '#E9B875', g6: '#D49A4A', sand: '#F3D9B7', ivory: '#FFF7EB', brown: '#8A5A2B', clay: '#C98F4E', dclay: '#B97F42' };
type Sky = [string, string, string];
const SKIES: Record<string, Sky[]> = {
  agadir: [['#2E7F79', '#F3D9B7', '#E9B875'], ['#1F6E8C', '#CFE6E8', '#F3D9B7'], ['#0B514A', '#E9B875', '#F3D9B7']],
  taghazout: [['#0B514A', '#F0B97A', '#F3D9B7'], ['#2B7F95', '#F6DDB8', '#E9B875'], ['#3A6B7E', '#F4C99B', '#F3D9B7']],
  tafraout: [['#7A4A5C', '#F0A878', '#F3D9B7'], ['#C26A55', '#F6C79A', '#FFF7EB'], ['#4C6F8A', '#F2C9A5', '#F3D9B7']],
  surf: [['#0B514A', '#7CC3BF', '#F3D9B7'], ['#1F6E8C', '#9FD4D6', '#FFF7EB'], ['#137A6C', '#BFE3DC', '#F3D9B7']],
  nature: [['#1B6E66', '#CFE3CF', '#F3D9B7'], ['#2F7F6E', '#E2EED8', '#FFF7EB'], ['#4E8F7C', '#F0E6C8', '#F3D9B7']],
  culture: [['#2A7B76', '#F3D9B7', '#F0BE7B'], ['#E9B875', '#F6E3C4', '#FFF7EB'], ['#0B514A', '#F0BE7B', '#F3D9B7']],
  gastronomie: [['#B5613A', '#F0B987', '#F3D9B7'], ['#C98F4E', '#F6D9AE', '#FFF7EB'], ['#9A4F32', '#E9B875', '#F3D9B7']],
  wellness: [['#2F7F78', '#CBE2D8', '#F3D9B7'], ['#6FA79C', '#EAD9C0', '#FFF7EB'], ['#0B514A', '#B9D9CF', '#F3D9B7']],
  adventure: [['#F3D9B7', '#F6C98A', '#E9B875'], ['#E9A55F', '#F8D9A8', '#FFF7EB'], ['#B9674A', '#F3C48B', '#F3D9B7']]
};
const SUNX = [78, 170, 300, 332];

const Sun = ({ x, y = 92, r = 24 }: { x: number; y?: number; r?: number }) => <><circle cx={x} cy={y} r={r * 1.9} fill={C.ivory} opacity=".16" /><circle cx={x} cy={y} r={r} fill={C.ivory} opacity=".9" /></>;
const Bird = ({ x, y }: { x: number; y: number }) => <path d={`M${x} ${y}q4-5 8 0q4-5 8 0`} stroke={C.t9} strokeWidth="1.4" fill="none" opacity=".55" strokeLinecap="round" />;
const crenel = (x: number, y: number, n: number, step = 14) => Array.from({ length: n }, (_, i) => `M${x + i * step} ${y}h8v-7h-8z`).join('');
function Palm({ x, y, s = 1, c = C.t7 }: { x: number; y: number; s?: number; c?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0C3-22-2-44 4-66" stroke="#5B3F22" strokeWidth="4" fill="none" strokeLinecap="round" />
      {[-75, -35, 5, 45, 105, 145, 185, 230].map((a) => <path key={a} d="M4-66q26-16 46 6q-24-6-46-6z" fill={c} transform={`rotate(${a} 4 -66)`} />)}
    </g>
  );
}
const Arch = ({ x, y, w, h, fill, op = 1 }: { x: number; y: number; w: number; h: number; fill: string; op?: number }) => <path d={`M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}z`} fill={fill} opacity={op} />;
const Camel = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={C.brown}>
    <path d="M0 0c0-8 6-11 12-9 4-8 12-9 15-1 8-2 16 0 20 7 3 0 7-3 9-9l5 1c-1 8-5 12-9 13l-2 14h-4l-1-12h-22l-1 12h-4l-1-12-10 2-2 8h-4z" />
    <path d="M55 -9c2-5 3-9 6-13l4 2c-2 4-2 8-3 12z" /><ellipse cx="68" cy="-23" rx="5" ry="3" />
  </g>
);

function Content({ v, n }: { v: SceneVariant; n: number }) {
  const sunX = SUNX[(n >> 2) % 4]; const palms = (n >> 4) % 3;
  switch (v) {
    case 'agadir': return (<>
      <Sun x={sunX} />{[0, 1].map((i) => <Bird key={i} x={40 + i * 36 + (n % 30)} y={44 + i * 12} />)}
      <path d="M0 150q60-22 130-8t140-4 130 4v100H0z" fill={C.t5} opacity=".5" />
      <rect y="156" width="400" height="84" fill={C.t7} /><path d="M0 172q25-8 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0" stroke={C.gold} strokeWidth="1.5" opacity=".5" fill="none" /><path d="M0 194q25-8 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0" stroke={C.sand} strokeWidth="1.3" opacity=".3" fill="none" />
      <path d="M170 162C215 126 290 104 400 112V162z" fill={C.dclay} /><path d="M200 154l22-10h178v10z" fill={C.brown} opacity=".6" />
      <path d="M222 144V112h178v32z" fill={C.clay} /><path d={crenel(222, 112, 13)} fill={C.clay} />
      <rect x="262" y="76" width="30" height="42" fill={C.dclay} /><path d={crenel(262, 76, 3, 11)} fill={C.dclay} />
      <Arch x={320} y={118} w={26} h={26} fill={C.brown} op={.75} /><Arch x={272} y={92} w={10} h={16} fill={C.brown} op={.7} />
      <path d="M0 204C80 190 170 200 250 214S360 206 400 210V240H0z" fill={C.gold} /><path d="M0 222C100 212 220 222 400 218V240H0z" fill={C.g6} />
      <Palm x={46} y={214} s={1.1} />{palms > 0 && <Palm x={90} y={220} s={.8} />}<Palm x={358} y={216} s={1} />
    </>);
    case 'taghazout': return (<>
      <Sun x={sunX} y={126} r={26} /><Bird x={52 + (n % 40)} y={46} /><Bird x={96 + (n % 40)} y={58} />
      <rect y="136" width="400" height="104" fill={C.t7} />
      {[148, 160, 172, 184].map((y, i) => <path key={y} d={`M0 ${y}q25-${7 - i} 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0`} stroke={i % 2 ? C.sand : C.gold} strokeWidth="1.4" opacity={.5 - i * .07} fill="none" />)}
      <path d="M0 150C60 132 120 128 190 142V240H0z" fill={C.dclay} />
      {[[10, 120, 34, 30], [42, 108, 30, 40], [70, 124, 36, 26], [104, 112, 28, 38], [134, 126, 34, 24]].map(([x, y, w, h], i) => (<g key={i}><rect x={x} y={y + 14} width={w} height={h + 6} fill={i % 2 ? C.ivory : C.sand} /><rect x={x + 5} y={y + 22} width="7" height="9" rx="3.5" fill={C.t7} opacity=".7" /></g>))}
      <path d="M0 214C100 196 200 210 400 204V240H0z" fill={C.gold} />
      <g transform="translate(300 150) rotate(18)"><ellipse rx="9" ry="46" fill={C.ivory} /><path d="M0-46V46" stroke={C.t7} strokeWidth="2" /></g>
      <g transform="translate(336 160) rotate(12)"><ellipse rx="8" ry="40" fill={C.gold} /><path d="M0-40V40" stroke={C.ivory} strokeWidth="2" /></g>
      <Palm x={26} y={216} s={1.1} /><Palm x={368} y={222} s={.9} />
    </>);
    case 'tafraout': return (<>
      <Sun x={sunX} y={84} r={22} />
      <path d="M0 140l50-34 40 24 60-44 70 54 60-30 70 40 50-26v118H0z" fill="#8E5C6B" opacity=".55" />
      <path d="M0 176C30 130 80 126 112 150c20-24 66-22 80 6 20-28 70-24 86 4 14-20 60-18 70 4 20-8 40-4 52 6V240H0z" fill="#B7654E" />
      <path d="M20 200c14-30 54-30 70 0 30-22 80-18 96 6 26-24 80-18 98 8 20-12 52-6 70 8V240H0z" fill="#8F4A3B" />
      <path d="M0 214C90 204 200 214 400 208V240H0z" fill={C.g6} />
      <Palm x={60} y={216} s={1} /><Palm x={96} y={222} s={.75} />{palms > 0 && <Palm x={330} y={220} s={.9} />}<Palm x={364} y={224} s={.7} />
      <Bird x={250 + (n % 40)} y={50} />
    </>);
    case 'surf': return (<>
      <Sun x={sunX} y={80} r={22} />
      <path d="M0 120C80 112 160 120 240 112S360 104 400 110V240H0z" fill={C.t5} opacity=".7" />
      <path d="M0 140C70 118 150 150 230 128S350 120 400 138V240H0z" fill={C.t7} />
      <path d="M0 168C60 150 120 176 200 160C250 148 330 150 400 166V240H0z" fill={C.t9} opacity=".92" />
      <path d="M0 150c30-10 60 6 100-2s70-12 110-2 110 8 190-4" stroke={C.ivory} strokeWidth="2.4" fill="none" opacity=".8" strokeLinecap="round" /><path d="M0 178c40-10 80 8 140-2s90-10 130-2 80 4 130-6" stroke={C.sand} strokeWidth="2" fill="none" opacity=".6" strokeLinecap="round" />
      <g transform={`translate(${n % 2 ? 120 : 250} 160) rotate(-22)`}><ellipse rx="8" ry="40" fill={C.gold} /><path d="M0-40V40" stroke={C.ivory} strokeWidth="2" /></g>
      <path d="M0 206C100 198 200 208 400 202V240H0z" fill={C.gold} opacity=".85" /><path d="M0 222h400v18H0z" fill={C.g6} opacity=".7" />
    </>);
    case 'nature': return (<>
      <Sun x={sunX > 200 ? 90 : sunX} y={70} r={20} />
      <path d="M0 130l60-52 50 34 70-60 80 70 60-34 80 46V240H0z" fill="#4E8F7C" opacity=".55" />
      <path d="M0 150C70 110 130 130 190 112S310 96 400 126V240H0z" fill={C.t5} />
      <path d="M0 184C80 150 160 176 240 164S350 146 400 164V240H0z" fill={C.t7} />
      <path d="M252 128c6 22 4 44-2 66" stroke={C.ivory} strokeWidth="9" strokeLinecap="round" fill="none" opacity=".8" /><path d="M260 128c5 22 3 44-1 66" stroke={C.ivory} strokeWidth="3" strokeLinecap="round" fill="none" opacity=".55" />
      <ellipse cx="252" cy="198" rx="26" ry="7" fill={C.ivory} opacity=".5" />
      <path d="M0 212C100 196 210 214 300 206S380 200 400 204V240H0z" fill={C.t9} />
      <Palm x={58} y={206} s={1.05} />{palms > 0 && <Palm x={96} y={212} s={.78} />}<Palm x={346} y={214} s={.9} />
      <path d="M150 214c8-12 24-12 32 0z M168 216c6-8 18-8 24 0z" fill="#5B3F22" opacity=".75" />
    </>);
    case 'culture': return (<>
      <Sun x={sunX < 200 ? 90 : 320} y={84} r={20} /><Bird x={90 + (n % 50)} y={40} /><Bird x={130 + (n % 50)} y={52} />
      <rect x="236" y="38" width="42" height="150" fill={C.clay} /><rect x="244" y="26" width="26" height="14" fill={C.dclay} /><path d="M251 26l6-16 6 16z" fill={C.gold} /><circle cx="257" cy="9" r="3" fill={C.gold} />
      {[54, 82, 110, 138].map((y) => <Arch key={y} x={249} y={y} w={16} h={22} fill={C.brown} op={.65} />)}
      <path d="M0 188v-30h70v30zM292 188v-38h108v38z" fill={C.gold} /><path d={crenel(292, 150, 8)} fill={C.gold} />
      <Arch x={316} y={160} w={22} h={28} fill={C.brown} op={.7} /><Arch x={350} y={160} w={22} h={28} fill={C.brown} op={.7} />
      <rect y="188" width="400" height="52" fill="#D9A35E" /><path d="M0 188h400v6H0z" fill={C.dclay} />
      <Zellige y={206} h={34} id="zc" />
      <Palm x={64} y={194} s={1} />{palms > 0 && <Palm x={98} y={198} s={.8} />}<Palm x={190} y={196} s={.75} /><Palm x={368} y={200} s={.85} />
    </>);
    case 'gastronomie': return (<>
      <Zellige y={0} h={240} id="zg" op={.22} />
      <circle cx={sunX > 200 ? 90 : 310} cy="64" r="20" fill={C.ivory} opacity=".55" />
      <path d="M0 176h400v64H0z" fill={C.t9} opacity=".85" /><path d="M0 176h400" stroke={C.gold} strokeWidth="2" opacity=".6" />
      <g transform={`translate(${n % 2 ? 150 : 200} 0)`}>
        <ellipse cx="0" cy="196" rx="86" ry="14" fill={C.dclay} /><path d="M-76 190c0-8 10-14 76-14s76 6 76 14c0 6-30 10-76 10s-76-4-76-10z" fill={C.gold} />
        <path d="M-58 176C-50 140-20 112-4 96h8c16 16 46 44 54 80z" fill={C.clay} /><path d="M-58 176C-50 140-20 112-4 96h8c16 16 46 44 54 80z" fill="none" stroke={C.brown} strokeWidth="2" opacity=".5" />
        <circle cx="0" cy="92" r="7" fill={C.brown} />
        <path d="M-14 82c-8-12 8-18 0-30M2 80c-8-12 8-18 0-34M16 82c-8-12 8-18 0-28" stroke={C.ivory} strokeWidth="2.4" fill="none" opacity=".6" strokeLinecap="round" />
      </g>
      {[[48, 206], [78, 214], [326, 208], [354, 216]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 2 ? 9 : 12} fill={['#C0392B', C.gold, '#6B8E23', C.g6][i]} opacity=".85" />)}
    </>);
    case 'wellness': return (<>
      <circle cx={sunX} cy="70" r="22" fill={C.ivory} opacity=".7" />
      <path d="M0 150C80 126 170 148 250 136S360 122 400 134V240H0z" fill={C.t5} opacity=".5" />
      <Arch x={140} y={26} w={120} h={170} fill={C.sand} /><Arch x={156} y={50} w={88} h={146} fill={C.t7} /><Arch x={172} y={74} w={56} h={122} fill={C.t9} op={.7} />
      <path d="M0 196h400v44H0z" fill="#D9A35E" /><path d="M0 196h400v5H0z" fill={C.dclay} />
      <g transform="translate(200 200)">{[-60, -30, 0, 30, 60].map((a) => <path key={a} d="M0 0C-12-14-10-30 0-40C10-30 12-14 0 0z" fill={a % 60 === 0 ? C.ivory : C.sand} stroke={C.g6} strokeWidth="1" transform={`rotate(${a} 0 0)`} />)}</g>
      <path d="M90 190c-10-16 10-26 0-44M310 188c-10-16 10-26 0-44" stroke={C.ivory} strokeWidth="3" fill="none" opacity=".55" strokeLinecap="round" />
      {[[56, 214], [334, 216]].map(([x, y]) => <g key={x}><rect x={x - 4} y={y - 12} width="8" height="12" fill={C.ivory} /><ellipse cx={x} cy={y - 16} rx="3" ry="5" fill={C.gold} /></g>)}
    </>);
    default: return (<> {/* adventure */}
      <Sun x={sunX} y={86} r={24} /><Bird x={60 + (n % 40)} y={44} /><Bird x={102 + (n % 40)} y={56} />
      <path d="M0 150C70 100 140 120 210 150S340 130 400 120V240H0z" fill={C.gold} />
      <path d="M0 184C90 144 170 172 250 178S350 162 400 168V240H0z" fill="#D49A4A" />
      <path d="M0 212C100 192 190 208 280 212S360 202 400 208V240H0z" fill={C.dclay} />
      <path d="M60 154q80-30 200 0" stroke={C.ivory} strokeWidth="1.2" opacity=".5" fill="none" />
      <Camel x={90} y={170} s={.62} /><Camel x={150} y={176} s={.55} /><Camel x={206} y={182} s={.5} />
    </>);
  }
}
function Zellige({ y, h, id, op = .5 }: { y: number; h: number; id: string; op?: number }) {
  return (<>
    <defs><pattern id={id} width="26" height="26" patternUnits="userSpaceOnUse"><path d="M13 2l3.2 7.8L24 6l-3.8 7.8L28 17l-7.8 3.2L24 28l-7.8-3.8L13 32l-3.2-7.8L2 28l3.8-7.8L-2 17l7.8-3.2L2 6l7.8 3.8z" fill="none" stroke="#E9B875" strokeWidth=".9" /></pattern></defs>
    <rect y={y} width="400" height={h} fill={`url(#${id})`} opacity={op} />
  </>);
}

export function Scenery({ variant, seed = '' }: { variant: SceneVariant; seed?: string }) {
  const uid = useId().replace(/:/g, ''); const v = (ALIAS[variant] ?? variant) as SceneVariant; const n = hash(seed || v);
  const sky = SKIES[v] ?? SKIES.adventure; const [a, b, c] = sky[n % sky.length]; const flip = (n >> 1) % 2 === 1 && v !== 'gastronomie';
  const g = `sky${uid}`;
  return (
    <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs><linearGradient id={g} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={a} /><stop offset=".62" stopColor={b} /><stop offset="1" stopColor={c} /></linearGradient></defs>
      <rect width="400" height="240" fill={`url(#${g})`} />
      <g transform={flip ? 'translate(400 0) scale(-1 1)' : undefined}><Content v={v} n={n} /></g>
    </svg>
  );
}

/** Grande illustration du hero d'accueil : front de mer fortifié au coucher du soleil (composition panoramique). */
export function HeroScene() {
  const uid = useId().replace(/:/g, ''); const g = `hs${uid}`;
  const houses = [[430, 270, 38, 46], [472, 258, 30, 58], [506, 276, 40, 40], [550, 262, 34, 54], [588, 280, 44, 36], [636, 268, 36, 48], [676, 282, 40, 34]];
  return (
    <svg viewBox="0 0 800 440" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs><linearGradient id={g} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0B514A" /><stop offset=".5" stopColor="#E9B875" /><stop offset="1" stopColor="#F3D9B7" /></linearGradient></defs>
      <rect width="800" height="440" fill={`url(#${g})`} />
      <circle cx="560" cy="200" r="120" fill="#FFF7EB" opacity=".14" /><circle cx="560" cy="200" r="64" fill="#FFF7EB" opacity=".92" />
      {[0, 1, 2, 3].map((i) => <Bird key={i} x={420 + i * 46} y={70 + (i % 2) * 22} />)}
      <rect y="300" width="800" height="140" fill="#0B514A" />
      {[318, 338, 360, 384].map((y, i) => <path key={y} d={`M0 ${y}q40-${10 - i} 80 0t80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0 80 0`} stroke={i % 2 ? '#F3D9B7' : '#E9B875'} strokeWidth="2" opacity={.5 - i * .08} fill="none" />)}
      <path d="M380 330C420 280 520 250 640 258c60 4 120 14 160 30v62z" fill="#B97F42" />
      <path d="M404 318l30-22h366v26z" fill="#8A5A2B" opacity=".6" />
      <path d="M430 270V228h370v42z" fill="#C98F4E" /><path d={Array.from({ length: 27 }, (_, i) => `M${430 + i * 14} 228h8v-7h-8z`).join('')} fill="#C98F4E" />
      {houses.map(([x, y, w, h], i) => <g key={i}><rect x={x} y={y - h + 40} width={w} height={h} fill={i % 2 ? '#FFF7EB' : '#F3D9B7'} /><rect x={x + w / 2 - 4} y={y - h + 52} width="8" height="12" rx="4" fill="#0B514A" opacity=".6" /></g>)}
      <rect x="640" y="150" width="46" height="92" fill="#C98F4E" /><rect x="648" y="138" width="30" height="14" fill="#B97F42" /><path d="M656 138l8-22 8 22z" fill="#E9B875" />
      {[160, 186, 212].map((y) => <Arch key={y} x={654} y={y} w={18} h={24} fill="#8A5A2B" op={.65} />)}
      <path d="M470 258V200h56v58z" fill="#D9A35E" /><path d={Array.from({ length: 5 }, (_, i) => `M${470 + i * 12} 200h8v-7h-8z`).join('')} fill="#D9A35E" /><Arch x={486} y={218} w={24} h={40} fill="#8A5A2B" op={.7} />
      <path d="M0 400C160 380 300 396 460 388S700 380 800 392V440H0z" fill="#E9B875" /><path d="M0 420C200 410 420 420 800 412V440H0z" fill="#D49A4A" />
      <Palm x={742} y={408} s={1.25} /><Palm x={786} y={416} s={.95} /><Palm x={96} y={420} s={1.2} c="#073F3B" />
    </svg>
  );
}

export function Media({ variant, photo, label, className = '', children, seed }: { variant: SceneVariant; photo?: string; label?: string; className?: string; children?: React.ReactNode; seed?: string }) {
  return (
    <div className={`media ${className}`} {...(label ? { role: 'img', 'aria-label': label } : {})}>
      <Scenery variant={variant} seed={seed} />
      {photo && <div className="media-photo" style={{ backgroundImage: `url(${photo})` }} aria-hidden="true" />}
      {children}
    </div>
  );
}
export const sceneForCategory = (c: string): SceneVariant => ({ surf: 'surf', nature: 'nature', culture: 'culture', gastronomie: 'gastronomie', 'bien-etre': 'wellness', aventure: 'adventure' } as Record<string, SceneVariant>)[c] ?? 'agadir';
export const sceneForDestination = (s: string): SceneVariant => ({ agadir: 'agadir', taghazout: 'taghazout', tafraout: 'tafraout' } as Record<string, SceneVariant>)[s] ?? 'culture';

const ICONS: Record<string, string> = {
  surf: 'M3 15c3-5 6-5 9 0s6 5 9 0M3 20c3-4 6-4 9 0s6 4 9 0M14 4c-3 0-5 3-5 6',
  nature: 'M3 20l6-10 4 6 3-4 5 8zM8 6h.01',
  culture: 'M3 9l9-5 9 5M5 9v9M9 9v9M15 9v9M19 9v9M3 20h18',
  gastronomie: 'M7 3v8a2 2 0 0 0 2 2v8M11 3v6M5 3v6M17 3c-2 2-2 6 0 9v9',
  'bien-etre': 'M12 20c-4-2-7-6-7-10 3 0 5 1 7 4 2-3 4-4 7-4 0 4-3 8-7 10zM12 14c0-4-1-7 0-10 1 3 0 6 0 10z',
  aventure: 'M3 20L12 4l9 16zM9 20l3-6 3 6',
  compass: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM15.5 8.5l-2 5-5 2 2-5z'
};
export function CategoryIcon({ slug }: { slug: string }) {
  return <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={ICONS[slug] ?? ICONS.compass} /></svg>;
}
