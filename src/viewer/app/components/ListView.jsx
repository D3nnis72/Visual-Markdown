import { ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { formatDate } from '../i18n.js';
import { cn } from '../lib.js';
import { FILTERS } from '../model.js';
import { DisplayOptions } from './DisplayOptions.jsx';
import { StatusIcon, TopicDot, topicColor } from './StatusIcon.jsx';

const ease = [0.2, 0.65, 0.3, 1];
export const label = 'text-[11px] font-medium tracking-[0.08em] uppercase';

/** Column template for the table; hidden properties drop their column. */
function columns(view) {
  const topic = view.props.topic && view.groupBy !== 'topic';
  const status = view.props.status && view.groupBy !== 'status';
  return {
    topic, status,
    template: [
      view.props.id && '92px', 'minmax(0,1fr)', topic && 'minmax(0,200px)', status && '128px', view.props.updated && '72px',
    ].filter(Boolean).join(' '),
    // Narrow windows keep ID, title and date; status moves in front of the title.
    narrow: [view.props.id && '76px', 'minmax(0,1fr)', view.props.updated && '56px'].filter(Boolean).join(' '),
  };
}

function Tabs({ data, t, filter, onFilter }) {
  return (
    <nav className="flex min-w-0 items-center gap-0.5 overflow-x-auto rounded-lg border border-border bg-panel p-0.5" aria-label={t.status}>
      {FILTERS.map(key => {
        const count = key === 'all' ? data.points.length : data.points.filter(point => point.workflow === key).length;
        const active = filter === key;
        return (
          <button
            key={key}
            type="button"
            data-filter={key}
            aria-pressed={active}
            onClick={() => onFilter(key)}
            className={cn(
              'relative inline-flex h-7 shrink-0 items-center gap-2 rounded-md px-2.5 text-[13px] transition-colors duration-100 outline-none focus-visible:ring-2 focus-visible:ring-ring/60',
              active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {active && (
              <motion.span
                layoutId="active-tab"
                className="absolute inset-0 rounded-md bg-active shadow-[inset_0_0_0_1px_var(--border-strong)]"
                transition={{ type: 'spring', stiffness: 520, damping: 40 }}
              />
            )}
            <span className="relative">{key === 'all' ? t.all : data.statuses[key]}</span>
            <span className="relative font-mono text-[11px] text-subtle-foreground">{count}</span>
          </button>
        );
      })}
    </nav>
  );
}

function Row({ point, data, view, lang, cols, selected, onOpen, onHover }) {
  const ref = useRef(null);
  useEffect(() => {
    if (selected) ref.current?.scrollIntoView({ block: 'nearest' });
  }, [selected]);
  return (
    <a
      ref={ref}
      href={'#punkt-' + encodeURIComponent(point.id)}
      data-open={point.id}
      data-selected={selected || undefined}
      onClick={event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onOpen(point.id);
      }}
      onMouseMove={() => onHover(point.id)}
      style={{ '--cols': cols.template, '--cols-narrow': cols.narrow }}
      className={cn(
        'grid grid-cols-[var(--cols-narrow)] items-center gap-3 rounded-lg px-3 outline-none transition-colors duration-75 sm:grid-cols-[var(--cols)] sm:gap-4',
        view.compact ? 'h-9' : 'h-12',
        'data-[selected]:bg-hover focus-visible:bg-hover',
      )}
    >
      {view.props.id && <span className="truncate font-mono text-[12px] text-subtle-foreground">{point.id.toUpperCase()}</span>}
      <span className="flex min-w-0 items-center gap-2.5">
        {view.props.status && <StatusIcon workflow={point.workflow} className={cols.status ? 'sm:hidden' : undefined} />}
        <span className="truncate text-[14px] text-foreground">{point.title}</span>
      </span>
      {cols.topic && (
        <span className="flex min-w-0 items-center gap-2 text-[13px] text-muted-foreground max-sm:hidden">
          <TopicDot color={topicColor(data.topics, point.topic)} />
          <span className="truncate">{point.topic}</span>
        </span>
      )}
      {cols.status && (
        <span className="flex min-w-0 items-center gap-2 text-[13px] text-muted-foreground max-sm:hidden">
          <StatusIcon workflow={point.workflow} className="size-3" />
          <span className="truncate">{point.status}</span>
        </span>
      )}
      {view.props.updated && (
        <span className="text-right font-mono text-[12px] text-subtle-foreground">{formatDate(point.updated, lang)}</span>
      )}
    </a>
  );
}

function Group({ group, children, collapsed, onToggle, t, data }) {
  return (
    <motion.section
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.18, ease }}
      className="mt-3 first:mt-1"
    >
      {group.title && (
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={!collapsed}
          aria-label={(collapsed ? t.expand : t.collapse) + ': ' + group.title}
          className={cn('group/head sticky top-0 z-10 flex h-9 w-full items-center gap-2 bg-background/85 px-3 text-left text-muted-foreground backdrop-blur-md outline-none focus-visible:text-foreground', label)}
        >
          {group.workflow
            ? <StatusIcon workflow={group.workflow} className="size-3" />
            : <TopicDot color={topicColor(data.topics, group.title)} />}
          <span className="text-foreground/80">{group.title}</span>
          <span className="font-mono tracking-normal text-subtle-foreground">{group.points.length}</span>
          <ChevronRight className={cn('ml-0.5 size-3.5 text-subtle-foreground opacity-0 transition duration-150 group-hover/head:opacity-100 group-focus-visible/head:opacity-100', !collapsed && 'rotate-90', collapsed && 'opacity-100')} />
        </button>
      )}
      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.ul
            key="rows"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease }}
            className="overflow-hidden"
          >
            {children}
          </motion.ul>
        )}
      </AnimatePresence>
    </motion.section>
  );
}

export function ListView({ data, t, lang, view, update, groups, selected, setSelected, onOpen, scrollRef, restoreScroll }) {
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = restoreScroll;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = key => update({
    collapsed: view.collapsed.includes(key) ? view.collapsed.filter(item => item !== key) : [...view.collapsed, key],
  });
  const cols = columns(view);
  const topics = new Set(data.points.map(point => point.topic)).size;

  return (
    <div id="work" className="mx-auto w-full max-w-[1120px] px-4 pt-10 pb-24 sm:px-8">
      <div className="mb-7 px-3">
        <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.02em] text-foreground">{data.title}</h1>
        <p className="mt-1.5 text-[13px] text-muted-foreground">
          <span className="font-mono">{data.points.length}</span> {t.pointsLabel} · <span className="font-mono">{topics}</span> {t.topicsLabel}
        </p>
      </div>
      <div className="mb-3 flex items-center justify-between gap-3 px-1">
        <Tabs data={data} t={t} filter={view.filter} onFilter={filter => update({ filter })} />
        <DisplayOptions t={t} view={view} update={update} />
      </div>
      <div
        style={{ '--cols': cols.template }}
        className={cn('grid grid-cols-[var(--cols)] gap-4 border-b border-border px-3 pt-3 pb-2.5 text-subtle-foreground max-sm:hidden', label)}
        aria-hidden="true"
      >
        {view.props.id && <span>{t.id}</span>}
        <span>{t.point}</span>
        {cols.topic && <span>{t.topic}</span>}
        {cols.status && <span>{t.status}</span>}
        {view.props.updated && <span className="text-right">{t.updatedShort}</span>}
      </div>
      <motion.div
        key={view.groupBy + view.orderBy}
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease }}
        id="groups"
        data-group-by={view.groupBy}
      >
        <AnimatePresence initial={false}>
          {groups.map(group => (
            <Group
              key={group.key}
              group={group}
              t={t}
              data={data}
              collapsed={Boolean(group.title) && view.collapsed.includes(group.key)}
              onToggle={() => toggle(group.key)}
            >
              <AnimatePresence initial={false}>
                {group.points.map(point => (
                  <motion.li
                    key={point.id}
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.16, ease }}
                    className="overflow-hidden border-b border-border/70 last:border-0"
                  >
                    <Row point={point} data={data} view={view} lang={lang} cols={cols} selected={selected === point.id} onOpen={onOpen} onHover={setSelected} />
                  </motion.li>
                ))}
              </AnimatePresence>
            </Group>
          ))}
        </AnimatePresence>
        {!groups.length && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="px-4 py-16 text-center text-[13px] text-muted-foreground">
            {t.empty}
          </motion.p>
        )}
      </motion.div>
    </div>
  );
}
