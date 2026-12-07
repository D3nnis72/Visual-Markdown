import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { scopeIds } from '../../scope-ids.js';
import { cn } from '../lib.js';
import { FeedbackHandle } from './Feedback.jsx';
import { mediaFrom, useMedia } from './Lightbox.jsx';

let instances = 0;
const ordinary = event => event.button === 0 && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
const unscoped = id => id.replace(/^v\d+-/, '');
const chevron = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const linkIcon = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.8 9.2a2.6 2.6 0 0 0 3.7 0l2.2-2.2a2.6 2.6 0 0 0-3.7-3.7l-.6.6M9.2 6.8a2.6 2.6 0 0 0-3.7 0L3.3 9a2.6 2.6 0 0 0 3.7 3.7l.6-.6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';

/**
 * Second level headings get a fold arrow and a link button; a folded heading hides everything up to the next one.
 * The text is plain HTML from the renderer, so this works on the DOM after every render.
 */
function decorateSections(root, folding) {
  let hiding = false;
  for (const element of root.children) {
    if (element.tagName === 'H2' && element.id) {
      const id = unscoped(element.id);
      if (!element.querySelector(':scope > .vm-fold')) {
        element.classList.add('vm-foldable');
        element.insertAdjacentHTML('afterbegin', `<button type="button" class="vm-fold" data-vm-fold tabindex="-1" aria-label="${folding.labels.fold}">${chevron}</button>`);
        element.insertAdjacentHTML('beforeend', `<button type="button" class="vm-heading-link" data-vm-link tabindex="-1" aria-label="${folding.labels.link}" title="${folding.labels.link}">${linkIcon}</button>`);
      }
      hiding = folding.folded.includes(id);
      element.toggleAttribute('data-folded', hiding);
      element.querySelector(':scope > .vm-fold')?.setAttribute('aria-expanded', String(!hiding));
    } else if (element.tagName === 'H1') hiding = false;
    else element.hidden = hiding;
  }
}

/**
 * Markdown rendered by the existing Visual Markdown pipeline, styled by its theme.
 * With renderSlot, every point list placeholder in the text gets a live React list in its place,
 * and `controls` goes into the `data-vm-controls` placeholder, if the text has one.
 */
export function Prose({ html, onOpenPoint, onAnchor, onFile, className, renderSlot, controls, folding, t }) {
  const openMedia = useMedia();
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

  useLayoutEffect(() => {
    if (folding) decorateSections(ref.current, folding);
  }, [inner, folding]);

  const onClick = useCallback(event => {
    if (event.defaultPrevented || !ordinary(event)) return;
    const heading = event.target.closest('h2.vm-foldable');
    if (heading && folding) {
      const id = unscoped(heading.id);
      if (event.target.closest('[data-vm-fold]')) {
        event.preventDefault();
        folding.onFold(id);
        return;
      }
      if (event.target.closest('[data-vm-link]')) {
        event.preventDefault();
        // A heading with {#id} in the source gets its id on an anchor right before it; the link uses that one.
        let before = heading.previousElementSibling;
        while (before?.matches('[data-vm-controls]')) before = before.previousElementSibling;
        const anchor = before?.matches('.vm-anchor[id]') ? unscoped(before.id) : id;
        folding.onLink(anchor, heading.textContent.trim());
        return;
      }
    }
    const link = event.target.closest('a[href]');
    if (!link) {
      const media = openMedia && mediaFrom(event.target);
      if (media) {
        event.preventDefault();
        openMedia(media);
      }
      return;
    }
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
  }, [onOpenPoint, onAnchor, onFile, folding, openMedia]);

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
      {t && <FeedbackHandle root={ref} t={t} />}
    </>
  );
}
