'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from './client-api';
import { useI18n } from './I18nProvider';

/** Cœur favori sur une carte. Appelle l'API réelle /api/v1/favorites ; redirige vers la connexion si besoin. */
export function HeartButton({ experienceId, title, initial, loggedIn }: { experienceId: string; title: string; initial: boolean; loggedIn: boolean }) {
  const { t, locale } = useI18n(); const router = useRouter();
  const [on, setOn] = useState(initial); const [busy, setBusy] = useState(false);
  return (
    <button type="button" className="heart" aria-pressed={on} aria-label={on ? t('exp.fav.removeNamed', { title }) : t('exp.fav.addNamed', { title })} disabled={busy}
      onClick={async () => {
        if (!loggedIn) { router.push(`/${locale}/login`); return; }
        setBusy(true); const r = await api('/api/v1/favorites', { method: on ? 'DELETE' : 'POST', body: { experienceId } }); if (r.ok) setOn(!on); setBusy(false);
      }}>
      <span aria-hidden="true">{on ? '♥' : '♡'}</span>
    </button>
  );
}
