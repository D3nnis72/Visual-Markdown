import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatDate } from '../i18n.js';
import { cn } from '../lib.js';
import { blockingPredecessors, stageOrder } from '../model.js';
import { Outline } from './Outline.jsx';
import { OUTLINE_WIDTH } from '../view.js';
import { PriorityIcon } from './PointView.jsx';
import { Prose } from './Prose.jsx';
import { StatusIcon } from './StatusIcon.jsx';

const ease = [0.2, 0.65, 0.3, 1];
const DRAG_TYPE = 'application/x-vm-point';

function Row({ point, view, lang, t, points, selected, onOpen, onHover, drag, list, idWidth }) {
  const ref = useRef(null);
  useEffect(() => {
    if (selected) ref.current?.scrollIntoView({ block: 'nearest' });
  }, [selected]);
  const target = drag?.over?.id === point.id ? drag.over.position : null;
  const pending = point.stage ? blockingPredecessors(point, points) : [];
  return (
    <a
      ref={ref}
      role="listitem"
      href={'#punkt-' + encodeURIComponent(point.id)}
      data-open={point.id}
      data-selected={selected || undefined}
      data-dragging={drag?.id === point.id || undefined}
      draggable={Boolean(drag)}
      onDragStart={drag && (event => {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData(DRAG_TYPE, point.id);
        event.dataTransfer.setData('text/plain', point.title);
        drag.start(point.id, list);
      })}
      onDragEnd={drag && (() => drag.end())}
      onDragOver={drag && (event => {
        if (!drag.id || drag.id === point.id || (drag.list !== list && point.kind === 'step')) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        const box = event.currentTarget.getBoundingClientRect();
        drag.hover(point.id, event.clientY < box.top + box.height / 2 ? 'before' : 'after');
      })}
      onDrop={drag && (event => {
        event.preventDefault();
        drag.drop();
      })}
      onClick={event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onOpen(point.id);
      }}
      onMouseMove={() => onHover(point.id)}
      className={cn(
        'vm-point-row relative flex items-center gap-3 rounded-lg px-3 outline-none transition-[background-color,opacity] duration-75 data-[selected]:bg-hover focus-visible:bg-hover data-[dragging]:opacity-40',
        point.stage ? (view.compact ? 'min-h-9 py-1.5' : 'min-h-11 py-2') : (view.compact ? 'h-9' : 'h-11'),
      )}
    >
      {target && <span aria-hidden="true" className={cn('pointer-events-none absolute inset-x-2 h-0.5 rounded-full bg-primary', target === 'before' ? 'top-0' : 'bottom-0')} />}
      {view.props.id && <span style={{ width: idWidth }} className="shrink-0 truncate font-mono text-[12px] text-subtle-foreground max-sm:hidden">{point.id.toUpperCase()}</span>}
      {view.props.status && <StatusIcon workflow={point.workflow} />}
      {point.priority && <PriorityIcon priority={point.priority} className="-mr-1" />}
      <span className="min-w-0 flex-1">
        <span className={cn('block text-[14px] text-foreground', !point.stage && 'truncate')}>{point.title}</span>
        {pending.length > 0 && (
          <span className="mt-0.5 block text-[12px] text-[var(--st-on-hold)]" title={pending.map(step => step.title).join('\n')}>
            {pending.length === 1 ? t.waitForStep(pending[0].id.toUpperCase()) : t.waitForSteps(pending.length)}
          </span>
        )}
      </span>
      {view.props.status && <span className="w-[92px] shrink-0 truncate text-[12.5px] text-muted-foreground max-sm:hidden">{point.status}</span>}
      {view.props.updated && <span className="w-14 shrink-0 text-right font-mono text-[12px] text-subtle-foreground">{formatDate(point.updated, lang)}</span>}
    </a>
  );
}

/** A point list inside the canvas text: same rows wherever the author put the list. */
function PointRows({ ids, points, shown, t, selectedId, ...rest }) {
  const rows = stageOrder(ids, points).map(id => points.get(id)).filter(point => point && shown.has(point.id));
  const groups = Map.groupBy(rows, point => point.stage ?? 0);
  if (!groups.size) groups.set(0, []);
  // Long step ids like "savings-by-line" get the room they need, up to a limit.
  const idWidth = `${Math.min(20, Math.max(9, ...ids.map(id => id.length))) + 1}ch`;
  return (
    <div className="vm-point-list my-4">
      {Array.from(groups, ([stage, entries]) => (
        <div key={stage} className={stage ? 'mt-4 first:mt-0' : undefined}>
          {stage > 0 && (
            <div role="heading" aria-level="3" className="flex flex-wrap items-baseline gap-x-2 px-3 pb-2">
              <span className="text-[13px] font-medium text-foreground">{t.stage} {stage}</span>
              {entries.length > 1 && <span className="text-[12px] text-muted-foreground">{t.parallel}</span>}
            </div>
          )}
          <div role="list">
            <AnimatePresence initial={false}>
              {entries.map(point => (
                <motion.div
                  key={point.id}
                  layout="position"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.16, ease }}
                  className="overflow-hidden border-b border-border/70 first:border-t"
                >
                  <Row point={point} points={points} t={t} selected={selectedId === point.id} idWidth={idWidth}
                    {...rest} list={stage ? `${rest.list}:${stage}` : rest.list} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      ))}
      {!rows.length && <span className="block border-y border-border/70 px-3 py-2.5 text-[12.5px] text-subtle-foreground">{t.emptyList}</span>}
    </div>
  );
}

export function CanvasView({ data, t, lang, view, shown, selected, setSelected, onOpen, onMove, onAnchor, onFile, scrollRef, restoreScroll, header, controls, folding, outline, onCloseOutline }) {
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = restoreScroll;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // The lists' ids live outside the text: moving a point then leaves the rendered text, and its diagrams, untouched.
  const { html, lists } = useMemo(() => {
    const found = [];
    const text = data.html.replace(/data-vm-points="([^"]*)"/g, (_, ids) => {
      found.push(ids.split(' ').filter(Boolean).map(decodeURIComponent));
      return `data-vm-points="${found.length - 1}"`;
    });
    // The filters go where the points start: before the heading of the first list's section, or right
    // before the list when no heading leads to it. Below the heading they would look like part of that section.
    const first = text.search(/<div[^>]*data-vm-points=/);
    if (first < 0) return { html: text, lists: found };
    const heading = text.lastIndexOf('<h2', first);
    const at = heading >= 0 ? heading : first;
    return { html: text.slice(0, at) + '<div class="vm-controls" data-vm-controls></div>' + text.slice(at), lists: found };
  }, [data.html]);
  const points = useMemo(() => new Map(data.points.map(point => [point.id, point])), [data.points]);
  const placed = new Set(lists.flat());
  const rest = data.points.filter(point => !placed.has(point.id)).map(point => point.id);

  const [dragging, setDragging] = useState(null);
  const [dragList, setDragList] = useState(null);
  const [over, setOver] = useState(null);
  const drag = onMove ? {
    id: dragging,
    list: dragList,
    over,
    start: (id, list) => {
      setDragging(id);
      setDragList(list);
    },
    end: () => {
      setDragging(null);
      setOver(null);
    },
    hover: (id, position) => setOver(current => current?.id === id && current.position === position ? current : { id, position }),
    drop: () => {
      if (dragging && over) onMove({ id: dragging, target: over.id, position: over.position });
      setDragging(null);
      setOver(null);
    },
  } : null;

  const rowProps = { points, shown, t, view, lang, onOpen, onHover: setSelected };

  return (
    // A docked outline takes a column on the right; the text centres in what is left.
    <div style={outline === 'dock' ? { paddingRight: OUTLINE_WIDTH / view.zoom } : undefined}>
    <div id="canvas" className="mx-auto w-full max-w-[calc(860px*var(--vm-wide,1))] px-4 pt-10 pb-24 sm:px-8">
      {header}
      <Outline
        sections={data.sections ?? []} t={t} scrollRef={scrollRef} placement={outline} folded={view.folded} onClose={onCloseOutline}
        onSection={id => {
          onAnchor(id);
          if (outline === 'overlay') onCloseOutline();
        }}
      />
      <Prose
        html={html}
        onOpenPoint={onOpen}
        className="vm-canvas-text"
        onAnchor={onAnchor}
        onFile={onFile}
        folding={folding}
        t={t}
        controls={<div className="mt-10 -mx-1">{controls}</div>}
        renderSlot={ids => (
          <PointRows ids={lists[ids[0]] ?? []} list={ids[0]} {...rowProps} drag={drag} selectedId={selected} />
        )}
      />
      {rest.length > 0 && (
        <>
          {!lists.length && <div className="mt-8 -mx-1">{controls}</div>}
          <h2 className="mt-10 mb-2 text-[11px] font-medium tracking-[0.08em] text-subtle-foreground uppercase">{t.morePoints}</h2>
          <PointRows ids={rest} {...rowProps} selectedId={selected} />
        </>
      )}
    </div>
    </div>
  );
}
