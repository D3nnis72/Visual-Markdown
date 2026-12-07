import { Maximize, Minus, Plus, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { scopeIds } from '../../scope-ids.js';
import { Button } from '../ui/button.jsx';

/** Opens an image, diagram or chart from the text large on top of the page. */
export const MediaContext = createContext(null);
export const useMedia = () => useContext(MediaContext);

let copies = 0;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** What a click in the text shows: an image by its source, a diagram or chart as a copy of its SVG. */
export function mediaFrom(target) {
  const image = target.closest('img');
  if (image && !image.closest('a')) return { kind: 'image', src: image.currentSrc || image.src, alt: image.alt };
  const graph = target.closest('figure.viewer-graph');
  if (graph) return { kind: 'graph', html: graph.innerHTML, label: graph.getAttribute('aria-label') ?? '' };
  return null;
}

function naturalSize(element) {
  if (element instanceof HTMLImageElement) return { width: element.naturalWidth, height: element.naturalHeight };
  const svg = element.querySelector('svg');
  const box = svg?.viewBox?.baseVal;
  if (box?.width) return { width: box.width, height: box.height };
  const rect = (svg ?? element).getBoundingClientRect();
  return { width: rect.width || 600, height: rect.height || 400 };
}

export function Lightbox({ media, onClose, t }) {
  const stage = useRef(null);
  const content = useRef(null);
  const [size, setSize] = useState(null);
  const [fit, setFit] = useState(1);
  const [view, setView] = useState({ scale: 1, x: 0, y: 0 });
  const drag = useRef(null);
  const html = useMemo(() => media?.kind === 'graph' ? scopeIds(media.html, `z${++copies}-`) : '', [media]);

  // Starts at the size that fits the window; small diagrams may grow up to three times.
  const measure = useCallback(() => {
    if (!content.current || !stage.current) return;
    const natural = naturalSize(content.current.firstElementChild ?? content.current);
    const box = stage.current.getBoundingClientRect();
    const scale = clamp(Math.min((box.width * 0.92) / natural.width, (box.height * 0.88) / natural.height), 0.05, media?.kind === 'graph' ? 3 : 1);
    setSize(natural);
    setFit(scale);
    setView({ scale, x: 0, y: 0 });
  }, [media]);
  useLayoutEffect(() => {
    if (media) measure();
  }, [media, measure]);
  useEffect(() => {
    if (media) stage.current?.focus();
  }, [media]);

  const zoomBy = (factor, origin) => setView(current => {
    const scale = clamp(current.scale * factor, fit * 0.5, Math.max(8, fit * 4));
    if (!origin || !stage.current) return { ...current, scale };
    // Keeps the point under the cursor in place.
    const box = stage.current.getBoundingClientRect();
    const ox = origin.x - box.left - box.width / 2;
    const oy = origin.y - box.top - box.height / 2;
    const ratio = scale / current.scale;
    return { scale, x: ox - (ox - current.x) * ratio, y: oy - (oy - current.y) * ratio };
  });

  const onKeyDown = event => {
    event.stopPropagation();
    if (event.key === 'Escape') onClose();
    else if (event.key === '+' || event.key === '=') zoomBy(1.25);
    else if (event.key === '-') zoomBy(0.8);
    else if (event.key === '0') setView({ scale: fit, x: 0, y: 0 });
    else return;
    event.preventDefault();
  };

  return (
    <AnimatePresence>
      {media && (
        <motion.div
          key="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={media.alt || media.label || t.enlarge}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="vm-app vm-lightbox fixed inset-0 z-50 flex flex-col bg-background/95 backdrop-blur-md"
        >
          <div className="flex h-12 shrink-0 items-center justify-end gap-1 px-4">
            <span className="mr-auto truncate text-[13px] text-muted-foreground">{media.alt || media.label}</span>
            <Button size="icon" aria-label={t.zoomOut} onClick={() => zoomBy(0.8)}><Minus /></Button>
            <button type="button" onClick={() => setView({ scale: fit, x: 0, y: 0 })} className="w-12 text-center font-mono text-[12px] text-muted-foreground hover:text-foreground">
              {Math.round(view.scale * 100)}%
            </button>
            <Button size="icon" aria-label={t.zoomIn} onClick={() => zoomBy(1.25)}><Plus /></Button>
            <Button size="icon" aria-label={t.fit} onClick={() => setView({ scale: fit, x: 0, y: 0 })}><Maximize /></Button>
            <Button size="icon" aria-label={t.close} className="ml-1" onClick={onClose}><X /></Button>
          </div>
          <div
            ref={stage}
            tabIndex={-1}
            onKeyDown={onKeyDown}
            onWheel={event => zoomBy(Math.exp(-event.deltaY * (event.ctrlKey ? 0.01 : 0.0025)), { x: event.clientX, y: event.clientY })}
            onPointerDown={event => {
              if (event.button !== 0) return;
              drag.current = { x: event.clientX - view.x, y: event.clientY - view.y, moved: false };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={event => {
              if (!drag.current) return;
              drag.current.moved = true;
              setView(current => ({ ...current, x: event.clientX - drag.current.x, y: event.clientY - drag.current.y }));
            }}
            onPointerUp={event => {
              const moved = drag.current?.moved;
              drag.current = null;
              // A click on the empty stage closes, like in an image viewer.
              if (!moved && event.target === stage.current) onClose();
            }}
            onDoubleClick={event => (view.scale > fit * 1.5 ? setView({ scale: fit, x: 0, y: 0 }) : zoomBy(2 / (view.scale / fit), { x: event.clientX, y: event.clientY }))}
            className="relative min-h-0 flex-1 cursor-grab overflow-hidden outline-none active:cursor-grabbing"
          >
            <div
              ref={content}
              className="absolute top-1/2 left-1/2 select-none"
              style={{
                width: size?.width, height: size?.height,
                transform: `translate(-50%, -50%) translate(${view.x}px, ${view.y}px) scale(${view.scale})`,
                visibility: size ? 'visible' : 'hidden',
              }}
            >
              {media.kind === 'image' ? (
                <img src={media.src} alt={media.alt} draggable={false} onLoad={measure} className="block size-full max-w-none" />
              ) : (
                <div className="markdown-preview vm-prose vm-lightbox-graph size-full" data-for="preview">
                  <figure className="viewer-graph m-0 size-full" dangerouslySetInnerHTML={{ __html: html }} />
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
