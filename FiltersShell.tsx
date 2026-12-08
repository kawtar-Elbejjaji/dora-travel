'use client';
import { useId, useState } from 'react';

/** Panneau de filtres : sur mobile, bouton natif (clavier, aria-expanded) ; sur desktop, toujours visible (CSS). */
export function FiltersShell({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false); const id = useId().replace(/:/g, '');
  return (
    <form method="get" className={`filters${open ? ' is-open' : ''}`} aria-label={title}>
      <button type="button" className="toggle" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)}>{title}</button>
      <div id={id} className="fbody">{children}</div>
    </form>
  );
}
