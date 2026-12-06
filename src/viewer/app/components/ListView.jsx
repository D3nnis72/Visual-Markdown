import { ChevronRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef } from 'react';
import { formatDate } from '../i18n.js';
import { cn } from '../lib.js';
import { FILTERS } from '../model.js';
import { DisplayOptions } from './DisplayOptions.jsx';
import { StatusIcon, TopicDot, topicColor } from './StatusIcon.jsx';

const ease = [0.2, 0.65, 0.3, 1];

function Tabs({ data, t, filter, onFilter }) {
  return (
    <nav className="flex min-w-0 items-center gap-1 overflow-x-auto" aria-label={t.status}>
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
              'relative inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-[13px] transition-colors duration-100 outline-none focus-visible:ring-2 focus-visible:ring-ring/60',
              active ? 'text-foreground' : 'text-muted-foreground hover:bg-hover hover:text-foreground',
            )}
          >
            {active && (
              <motion.span
                layoutId="active-tab"
                className="absolute inset-0 rounded-md border border-border-strong bg-active"
                transition={{ type: 'spring', stiffness: 520, damping: 40 }}
              />
            )}
            <span className="relative">{key === 'all' ? t.all : data.statuses[key]}</span>
            <span className="relative text-xs text-subtle-foreground tabular-nums">{count}</span>
          </button>
        );
      })}
    </nav>
  );
}

function Row({ point, data, view, lang, selected, onOpen, onHover }) {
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
      className={cn(
        'group/row flex items-center gap-3 px-4 text-[13px] outline-none transition-colors duration-75',
        view.compact ? 'h-9' : 'h-11',
        'data-[selected]:bg-hover focus-visible:bg-hover',
      )}
    >
      {view.props.id && <span className="w-[74px] shrink-0 truncate text-muted-foreground tabular-nums">{point.id.toUpperCase()}</span>}
      {view.props.status && <StatusIcon workflow={point.workflow} />}
      <span className="min-w-0 flex-1 truncate font-medium text-foreground">{point.title}</span>
      {view.props.topic && view.groupBy !== 'topic' && (
        <span className="hidden h-6 max-w-[220px] shrink-0 items-center gap-1.5 rounded-full border border-border px-2 text-xs text-muted-foreground sm:inline-flex">
          <TopicDot color={topicColor(data.topics, point.topic)} />
          <span className="truncate">{point.topic}</span>
        </span>
      )}
      {view.props.updated && (
        <span className="w-14 shrink-0 text-right text-xs text-muted-foreground tabular-nums">{formatDate(point.updated, lang)}</span>
      )}
    </a>
  );
}

function Group({ group, children, collapsed, onToggle, t, data }) {
  const count = group.points.length;
  return (
    <motion.section
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.18, ease }}
    >
      {group.title && (
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={!collapsed}
          aria-label={(collapsed ? t.expand : t.collapse) + ': ' + group.title}
          className="sticky top-0 z-10 flex h-9 w-full items-center gap-2 bg-group px-4 text-left text-[13px] outline-none backdrop-blur focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/60"
        >
          <ChevronRight className={cn('size-3.5 text-subtle-foreground transition-transform duration-150', !collapsed && 'rotate-90')} />
          {group.workflow
            ? <StatusIcon workflow={group.workflow} />
            : <TopicDot color={topicColor(data.topics, group.title)} />}
          <span className="font-medium text-foreground">{group.title}</span>
          <span className="text-muted-foreground tabular-nums">{count}</span>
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

  return (
    <div id="work">
      <div className="flex h-11 items-center justify-between gap-3 border-b border-border px-3">
        <Tabs data={data} t={t} filter={view.filter} onFilter={filter => update({ filter })} />
        <DisplayOptions t={t} view={view} update={update} />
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
                  className="overflow-hidden"
                >
                  <Row point={point} data={data} view={view} lang={lang} selected={selected === point.id} onOpen={onOpen} onHover={setSelected} />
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
