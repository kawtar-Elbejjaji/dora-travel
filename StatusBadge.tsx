import type { T } from '@/i18n';
const MARK: Record<string, string> = { pending_partner: '⏳', counterproposed: '↔', confirmed: '✓', completed: '✓', rejected: '✕', cancelled: '✕', expired: '⌛', no_show: '✕' };
export function StatusBadge({ status, t }: { status: string; t: T }) {
  return <span className={`status ${status}`}><span aria-hidden="true">{MARK[status]}</span>{t(`status.${status}`)}</span>;
}
