import { BookOpen, ChevronDown, ChevronUp, ListTree, Search, X } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { CanvasView } from './components/CanvasView.jsx';
import { CommandMenu } from './components/CommandMenu.jsx';
import { ExportMenu } from './components/ExportMenu.jsx';
import { FeedbackContext, FeedbackDialog } from './components/Feedback.jsx';
import { LinkActions } from './components/LinkActions.jsx';
import { Lightbox, MediaContext } from './components/Lightbox.jsx';
import { ScrollAids } from './components/ScrollAids.jsx';
import { SourceMenu } from './components/SourceMenu.jsx';
import { SubPage } from './components/SubPage.jsx';
import { ViewMenu } from './components/ViewMenu.jsx';
import { WIDTHS, nextZoom, outlineLayout } from './view.js';
import { OverviewControls, OverviewHeader } from './components/Overview.jsx';
import { ListView } from './components/ListView.jsx';
import { PointView } from './components/PointView.jsx';
import { ReadingView } from './components/ReadingView.jsx';
import { copy } from './i18n.js';
import { buildGroups, canvasOrder, listOf, movePoint, parseHash, passes, routeHash, setPointPriority, setPointWorkflow } from './model.js';
import { editor, loadState, saveState } from './state.js';
import { useScrollSync } from './sync.js';
import { Button } from './ui/button.jsx';
import { Kbd, Tooltip, TooltipProvider } from './ui/tooltip.jsx';

const ease = [0.2, 0.65, 0.3, 1];
const page = {
  initial: direction => ({ opacity: 0, x: direction === 'back' ? -14 : direction === 'forward' ? 14 : 0 }),
  animate: { opacity: 1, x: 0, transition: { duration: 0.2, ease } },
  exit: direction => ({ opacity: 0, x: direction === 'back' ? 10 : direction === 'forward' ? -10 : 0, transition: { duration: 0.09, ease: 'easeIn' } }),
};

const typing = target => target?.closest?.('input, textarea, select, [contenteditable="true"], [role="listbox"], [role="dialog"]');

async function writeClipboard(text) {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Sandboxed file previews can deny the Clipboard API.
  }
  const active = document.activeElement;
  const field = document.createElement('textarea');
  field.value = text;
  field.readOnly = true;
  field.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
  (active?.closest('[role="dialog"]') ?? document.body).append(field);
  try {
    field.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    field.remove();
    active?.focus({ preventScroll: true });
  }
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
  const [menu, setMenu] = useState(false);
  const [sourceOpen, setSourceOpen] = useState(false);
  const [media, setMedia] = useState(null);
  const [toast, setToast] = useState('');
  const [feedback, setFeedback] = useState(null);
  const scrollRef = useRef(null);
  const listScroll = useRef(view.listScroll ?? 0);

  const update = useCallback(patch => setView(current => ({ ...current, ...patch })), []);
  useEffect(() => saveState(initial.title, { ...view, route, listScroll: listScroll.current }), [view, route, initial.title]);
  // The reading position survives a reload of the window: it is saved shortly after scrolling stops.
  const saved = useRef(null);
  saved.current = { ...view, route };
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return undefined;
    let timer = 0;
    const onScroll = () => {
      if (saved.current.route.view !== 'list') return;
      listScroll.current = scroller.scrollTop;
      clearTimeout(timer);
      timer = setTimeout(() => saveState(initial.title, { ...saved.current, listScroll: listScroll.current }), 250);
    };
    scroller.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      scroller.removeEventListener('scroll', onScroll);
      clearTimeout(timer);
    };
  }, [initial.title]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 1800);
    return () => clearTimeout(timer);
  }, [toast]);

  const groups = useMemo(() => buildGroups(data, view), [data, view]);
  const shown = useMemo(() => new Set(data.points.filter(point => passes(point, view)).map(point => point.id)), [data, view]);
  const visible = useMemo(() => {
    if (view.layout === 'list') return groups.flatMap(group => view.collapsed.includes(group.key) && group.title ? [] : group.points);
    const byId = new Map(data.points.map(point => [point.id, point]));
    return canvasOrder(data).filter(id => shown.has(id)).map(id => byId.get(id));
  }, [groups, view.collapsed, view.layout, data, shown]);
  const point = route.view === 'point' ? data.points.find(candidate => candidate.id === route.id) : null;
  const source = point?.source ?? data.source;
  const position = point ? visible.findIndex(candidate => candidate.id === point.id) : -1;
  // Unit sections of the document, such as tickets, open as pages of their own.
  const pages = useMemo(() => data.pages ?? [], [data.pages]);
  const subPage = route.view === 'page' ? pages.find(candidate => candidate.id === route.id) : null;
  const pageIndex = subPage ? pages.indexOf(subPage) : -1;

  const go = useCallback((next, how = next.view === 'point' || next.view === 'page' ? 'forward' : 'back') => {
    if (route.view === 'list' && scrollRef.current) listScroll.current = scrollRef.current.scrollTop;
    if (next.view === 'list' && route.view === 'point') setSelected(route.id);
    setSourceOpen(false);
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
  // A section anchor from a point page: back to the canvas text, then scroll there once it is rendered.
  const pendingAnchor = useRef(null);
  const openAnchor = useCallback(id => {
    const bare = id.replace(/^punkt-canvas--/, '');
    const inPage = (data.sections ?? []).find(section => section.id === id)?.page;
    const target = pages.find(candidate => candidate.id === bare || candidate.headingId === id || candidate.id === inPage);
    if (target) {
      if (!(route.view === 'page' && route.id === target.id)) go({ view: 'page', id: target.id });
      return;
    }
    // A folded section opens when something inside it is the target.
    const sections = data.sections ?? [];
    const at = sections.findIndex(section => section.id === id || section.id.endsWith('--' + id));
    const owner = at >= 0 ? sections.slice(0, at + 1).findLast(section => section.level === 2) : null;
    if (owner && view.folded.includes(owner.id)) update({ folded: view.folded.filter(folded => folded !== owner.id) });
    if (route.view === 'list' && view.layout === 'canvas') {
      document.querySelector(`#canvas [id$="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      return;
    }
    pendingAnchor.current = id;
    update({ layout: 'canvas' });
    go({ view: 'list' }, 'back');
  }, [go, update, route, view.layout, view.folded, data.sections, pages]);

  const copyLink = useCallback((id, title) => {
    if (editor) editor.postMessage({ type: 'copyLink', id, title });
    else navigator.clipboard?.writeText(location.href.split('#')[0] + '#' + id).catch(() => {});
    setToast(t.linkCopied);
  }, [t]);
  const folding = useMemo(() => ({
    folded: view.folded,
    onFold: id => setView(current => ({
      ...current, folded: current.folded.includes(id) ? current.folded.filter(folded => folded !== id) : [...current.folded, id],
    })),
    onLink: copyLink,
    labels: { fold: t.fold, link: t.copyLink },
  }), [view.folded, copyLink, t]);
  const foldAll = useCallback(fold => update({ folded: fold ? (data.sections ?? []).filter(section => section.level === 2).map(section => section.id) : [] }), [update, data.sections]);
  const exportAs = useCallback(kind => {
    editor.postMessage({ type: kind === 'pdf' ? 'pdf' : 'export' });
    if (kind === 'pdf') setToast(t.pdfRunning);
  }, [t]);
  useScrollSync({ scrollRef, data, active: route.view === 'list' && view.layout === 'canvas' });

  // The outline: by itself where there is room, on demand everywhere else.
  const [windowWidth, setWindowWidth] = useState(() => innerWidth);
  useEffect(() => {
    const onResize = () => setWindowWidth(innerWidth);
    addEventListener('resize', onResize);
    return () => removeEventListener('resize', onResize);
  }, []);
  const onCanvas = route.view === 'list' && (view.layout === 'canvas' || !data.points.length);
  const outline = outlineLayout({
    mode: view.outline, width: windowWidth, column: 860 * (WIDTHS[view.width] ?? 1), zoom: view.zoom,
    count: onCanvas ? (data.sections ?? []).length : 0,
  });
  const toggleOutline = useCallback(() => update({ outline: outline.visible ? 'closed' : 'open' }), [update, outline.visible]);
  // Feedback goes to the extension, which keeps it in the repo's inbox for the next learning pass.
  const sendFeedback = useCallback(note => {
    const section = (data.sections ?? []).find(candidate => candidate.id === note.headingId);
    editor.postMessage({ type: 'feedback', note: { ...note, line: section?.line ?? null, pointId: point?.id ?? null, title: data.title } });
    setFeedback(null);
    setToast(t.feedbackSaved);
  }, [data, point, t]);
  useEffect(() => {
    if (route.view !== 'list' || !pendingAnchor.current) return undefined;
    const id = pendingAnchor.current;
    const timer = setTimeout(() => {
      pendingAnchor.current = null;
      document.querySelector(`#canvas [id$="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }, 320);
    return () => clearTimeout(timer);
  }, [route]);
  const openFile = useMemo(() => editor ? href => editor.postMessage({ type: 'open', href }) : null, []);

  // Edits go to the extension, which writes the Markdown file; the data changes right away and the saved file confirms it.
  const move = useCallback(change => {
    setData(current => movePoint(current, change));
    editor.postMessage({ type: 'move', ...change });
  }, []);
  const changeWorkflow = useCallback((id, workflow) => {
    setData(current => setPointWorkflow(current, id, workflow));
    editor.postMessage({ type: 'workflow', pointId: id, workflow });
  }, []);
  const changePriority = useCallback((id, priority) => {
    setData(current => setPointPriority(current, id, priority));
    editor.postMessage({ type: 'priority', pointId: id, priority });
  }, []);
  const stepPage = useCallback(delta => {
    const target = pages[pageIndex + delta];
    if (target) go({ view: 'page', id: target.id }, delta < 0 ? 'back' : 'forward');
  }, [pages, pageIndex, go]);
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
    if ((route.view === 'point' && !point) || (route.view === 'page' && !subPage)) {
      setRoute({ view: 'list' });
      setNotice(t.unavailable);
    }
  }, [route, point, subPage, t]);

  useEffect(() => {
    if (route.view !== 'list' && scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [route]);

  const showSourceCopyResult = useCallback(ok => setToast(ok ? t.pathCopied : t.pathCopyFailed), [t]);
  const sourceAction = useCallback(type => {
    setSourceOpen(false);
    editor?.postMessage({ type, pointId: point?.id });
  }, [point?.id]);

  const copySourcePath = useCallback(async () => {
    if (!source) return;
    if (editor) sourceAction('sourcePath');
    else {
      setSourceOpen(false);
      showSourceCopyResult(await writeClipboard(source.path));
    }
  }, [source, sourceAction, showSourceCopyResult]);

  const showLinkCopyResult = useCallback(ok => setToast(ok ? t.linkCopied : t.linkCopyFailed), [t]);

  // Live updates from the VS Code extension.
  useEffect(() => {
    if (!editor) return undefined;
    const onMessage = ({ data: message }) => {
      if (message?.type === 'update') {
        setData(message.content);
        setNotice('');
      } else if (message?.type === 'externalLinkCopied') showLinkCopyResult(message.ok);
      else if (message?.type === 'sourcePathCopied') showSourceCopyResult(message.ok);
      else if (message?.type === 'error') setNotice(message.message);
    };
    addEventListener('message', onMessage);
    editor.postMessage({ type: 'ready' });
    return () => removeEventListener('message', onMessage);
  }, [showLinkCopyResult, showSourceCopyResult]);

  // Keyboard: j/k or arrows move, Enter opens, Esc goes back.
  useEffect(() => {
    const onKey = event => {
      if (event.defaultPrevented || media || feedback || event.target?.closest?.('[role=menu], [data-row-action]')) return;
      if (source && !event.repeat && event.altKey && event.shiftKey && !event.metaKey && !event.ctrlKey && event.code === 'KeyO') {
        event.preventDefault();
        copySourcePath();
        return;
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setMenu(open => !open);
        return;
      }
      const key = event.key;
      // Alt with an arrow moves the selected point in the canvas text, like moving a line in the editor.
      if (event.altKey && editor && route.view === 'list' && view.layout === 'canvas' && selected &&
        (key === 'ArrowUp' || key === 'ArrowDown') && !typing(event.target)) {
        event.preventDefault();
        const down = key === 'ArrowDown';
        const neighbour = visible[visible.findIndex(candidate => candidate.id === selected) + (down ? 1 : -1)];
        // Steps stay in their own block, so their dependencies keep pointing at steps of the same block.
        const own = data.points.find(candidate => candidate.id === selected);
        if (neighbour && own?.kind === 'step' && (own.stage !== neighbour.stage || listOf(data, neighbour.id) !== listOf(data, selected))) return;
        if (neighbour) move({ id: selected, target: neighbour.id, position: down ? 'after' : 'before' });
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey || typing(event.target)) return;
      // Text size: + and - step through the sizes, 0 goes back to normal.
      if (key === '+' || key === '=' || key === '-' || key === '0') {
        event.preventDefault();
        update({ zoom: nextZoom(view.zoom, key === '0' ? 0 : key === '-' ? -1 : 1) });
        return;
      }
      if (key === 'g' && onCanvas && (data.sections ?? []).length) {
        event.preventDefault();
        toggleOutline();
        return;
      }
      if (key === '/') {
        event.preventDefault();
        setMenu(true);
        return;
      }
      if (route.view === 'page') {
        if (key === 'Escape') go({ view: 'list' });
        else if (key === 'ArrowDown' || key === 'j') stepPage(1);
        else if (key === 'ArrowUp' || key === 'k') stepPage(-1);
        else return;
      } else if (route.view === 'point') {
        if (key === 'Escape') go({ view: 'list' });
        else if (key === 's' && editor) document.getElementById('status-menu')?.click();
        else if (key === 'p' && editor) document.getElementById('priority-menu')?.click();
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
    // VS Code's integrated browser forwards unhandled shortcuts from a window-level listener.
    // Handle viewer shortcuts first, after focused controls have had their turn.
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [route, visible, selected, step, go, openPoint, move, view.layout, view.zoom, update, media, feedback, data, onCanvas, toggleOutline, stepPage, source, copySourcePath]);

  const reading = route.view === 'reading';
  const screen = reading ? 'reading' : point ? 'point:' + point.id : subPage ? 'page:' + subPage.id : 'list';

  return (
    <MotionConfig reducedMotion="user">
      <MediaContext.Provider value={setMedia}>
      <FeedbackContext.Provider value={editor ? setFeedback : null}>
      <TooltipProvider>
        {printing && <div className="vm-print vm-app"><ReadingView data={data} t={t} onOpenPoint={openPoint} /></div>}
        <div className="vm-app vm-screen vm-glow flex h-dvh flex-col bg-background text-foreground antialiased">
          <header className="relative z-20 grid h-12 shrink-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 border-b border-border px-4">
            <nav id="breadcrumb" aria-label={t.back} className="flex min-w-0 items-center gap-1.5 text-[13px]">
              {point || reading || subPage ? (
                <button type="button" id="back" onClick={() => go({ view: 'list' }, reading ? 'fade' : 'back')} className="truncate text-muted-foreground transition-colors hover:text-foreground">
                  {data.title}
                </button>
              ) : (
                <span id="canvas-title" className="truncate font-medium text-foreground">{data.title}</span>
              )}
              {point && <>
                <span className="text-subtle-foreground">/</span>
                <span id="point-id" aria-current="page" className="shrink-0 font-mono text-[12px] text-foreground">{point.id.toUpperCase()}</span>
              </>}
              {subPage && <>
                <span className="text-subtle-foreground">/</span>
                <span id="page-crumb" aria-current="page" className="min-w-[6ch] truncate text-foreground">{subPage.title}</span>
              </>}
              {reading && <>
                <span className="text-subtle-foreground">/</span>
                <span aria-current="page" className="shrink-0 text-foreground">{t.reading}</span>
              </>}
              {data.internal && <span className="ml-1 rounded-full border border-border px-2 text-[11px] text-muted-foreground">{t.internal}</span>}
            </nav>
            <button
              type="button"
              id="search"
              onClick={() => setMenu(true)}
              className="flex h-8 w-[min(420px,36vw)] items-center gap-2.5 rounded-lg border border-border bg-panel/80 px-3 text-[13px] text-subtle-foreground transition-colors hover:border-border-strong hover:text-muted-foreground max-sm:w-8 max-sm:justify-center max-sm:px-0"
            >
              <Search className="size-3.5 shrink-0" />
              <span className="flex-1 text-left max-sm:hidden">{data.points.length ? t.search : t.searchDocument}</span>
              <Kbd className="max-sm:hidden">⌘K</Kbd>
            </button>
            <div className="flex items-center justify-end gap-1">
              {subPage && pages.length > 1 && (
                <div id="page-nav" className="mr-1 flex items-center gap-0.5">
                  <span className="mr-1.5 font-mono text-[11px] text-subtle-foreground">{pageIndex + 1}/{pages.length}</span>
                  <Tooltip content={t.previousPage} shortcut="↑">
                    <Button size="icon" aria-label={t.previousPage} disabled={pageIndex <= 0} onClick={() => stepPage(-1)}><ChevronUp /></Button>
                  </Tooltip>
                  <Tooltip content={t.nextPage} shortcut="↓">
                    <Button size="icon" aria-label={t.nextPage} disabled={pageIndex >= pages.length - 1} onClick={() => stepPage(1)}><ChevronDown /></Button>
                  </Tooltip>
                </div>
              )}
              {point && visible.length > 1 && position >= 0 && (
                <div id="point-nav" className="mr-1 flex items-center gap-0.5">
                  <span className="mr-1.5 font-mono text-[11px] text-subtle-foreground">{position + 1}/{visible.length}</span>
                  <Tooltip content={t.previous} shortcut="↑">
                    <Button size="icon" aria-label={t.previous} disabled={position <= 0} onClick={() => step(-1)}><ChevronUp /></Button>
                  </Tooltip>
                  <Tooltip content={t.next} shortcut="↓">
                    <Button size="icon" aria-label={t.next} disabled={position >= visible.length - 1} onClick={() => step(1)}><ChevronDown /></Button>
                  </Tooltip>
                </div>
              )}
              {onCanvas && (data.sections ?? []).length > 0 && (
                <Tooltip content={t.outline} shortcut="G">
                  <Button size="icon" id="outline-toggle" aria-label={t.outline} aria-pressed={outline.visible} data-state={outline.visible ? 'open' : 'closed'} onClick={toggleOutline}><ListTree /></Button>
                </Tooltip>
              )}
              <ViewMenu t={t} view={view} update={update} sections={!point && !reading && view.layout === 'canvas' ? (data.sections ?? []).filter(section => section.level === 2).length : 0} onFoldAll={foldAll} />
              {!reading && (
                <Tooltip content={t.reading}>
                  <Button size="icon" id="mode" aria-label={t.reading} onClick={() => go({ view: 'reading' }, 'fade')}><BookOpen /></Button>
                </Tooltip>
              )}
              {editor && <ExportMenu t={t} onExport={exportAs} />}
              {(point || reading || subPage) && (
                <Tooltip content={t.close} shortcut="Esc">
                  <Button size="icon" id="close" aria-label={t.close} className="ml-1" onClick={() => go({ view: 'list' }, reading ? 'fade' : 'back')}><X /></Button>
                </Tooltip>
              )}
            </div>
          </header>
          <SourceMenu source={source} t={t} open={sourceOpen} onOpenChange={setSourceOpen}
            onOpenSource={editor ? () => sourceAction('source') : undefined}
            onReveal={editor ? () => sourceAction('sourceFolder') : undefined}
            onCopy={copySourcePath} />
          <CommandMenu
            open={menu} onOpenChange={setMenu} data={data} t={t} onOpenPoint={openPoint} onSection={openAnchor}
            onList={() => go({ view: 'list' }, 'fade')} onReading={() => go({ view: 'reading' }, 'fade')}
            onCopySource={source ? copySourcePath : null}
            onExport={editor ? () => exportAs('html') : null} onPdf={editor ? () => exportAs('pdf') : null}
            onFeedback={editor ? () => setFeedback({ kind: 'document', classes: '', section: '', excerpt: '', headingId: null }) : null}
          />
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
          <ScrollAids scrollRef={scrollRef} t={t} screen={screen} />
          <LinkActions t={t} onCopyResult={showLinkCopyResult}>
          <main ref={scrollRef} className="relative min-h-0 flex-1 overflow-y-auto" style={{ '--vm-wide': WIDTHS[view.width] ?? 1 }}>
            <div style={{ zoom: view.zoom }}>
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.div key={screen} custom={direction} variants={page} initial="initial" animate="animate" exit="exit">
                {subPage ? (
                  <SubPage page={subPage} data={data} t={t} onOpenPoint={openPoint} onAnchor={openAnchor} onFile={openFile} />
                ) : point ? (
                  <PointView point={point} data={data} t={t} lang={data.lang} onOpenPoint={openPoint} onAnchor={openAnchor} onFile={openFile} onWorkflow={editor ? changeWorkflow : null} onPriority={editor ? changePriority : null} />
                ) : reading ? (
                  <ReadingView data={data} t={t} onOpenPoint={openPoint} />
                ) : (
                  <motion.div key={view.layout} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease }}>
                  {view.layout === 'list' && data.points.length > 0 ? (
                  <ListView
                    data={data} t={t} lang={data.lang} view={view} update={update} groups={groups}
                    selected={selected} setSelected={setSelected} onOpen={openPoint}
                    scrollRef={scrollRef} restoreScroll={listScroll.current}
                    header={<OverviewHeader data={data} t={t} view={view} update={update} />}
                  />
                ) : (
                  <CanvasView
                    data={data} t={t} lang={data.lang} view={view} shown={shown}
                    selected={selected} setSelected={setSelected} onOpen={openPoint} onMove={editor ? move : null} onPriority={editor ? changePriority : null}
                    onAnchor={openAnchor} onFile={openFile}
                    scrollRef={scrollRef} restoreScroll={listScroll.current}
                    header={<OverviewHeader data={data} t={t} view={view} update={update} controls={false} />}
                    controls={<OverviewControls data={data} t={t} view={view} update={update} />}
                    folding={folding}
                    outline={outline.placement}
                    onCloseOutline={() => update({ outline: 'closed' })}
                  />
                  )}
                  </motion.div>
                )}
              </motion.div>
            </AnimatePresence>
            </div>
          </main>
          </LinkActions>
          <AnimatePresence>
            {toast && (
              <motion.div
                role="status"
                id="toast"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                className="pointer-events-none fixed bottom-5 left-1/2 z-40 -translate-x-1/2 rounded-lg border border-border bg-panel px-3 py-1.5 text-[13px] text-foreground shadow-lg shadow-black/10"
              >
                {toast}
              </motion.div>
            )}
          </AnimatePresence>
          <Lightbox media={media} onClose={() => setMedia(null)} t={t} />
          <FeedbackDialog block={feedback} onClose={() => setFeedback(null)} onSend={sendFeedback} t={t} />
          {route.view === 'list' && data.points.length > 0 && (
            <footer className="pointer-events-none fixed right-5 bottom-4 hidden items-center gap-1.5 text-[11px] text-subtle-foreground 2xl:flex">
              <Kbd>↑</Kbd><Kbd>↓</Kbd> <span className="mr-2">{t.navigate}</span><Kbd>↵</Kbd> <span>{t.open}</span>
              {editor && view.layout === 'canvas' && <><Kbd className="ml-2">⌥</Kbd><Kbd>↑</Kbd><Kbd>↓</Kbd> <span>{t.move}</span></>}
            </footer>
          )}
        </div>
      </TooltipProvider>
      </FeedbackContext.Provider>
      </MediaContext.Provider>
    </MotionConfig>
  );
}
