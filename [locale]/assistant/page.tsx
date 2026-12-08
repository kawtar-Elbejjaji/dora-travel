import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isLocale, translator } from '@/i18n';
import { Scenery } from '@/components/Scenery';

/** Interface de l'assistant : AUCUNE réponse simulée. Tant qu'aucun service d'IA n'est branché, la saisie est désactivée et annoncée comme telle. */
export default async function Assistant({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound();
  const t = translator(locale);
  return (
    <>
      <section className="page-hero"><div className="scene"><Scenery variant="adventure" seed="assistant" /></div><div className="wrap"><h1>{t('assistant.title')}</h1><p><span className="badge">{t('common.soon')}</span></p></div></section>
      <div className="wrap">
        <section className="chat" aria-labelledby="assistant-state">
          <h2 id="assistant-state" className="sr">{t('assistant.title')}</h2>
          <p className="bubble" role="status">{t('assistant.body')}</p>
          <h3 style={{ fontSize: '1rem', marginBlockStart: 18 }}>{t('assistant.examples')}</h3>
          <ul className="examples">{[1, 2, 3, 4].map((n) => <li key={n}>{t(`assistant.q${n}`)}</li>)}</ul>
          <fieldset className="composer" disabled>
            <legend className="sr">{t('assistant.legend')}</legend>
            <label htmlFor="msg" className="sr">{t('assistant.input')}</label>
            <input id="msg" placeholder={t('assistant.input')} />
            <button className="btn" type="button" aria-label={t('assistant.input')}><span aria-hidden="true" className="flip">→</span></button>
          </fieldset>
          <p className="small muted" style={{ marginBlockStart: 14 }}>{t('assistant.meanwhile')} <Link href={`/${locale}/explore`}>{t('nav.explore')}</Link></p>
        </section>
      </div>
    </>
  );
}
