import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { scopeIds } from '../../scope-ids.js';
import { cn } from '../lib.js';

let instances = 0;
const ordinary = event => event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;

/**
 * Markdown rendered by the existing Visual Markdown pipeline, styled by its theme.
 * With renderSlot, every point list placeholder in the text gets a live React list in its place,
 * and `controls` goes into the `data-vm-controls` placeholder, if the text has one.
 */
export function Prose({ html, onOpenPoint, onAnchor, onFile, className, renderSlot, controls }) {
  // Each copy gets its own ids, so diagrams keep their arrow markers when the same point is on screen twice.
  const prefix = useMemo(() => `v${++instances}-`, []);
  // React 19 resets innerHTML whenever this object changes, which would drop the lists rendered into it.
  const inner = useMemo(() => ({ __html: scopeIds(html, prefix) }), [html, prefix]);
  const ref = useRef(null);
  const [slots, setSlots] = useState([]);
  const [controlSlot, setControlSlot] = useState(null);
  const slotted = Boolean(renderSlot);

  useLayoutEffect(() => {
    if (!slotted) return;
    setControlSlot(ref.current.querySelector('[data-vm-controls]'));
    setSlots(Array.from(ref.current.querySelectorAll('[data-vm-points]'), element => ({
      element, ids: element.dataset.vmPoints.split(' ').filter(Boolean).map(decodeURIComponent),
    })));
  }, [inner, slotted]);

  const onClick = useCallback(event => {
    if (event.defaultPrevented || !ordinary(event)) return;
    const link = event.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href');
    // Links to other Markdown files open them in the viewer, when the editor can do that.
    if (!href.startsWith('#')) {
      if (onFile && !/^[a-z][a-z0-9+.-]*:/i.test(href) && /\.md(?:#|$)/i.test(href)) {
        event.preventDefault();
        onFile(href);
      }
      return;
    }
    event.preventDefault();
    if (link.dataset.point) {
      onOpenPoint(link.dataset.point);
      return;
    }
    const id = href.slice(1);
    const target = event.currentTarget.querySelector(`[id="${CSS.escape(id)}"]`);
    // A section of the canvas text, linked from a point's own page: the canvas shows it.
    if (target) target.scrollIntoView({ block: 'start', behavior: 'smooth' });
    else onAnchor?.(id.replace(/^v\d+-/, ''));
  }, [onOpenPoint, onAnchor, onFile]);

  return (
    <>
      <div
        ref={ref}
        className={cn('markdown-preview vm-prose', className)}
        data-for="preview"
        onClick={onClick}
        dangerouslySetInnerHTML={inner}
      />
      {slotted && slots.map((slot, index) => createPortal(renderSlot(slot.ids, index), slot.element, index))}
      {controlSlot && controls && createPortal(controls, controlSlot)}
    </>
  );
}
