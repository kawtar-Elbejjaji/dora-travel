'use client';
import { useRouter } from 'next/navigation';
import { api } from './client-api';
import { useI18n } from './I18nProvider';
export function LogoutButton() {
  const { t, locale } = useI18n(); const router = useRouter();
  return <button className="btn ghost" type="button" onClick={async () => { await api('/api/v1/auth/logout'); router.push(`/${locale}`); router.refresh(); }}>{t('nav.logout')}</button>;
}
