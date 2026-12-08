import Link from 'next/link';
import { formatMoney, formatDuration, type Locale, type T } from '@/i18n';
import type { ExperienceCard as Card } from '@/server/catalog';
import { Media, sceneForCategory } from './Scenery';
import { HeartButton } from './HeartButton';

const Heading = ({ level, children }: { level: 2 | 3; children: React.ReactNode }) => (level === 2 ? <h2 className="h3">{children}</h2> : <h3>{children}</h3>);
export function ExperienceCard({ x, locale, t, fav = false, loggedIn = false, layout = 'grid', level = 3 }: { x: Card; locale: Locale; t: T; fav?: boolean; loggedIn?: boolean; layout?: 'grid' | 'list'; level?: 2 | 3 }) {
  return (
    <article className={`xcard${layout === 'list' ? ' row-card' : ''}`}>
      <Media variant={sceneForCategory(x.categorySlug)} seed={x.slug}>{x.isDemo && <span className="badge demo">{t('demo.badge')}</span>}</Media>
      <HeartButton experienceId={x.id} title={x.title} initial={fav} loggedIn={loggedIn} />
      <div className="body">
        <span className="small muted">{x.categoryName} · {x.destinationName}</span>
        <Heading level={level}><Link href={`/${locale}/experiences/${x.slug}`}>{x.title}</Link></Heading>
        <p className="small muted" style={{ margin: 0 }}>{x.summary}</p>
        <div className="foot">
          <span><span className="small muted">{t('card.from')}</span><br /><span className="price">{formatMoney(x.priceMinor, x.currency, locale)}</span></span>
          <span className="small muted">{formatDuration(x.durationMinutes, t)}{x.distanceKm != null ? ` · ${x.distanceKm} km` : ''}</span>
        </div>
      </div>
    </article>
  );
}
