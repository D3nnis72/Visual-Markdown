import { BookOpen, ChevronDown, ChevronRight, ChevronUp, Download, FileCode2, LayoutList, X } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ListView } from './components/ListView.jsx';
import { PointView } from './components/PointView.jsx';
import { ReadingView } from './components/ReadingView.jsx';
import { copy } from './i18n.js';
import { buildGroups, parseHash, routeHash } from './model.js';
import { editor, loadState, saveState } from './state.js';
import { Button } from './ui/button.jsx';
import { Kbd, Tooltip, TooltipProvider } from './ui/tooltip.jsx';

const ease = [0.2, 0.65, 0.3, 1];
const page = {
  initial: direction => ({ opacity: 0, x: direction === 'back' ? -14 : direction === 'forward' ? 14 : 0 }),
  animate: { opacity: 1, x: 0, transition: { duration: 0.2, ease } },
  exit: direction => ({ opacity: 0, x: direction === 'back' ? 10 : direction === 'forward' ? -10 : 0, transition: { duration: 0.09, ease: 'easeIn' } }),
};

const typing = target => target?.closest?.('input, textarea, select, [contenteditable="true"], [role="listbox"], [role="dialog"]');

function Mark() {
  return <span aria-hidden="true" className="size-4 shrink-0 rounded-[5px] border-[1.5px] border-primary bg-[linear-gradient(135deg,transparent_46%,var(--primary)_46%,var(--primary)_54%,transparent_54%)]" />;
}

export function App({ initial }) {
  const [data, setData] = useState(initial);
  const t = copy[data.lang] ?? copy.de;
  const [view, setView] = useState(() => loadState(initial.title));
  const [route, setRoute] = useState(() => location.hash ? parseHash(location.hash) : view.route ?? { view: 'list' });
  const [direction, setDirection] = useState('none');
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState('');
  const [printing, setPrinting] = useState(false);
  const scrollRef = useRef(null);
  const listScroll = useRef(view.listScroll ?? 0);

  const update = useCallback(patch => setView(current => ({ ...current, ...patch })), []);
  useEffect(() => saveState(initial.title, { ...view, route, listScroll: listScroll.current }), [view, route, initial.title]);

  const groups = useMemo(() => buildGroups(data, view), [data, view]);
  const visible = useMemo(() => groups.flatMap(group => view.collapsed.includes(group.key) && group.title ? [] : group.points), [groups, view.collapsed]);
  const point = route.view === 'point' ? data.points.find(candidate => candidate.id === route.id) : null;
  const position = point ? visible.findIndex(candidate => candidate.id === point.id) : -1;

  const go = useCallback((next, how = next.view === 'point' ? 'forward' : 'back') => {
    if (route.view === 'list' && scrollRef.current) listScroll.current = scrollRef.current.scrollTop;
    if (next.view === 'list' && route.view === 'point') setSelected(route.id);
    setDirection(how);
    setRoute(next);
    const hash = routeHash(next);
    try {
      if (location.hash !== hash && !(hash === '#' && !location.hash)) history.pushState(null, '', hash);
    } catch {
      // Embedded previews can block address changes; the view still switches.
    }
  }, [route]);

  const openPoint = useCallback(id => go({ view: 'point', id }), [go]);
  const step = useCallback(delta => {
    const target = visible[position + delta];
    if (target) go({ view: 'point', id: target.id }, delta < 0 ? 'back' : 'forward');
  }, [visible, position, go]);

  // Printing always produces the full reading view, whatever is on screen.
  useEffect(() => {
    let dark = false;
    const before = () => {
      dark = document.body.classList.contains('vscode-dark');
      document.body.classList.remove('vscode-dark');
      flushSync(() => setPrinting(true));
    };
    const after = () => {
      if (dark) document.body.classList.add('vscode-dark');
      setPrinting(false);
    };
    addEventListener('beforeprint', before);
    addEventListener('afterprint', after);
    return () => {
      removeEventListener('beforeprint', before);
      removeEventListener('afterprint', after);
    };
  }, []);

  // Browser back and forward.
  useEffect(() => {
    const onPop = () => {
      setDirection('fade');
      setRoute(parseHash(location.hash));
    };
    addEventListener('popstate', onPop);
    return () => removeEventListener('popstate', onPop);
  }, []);

  // A point that disappears after an edit sends the view back to the list.
  useEffect(() => {
    if (route.view === 'point' && !point) {
      setRoute({ view: 'list' });
      setNotice(t.unavailable);
    }
  }, [route, point, t]);

  useEffect(() => {
    if (route.view !== 'list' && scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [route]);

  // Live updates from the VS Code extension.
  useEffect(() => {
    if (!editor) return undefined;
    const onMessage = ({ data: message }) => {
      if (message?.type === 'update') {
        setData(message.content);
        setNotice('');
      } else if (message?.type === 'error') setNotice(message.message);
    };
    addEventListener('message', onMessage);
    editor.postMessage({ type: 'ready' });
    return () => removeEventListener('message', onMessage);
  }, []);

  // Keyboard: j/k or arrows move, Enter opens, Esc goes back.
  useEffect(() => {
    const onKey = event => {
      if (event.metaKey || event.ctrlKey || event.altKey || typing(event.target)) return;
      const key = event.key;
      if (route.view === 'point') {
        if (key === 'Escape') go({ view: 'list' });
        else if (key === 'ArrowDown' || key === 'j') step(1);
        else if (key === 'ArrowUp' || key === 'k') step(-1);
        else return;
      } else if (route.view === 'list') {
        const index = visible.findIndex(candidate => candidate.id === selected);
        if (key === 'j' || key === 'ArrowDown') setSelected(visible[Math.min(visible.length - 1, index + 1)]?.id ?? null);
        else if (key === 'k' || key === 'ArrowUp') setSelected(visible[Math.max(0, index - 1)]?.id ?? null);
        else if ((key === 'Enter' || key === 'o') && selected && index >= 0) openPoint(selected);
        else if (key === 'V' && event.shiftKey) document.getElementById('display-options')?.click();
        else return;
      } else if (key === 'Escape') go({ view: 'list' }, 'fade');
      else return;
      event.preventDefault();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [route, visible, selected, step, go, openPoint]);

  const reading = route.view === 'reading';
  const screen = reading ? 'reading' : point ? 'point:' + point.id : 'list';

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider>
        {printing && <div className="vm-print vm-app"><ReadingView data={data} t={t} onOpenPoint={openPoint} /></div>}
        <div className="vm-app vm-screen flex h-dvh flex-col bg-background text-foreground antialiased">
          <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border px-4">
            <div className="flex min-w-0 items-center gap-2 text-[13px]">
              {point ? (
                <nav id="breadcrumb" className="flex min-w-0 items-center gap-1.5" aria-label={t.back}>
                  <button type="button" id="back" onClick={() => go({ view: 'list' })} className="flex min-w-0 items-center gap-2 rounded-md px-1 py-0.5 text-muted-foreground transition-colors hover:text-foreground">
                    <Mark /><span className="truncate">{data.title}</span>
                  </button>
                  <ChevronRight className="size-3.5 shrink-0 text-subtle-foreground" />
                  <span id="point-id" aria-current="page" className="shrink-0 font-medium tabular-nums">{point.id.toUpperCase()}</span>
                </nav>
              ) : (
                <div className="flex min-w-0 items-center gap-2">
                  <Mark /><span id="canvas-title" className="truncate font-medium">{data.title}</span>
                  {data.internal && <span className="rounded border border-border px-1.5 text-[11px] text-muted-foreground">{t.internal}</span>}
                </div>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {point && visible.length > 1 && position >= 0 && (
                <div id="point-nav" className="mr-1 flex items-center gap-0.5">
                  <span className="mr-1.5 text-xs text-muted-foreground tabular-nums">{position + 1} / {visible.length}</span>
                  <Tooltip content={t.previous} shortcut="↑">
                    <Button size="icon" variant="outline" aria-label={t.previous} disabled={position <= 0} onClick={() => step(-1)}><ChevronUp /></Button>
                  </Tooltip>
                  <Tooltip content={t.next} shortcut="↓">
                    <Button size="icon" variant="outline" aria-label={t.next} disabled={position >= visible.length - 1} onClick={() => step(1)}><ChevronDown /></Button>
                  </Tooltip>
                </div>
              )}
              {point && editor && (
                <Tooltip content={t.source}>
                  <Button size="icon" id="source" aria-label={t.source} onClick={() => editor.postMessage({ type: 'source', pointId: point.id })}><FileCode2 /></Button>
                </Tooltip>
              )}
              <Tooltip content={reading ? t.workspace : t.reading}>
                <Button size="icon" id="mode" aria-label={reading ? t.workspace : t.reading} aria-pressed={reading}
                  onClick={() => go(reading ? { view: 'list' } : { view: 'reading' }, 'fade')}>
                  {reading ? <LayoutList /> : <BookOpen />}
                </Button>
              </Tooltip>
              {editor && (
                <Tooltip content={t.export}>
                  <Button size="icon" id="export" aria-label={t.export} onClick={() => editor.postMessage({ type: 'export' })}><Download /></Button>
                </Tooltip>
              )}
            </div>
          </header>
          <AnimatePresence>
            {notice && (
              <motion.div
                role="status"
                id="viewer-error"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="shrink-0 overflow-hidden border-b border-border bg-group"
              >
                <div className="flex items-center justify-between gap-3 px-4 py-2 text-[13px] text-muted-foreground">
                  <span>{notice}</span>
                  <Button size="icon" aria-label="OK" onClick={() => setNotice('')}><X /></Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <main ref={scrollRef} className="relative min-h-0 flex-1 overflow-y-auto">
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.div key={screen} custom={direction} variants={page} initial="initial" animate="animate" exit="exit">
                {point ? (
                  <PointView point={point} data={data} lang={data.lang} onOpenPoint={openPoint} />
                ) : reading ? (
                  <ReadingView data={data} t={t} onOpenPoint={openPoint} />
                ) : (
                  <ListView
                    data={data} t={t} lang={data.lang} view={view} update={update} groups={groups}
                    selected={selected} setSelected={setSelected} onOpen={openPoint}
                    scrollRef={scrollRef} restoreScroll={listScroll.current}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
          {route.view === 'list' && (
            <footer className="pointer-events-none fixed right-4 bottom-3 hidden items-center gap-1.5 text-[11px] text-subtle-foreground md:flex">
              <Kbd>↑</Kbd><Kbd>↓</Kbd> <span className="mr-2">{t.navigate}</span><Kbd>↵</Kbd> <span>{t.open}</span>
            </footer>
          )}
        </div>
      </TooltipProvider>
    </MotionConfig>
  );
}
