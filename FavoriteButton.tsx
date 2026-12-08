'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from './client-api';
import { useI18n } from './I18nProvider';

export function FavoriteButton({ experienceId, initial, loggedIn }: { experienceId: string; initial: boolean; loggedIn: boolean }) {
  const { t, locale } = useI18n();
  const [on, setOn] = useState(initial); const [busy, setBusy] = useState(false); const router = useRouter();
  return (
    <button type="button" className="btn ghost" aria-pressed={on} disabled={busy} onClick={async () => {
      if (!loggedIn) { router.push(`/${locale}/login`); return; }
      setBusy(true);
      const r = await api('/api/v1/favorites', { method: on ? 'DELETE' : 'POST', body: { experienceId } });
      if (r.ok) setOn(!on);
      setBusy(false);
    }}>
      <span aria-hidden="true">{on ? '♥' : '♡'}</span> {on ? t('exp.fav.remove') : t('exp.fav.add')}
    </button>
  );
}
