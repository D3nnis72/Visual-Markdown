import { useCallback, useMemo } from 'react';
import { scopeIds } from '../../scope-ids.js';
import { cn } from '../lib.js';

let instances = 0;
const ordinary = event => event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;

/** Markdown rendered by the existing Visual Markdown pipeline, styled by its theme. */
export function Prose({ html, onOpenPoint, className }) {
  // Each copy gets its own ids, so diagrams keep their arrow markers when the same point is on screen twice.
  const prefix = useMemo(() => `v${++instances}-`, []);
  const scoped = useMemo(() => scopeIds(html, prefix), [html, prefix]);
  const onClick = useCallback(event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || !ordinary(event)) return;
    event.preventDefault();
    if (link.dataset.point) {
      onOpenPoint(link.dataset.point);
      return;
    }
    const id = link.getAttribute('href').slice(1);
    event.currentTarget.querySelector(`[id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [onOpenPoint]);

  return (
    <div
      className={cn('markdown-preview vm-prose', className)}
      data-for="preview"
      onClick={onClick}
      dangerouslySetInnerHTML={{ __html: scoped }}
    />
  );
}
