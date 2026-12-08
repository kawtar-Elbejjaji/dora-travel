import fr from './dictionaries/fr.json';
import en from './dictionaries/en.json';
import ar from './dictionaries/ar.json';
import de from './dictionaries/de.json';

export const LOCALES = ['fr', 'en', 'ar', 'de'] as const;
export type Locale = (typeof LOCALES)[number];
export type Dict = Record<string, string>;
export const DICTS: Record<Locale, Dict> = { fr, en, ar, de };
export const isLocale = (s: string): s is Locale => (LOCALES as readonly string[]).includes(s);
export const dirOf = (l: Locale) => (l === 'ar' ? 'rtl' : 'ltr');
export const INTL_LOCALE: Record<Locale, string> = { fr: 'fr-MA', en: 'en-GB', ar: 'ar-MA-u-nu-latn', de: 'de-DE' };
export const LOCALE_LABEL: Record<Locale, string> = { fr: 'Français', en: 'English', ar: 'العربية', de: 'Deutsch' };

export function translator(l: Locale) {
  const d = DICTS[l];
  return (key: string, vars?: Record<string, string | number>) => {
    const one = vars && Number(vars.n) === 1 && (d[key + '.one'] ?? DICTS.fr[key + '.one']) !== undefined;
    let s = (one ? d[key + '.one'] ?? DICTS.fr[key + '.one'] : undefined) ?? d[key] ?? DICTS.fr[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
    return s;
  };
}
export type T = ReturnType<typeof translator>;

export const formatMoney = (minor: number, currency: string, l: Locale) =>
  new Intl.NumberFormat(INTL_LOCALE[l], { style: 'currency', currency, maximumFractionDigits: minor % 100 === 0 ? 0 : 2 }).format(minor / 100);
export const formatDateTime = (iso: string, l: Locale) =>
  new Intl.DateTimeFormat(INTL_LOCALE[l], { dateStyle: 'full', timeStyle: 'short', timeZone: 'Africa/Casablanca' }).format(new Date(iso));
export const formatDuration = (min: number, t: T) => (min >= 60 ? `${Math.floor(min / 60)} ${t('exp.hours')}${min % 60 ? ` ${min % 60}` : ''}` : `${min} ${t('exp.minutes')}`);

const dayFmt = (l: Locale) => new Intl.DateTimeFormat(INTL_LOCALE[l], { day: '2-digit', timeZone: 'Africa/Casablanca' });
const monFmt = (l: Locale) => new Intl.DateTimeFormat(INTL_LOCALE[l], { month: 'short', timeZone: 'Africa/Casablanca' });
export const dayMonth = (iso: string, l: Locale) => ({ day: dayFmt(l).format(new Date(iso)), mon: monFmt(l).format(new Date(iso)) });
export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');
