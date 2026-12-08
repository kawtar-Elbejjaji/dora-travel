'use client';
import { createContext, useContext, useMemo } from 'react';
import { DICTS, translator, formatDateTime, formatMoney, type Locale, type T } from '@/i18n';

const Ctx = createContext<{ locale: Locale; t: T }>({ locale: 'fr', t: translator('fr') });
export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const v = useMemo(() => ({ locale, t: translator(locale) }), [locale]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
export const useI18n = () => useContext(Ctx);
export { DICTS, formatDateTime, formatMoney };
