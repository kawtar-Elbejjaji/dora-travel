'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { LOCALES, LOCALE_LABEL, type Locale } from '@/i18n';
import { useI18n } from './I18nProvider';

export function LanguageSwitcher() {
  const { locale, t } = useI18n();
  const path = usePathname(); const router = useRouter(); const sp = useSearchParams();
  return (
    <select className="lang" aria-label={t('common.language')} value={locale}
      onChange={(e) => {
        const next = e.target.value as Locale;
        const rest = path.split('/').slice(2).join('/');
        const qs = sp.toString();
        router.push(`/${next}${rest ? '/' + rest : ''}${qs ? '?' + qs : ''}`);
      }}>
      {LOCALES.map((l) => <option key={l} value={l} lang={l}>{LOCALE_LABEL[l]}</option>)}
    </select>
  );
}
