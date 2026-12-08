import { notFound } from 'next/navigation';
import { isLocale, translator } from '@/i18n';
import { AuthForm } from '@/components/AuthForm';
import { Scenery } from '@/components/Scenery';

export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound();
  const { next } = await searchParams; const t = translator(locale);
  return (
    <>
      <section className="page-hero"><div className="scene"><Scenery variant="coast" /></div><div className="wrap"><p className="serif" style={{ fontSize: '1.6rem', margin: 0, color: 'var(--gold)' }}>{t('footer.tagline')}</p></div></section>
      <div className="wrap" style={{ maxWidth: 520, marginBlock: '-28px 40px', position: 'relative' }}><AuthForm mode="register" next={next} /></div>
    </>
  );
}
