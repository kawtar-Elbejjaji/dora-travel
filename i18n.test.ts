import { describe, it, expect } from 'vitest';
import { DICTS, LOCALES, translator, formatMoney, dirOf } from '@/i18n';

describe('i18n', () => {
  const keys = Object.keys(DICTS.fr).sort();
  for (const l of LOCALES) {
    it(`${l} : mêmes clés que le français, aucune valeur vide`, () => {
      expect(Object.keys(DICTS[l]).sort()).toEqual(keys);
      for (const k of keys) expect(DICTS[l][k].trim(), `${l}:${k}`).not.toBe('');
    });
    it(`${l} : mêmes variables {…} que le français`, () => {
      const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
      for (const k of keys) expect(vars(DICTS[l][k]), `${l}:${k}`).toBe(vars(DICTS.fr[k]));
    });
  }
  it('interpolation, direction RTL pour l\'arabe, devise MAD localisée', () => {
    expect(translator('en')('explore.count', { n: 3 })).toBe('3 experiences');
    expect(translator('en')('explore.count', { n: 1 })).toBe('1 experience');   // forme singulière « .one »
    expect(translator('fr')('dest.count', { n: 1 })).toBe('1 expérience');
    expect(translator('de')('req.remaining', { n: 1 })).toBe('1 Platz frei');
    expect(dirOf('ar')).toBe('rtl'); expect(dirOf('fr')).toBe('ltr');
    expect(formatMoney(35000, 'MAD', 'en')).toMatch(/MAD|DH/);
  });
});

import fs from 'node:fs';
import path from 'node:path';
describe('clés utilisées dans le code', () => {
  const files: string[] = [];
  const walk = (d: string) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (/\.tsx?$/.test(f.name)) files.push(p); } };
  walk(path.join(process.cwd(), 'src'));
  it('chaque t(\'…\') littéral existe dans les 4 dictionnaires', () => {
    const missing: string[] = [];
    for (const f of files) for (const m of fs.readFileSync(f, 'utf8').matchAll(/\bt\(\s*'([a-zA-Z0-9_.]+)'/g)) for (const l of LOCALES) if (!(m[1] in DICTS[l])) missing.push(`${l}:${m[1]} (${path.basename(f)})`);
    expect(missing).toEqual([]);
  });
  it('chaque clé dynamique t(`prefixe.${x}`) a ses variantes attendues', () => {
    for (const k of ['status', 'bookings.tab', 'role', 'offer.status', 'partner.status', 'home.how', 'explore.sort', 'err']) expect(Object.keys(DICTS.fr).some((x) => x.startsWith(k + '.'))).toBe(true);
  });
});
