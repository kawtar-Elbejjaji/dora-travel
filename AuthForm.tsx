'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from './client-api';
import { useI18n } from './I18nProvider';

export function AuthForm({ mode, next }: { mode: 'login' | 'register'; next?: string }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  return (
    <form className="panel" noValidate onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setErr(null);
      const f = new FormData(e.currentTarget);
      const body: Record<string, string> = { email: String(f.get('email')), password: String(f.get('password')) };
      if (mode === 'register') { body.displayName = String(f.get('displayName')); body.locale = locale; }
      const r = await api(`/api/v1/auth/${mode}`, { body });
      setBusy(false);
      if (!r.ok) { setErr(r.code ?? 'INTERNAL'); return; }
      router.push(next && next.startsWith(`/${locale}/`) ? next : `/${locale}`); router.refresh();
    }}>
      <h1 style={{ marginBlockStart: 0 }}>{mode === 'login' ? t('auth.loginTitle') : t('auth.registerTitle')}</h1>
      {err && <p role="alert" className="alert">{t(`err.${err}`) === `err.${err}` ? t('common.error') : t(`err.${err}`)}</p>}
      {mode === 'register' && (<><label htmlFor="displayName">{t('auth.name')}</label><input id="displayName" name="displayName" required minLength={2} autoComplete="name" /></>)}
      <label htmlFor="email">{t('auth.email')}</label>
      <input id="email" name="email" type="email" required autoComplete="email" inputMode="email" dir="ltr" />
      <label htmlFor="password">{t('auth.password')}</label>
      <input id="password" name="password" type="password" required minLength={mode === 'register' ? 10 : 1} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} aria-describedby={mode === 'register' ? 'pw-hint' : undefined} dir="ltr" />
      {mode === 'register' && <p id="pw-hint" className="small muted">{t('auth.passwordHint')}</p>}
      <p><button className="btn" disabled={busy} type="submit">{mode === 'login' ? t('nav.login') : t('nav.register')}</button></p>
      <p className="small">{mode === 'login' ? t('auth.noAccount') : t('auth.haveAccount')}{' '}
        <Link href={`/${locale}/${mode === 'login' ? 'register' : 'login'}`}>{mode === 'login' ? t('nav.register') : t('nav.login')}</Link></p>
    </form>
  );
}
