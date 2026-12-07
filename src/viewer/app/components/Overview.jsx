import { FileText, Rows3 } from 'lucide-react';
import { motion } from 'motion/react';
import { formatDate } from '../i18n.js';
import { cn } from '../lib.js';
import { DisplayOptions } from './DisplayOptions.jsx';
import { Tabs } from './ListView.jsx';

const count = (n, one, many) => <><span className="font-mono">{n}</span> {n === 1 ? one : many}</>;

/** Switches the whole page: the document with its text, or only the points grouped in one table. */
function LayoutSwitch({ t, layout, onChange }) {
  return (
    <div className="flex shrink-0 items-center gap-0.5 rounded-lg border border-border bg-panel p-0.5" role="group" aria-label={t.display}>
      {[['canvas', t.layoutCanvas, FileText], ['list', t.layoutList, Rows3]].map(([key, label, Icon]) => (
        <button
          key={key}
          type="button"
          data-layout={key}
          aria-pressed={layout === key}
          onClick={() => onChange(key)}
          className={cn('relative inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 whitespace-nowrap text-[12.5px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60',
            layout === key ? 'text-foreground' : 'text-muted-foreground hover:text-foreground')}
        >
          {layout === key && (
            <motion.span layoutId="active-layout" className="absolute inset-0 rounded-md bg-active shadow-[inset_0_0_0_1px_var(--border-strong)]"
              transition={{ type: 'spring', stiffness: 520, damping: 40 }} />
          )}
          <Icon className="relative size-3.5" />
          <span className="relative max-sm:sr-only">{label}</span>
        </button>
      ))}
    </div>
  );
}

/** Filter tabs and display options. They act on the point lists, so the canvas puts them right above its first one. */
export function OverviewControls({ data, t, view, update, className }) {
  if (!data.points.length) return null;
  return (
    <div className={cn('flex items-center justify-between gap-2 px-1', className)}>
      <Tabs data={data} t={t} filter={view.filter} onFilter={filter => update({ filter })} />
      <DisplayOptions t={t} view={view} update={update} />
    </div>
  );
}

/**
 * Title, counts and the layout switch. The switch changes the whole page, so it stays up here in both
 * layouts; the filters follow below unless the layout places them itself.
 */
export function OverviewHeader({ data, t, view, update, controls = true }) {
  const topics = new Set(data.points.map(point => point.topic)).size;
  const sections = (data.sections ?? []).filter(section => section.level === 2).length;
  // A free document without points is read, not worked through: no filters or layouts.
  const free = !data.points.length;
  const steps = data.points.every(point => point.kind === 'step');
  return (
    <>
      <div className="mb-6 flex items-start justify-between gap-4 px-3">
        <div className="min-w-0">
          <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.02em] text-foreground">{data.title}</h1>
          <p className="mt-1.5 text-[13px] text-muted-foreground">
            {data.status && <span className="text-foreground/80">{data.status} · </span>}
            {data.asOf && <span>{t.asOf} <span className="font-mono">{formatDate(data.asOf, data.lang)}</span> · </span>}
            {free
              ? count(sections, t.sectionLabel, t.sectionsLabel)
              : <>{steps ? count(data.points.length, t.stepLabel, t.stepsLabel) : count(data.points.length, t.pointLabel, t.pointsLabel)} · {count(topics, t.topicLabel, t.topicsLabel)}</>}
          </p>
        </div>
        {!free && <div className="mt-1.5"><LayoutSwitch t={t} layout={view.layout} onChange={layout => update({ layout })} /></div>}
      </div>
      {controls && <OverviewControls data={data} t={t} view={view} update={update} className="mb-8" />}
    </>
  );
}
