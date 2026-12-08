import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { isLocale, translator } from '@/i18n';
import { currentUser } from '@/lib/auth';
import { getAdminOverview } from '@/server/overview';

const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);

/** Lecture seule : compteurs réels issus de la base. Aucune action d'administration n'existe encore côté serveur. */
export default async function Admin({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!isLocale(locale)) notFound();
  const t = translator(locale); const user = await currentUser(); if (!user) redirect(`/${locale}/login?next=/${locale}/admin`);
  if (user.role !== 'admin' && user.role !== 'moderator') return <div className="wrap" style={{ paddingBlock: 28 }}><div className="panel"><p role="alert">{t('admin.forbidden')}</p></div></div>;
  const o = await getAdminOverview();
  return (
    <div className="wrap" style={{ paddingBlock: '28px 8px' }}>
      <h1>{t('admin.title')}</h1><p className="muted">{t('admin.overview')}</p>
      <div className="stats" style={{ marginBlock: 16 }}>
        <div className="stat"><b>{sum(o.users)}</b><span>{t('admin.users')}</span></div><div className="stat"><b>{o.partners.length}</b><span>{t('admin.partners')}</span></div>
        <div className="stat"><b>{sum(o.offers)}</b><span>{t('admin.offers')}</span></div><div className="stat"><b>{sum(o.bookings)}</b><span>{t('admin.bookings')}</span></div>
      </div>
      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(300px,1fr))' }}>
        <section className="panel"><h2 style={{ fontSize: '1.15rem' }}>{t('admin.users')}</h2>
          <table className="t"><tbody>{Object.entries(o.users).map(([r, n]) => <tr key={r}><td>{t(`role.${r}`)}</td><td>{n}</td></tr>)}</tbody></table></section>
        <section className="panel"><h2 style={{ fontSize: '1.15rem' }}>{t('admin.bookings')}</h2>
          {Object.keys(o.bookings).length === 0 ? <p className="muted">—</p> : <table className="t"><tbody>{Object.entries(o.bookings).map(([s, n]) => <tr key={s}><td>{t(`status.${s}`)}</td><td>{n}</td></tr>)}</tbody></table>}</section>
      </div>
      <section className="panel table-wrap" style={{ marginBlockStart: 18 }}><h2 style={{ fontSize: '1.15rem' }}>{t('admin.partnerList')}</h2>
        <table className="t"><thead><tr><th>{t('admin.partners')}</th><th>{t('partner.stat.offers')}</th><th>{t('profile.role')}</th></tr></thead>
          <tbody>{o.partners.map((p) => <tr key={p.id}><td>{p.name}{p.isDemo && <> <span className="badge soft">{t('demo.badge')}</span></>}</td><td>{p.offers}</td><td>{t(`partner.status.${p.status}`)}</td></tr>)}</tbody></table></section>
      <p className="alert info small" style={{ marginBlockStart: 18 }}>{t('admin.soon')}</p>
      <p><Link href={`/${locale}/profile`}>{t('nav.profile')}</Link></p>
    </div>
  );
}
