import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef } from 'react';
import { formatDate } from '../i18n.js';
import { cn } from '../lib.js';
import { Prose } from './Prose.jsx';
import { StatusIcon } from './StatusIcon.jsx';

const ease = [0.2, 0.65, 0.3, 1];

function Row({ point, view, lang, selected, onOpen, onHover }) {
  const ref = useRef(null);
  useEffect(() => {
    if (selected) ref.current?.scrollIntoView({ block: 'nearest' });
  }, [selected]);
  return (
    <a
      ref={ref}
      role="listitem"
      href={'#punkt-' + encodeURIComponent(point.id)}
      data-open={point.id}
      data-selected={selected || undefined}
      onClick={event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onOpen(point.id);
      }}
      onMouseMove={() => onHover(point.id)}
      className={cn(
        'vm-point-row flex items-center gap-3 rounded-lg px-3 outline-none transition-colors duration-75 data-[selected]:bg-hover focus-visible:bg-hover',
        view.compact ? 'h-9' : 'h-11',
      )}
    >
      {view.props.id && <span className="w-[76px] shrink-0 truncate font-mono text-[12px] text-subtle-foreground max-sm:hidden">{point.id.toUpperCase()}</span>}
      {view.props.status && <StatusIcon workflow={point.workflow} />}
      <span className="min-w-0 flex-1 truncate text-[14px] text-foreground">{point.title}</span>
      {view.props.status && <span className="w-[92px] shrink-0 truncate text-[12.5px] text-muted-foreground max-sm:hidden">{point.status}</span>}
      {view.props.updated && <span className="w-14 shrink-0 text-right font-mono text-[12px] text-subtle-foreground">{formatDate(point.updated, lang)}</span>}
    </a>
  );
}

/** A point list inside the canvas text: same rows wherever the author put the list. */
function PointRows({ ids, points, shown, t, selectedId, ...rest }) {
  const rows = ids.map(id => points.get(id)).filter(point => point && shown.has(point.id));
  return (
    <div role="list" className="vm-point-list my-4">
      <AnimatePresence initial={false}>
        {rows.map(point => (
          <motion.div
            key={point.id}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.16, ease }}
            className="overflow-hidden border-b border-border/70 first:border-t"
          >
            <Row point={point} selected={selectedId === point.id} {...rest} />
          </motion.div>
        ))}
      </AnimatePresence>
      {!rows.length && <span className="block border-y border-border/70 px-3 py-2.5 text-[12.5px] text-subtle-foreground">{t.emptyList}</span>}
    </div>
  );
}

export function CanvasView({ data, t, lang, view, shown, selected, setSelected, onOpen, scrollRef, restoreScroll, header }) {
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = restoreScroll;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const points = useMemo(() => new Map(data.points.map(point => [point.id, point])), [data.points]);
  const placed = useMemo(() => new Set(Array.from(data.html.matchAll(/data-vm-points="([^"]*)"/g), match => match[1].split(' ').map(decodeURIComponent)).flat()), [data.html]);
  const rest = data.points.filter(point => !placed.has(point.id)).map(point => point.id);
  const rowProps = { points, shown, t, view, lang, onOpen, onHover: setSelected };

  return (
    <div id="canvas" className="mx-auto w-full max-w-[860px] px-4 pt-10 pb-24 sm:px-8">
      {header}
      <Prose
        html={data.html}
        onOpenPoint={onOpen}
        className="vm-canvas-text"
        renderSlot={ids => (
          <PointRows ids={ids} {...rowProps} selectedId={selected} />
        )}
      />
      {rest.length > 0 && (
        <>
          <h2 className="mt-10 mb-2 text-[11px] font-medium tracking-[0.08em] text-subtle-foreground uppercase">{t.morePoints}</h2>
          <PointRows ids={rest} {...rowProps} selectedId={selected} />
        </>
      )}
    </div>
  );
}
