import { FileText, Rows3 } from 'lucide-react';
import { motion } from 'motion/react';
import { formatDate } from '../i18n.js';
import { cn } from '../lib.js';
import { Tooltip } from '../ui/tooltip.jsx';
import { DisplayOptions } from './DisplayOptions.jsx';
import { Tabs } from './ListView.jsx';

function LayoutSwitch({ t, layout, onChange }) {
  return (
    <div className="flex items-center gap-0.5 rounded-lg border border-border bg-panel p-0.5" role="group" aria-label={t.display}>
      {[['canvas', t.layoutCanvas, FileText], ['list', t.layoutList, Rows3]].map(([key, label, Icon]) => (
        <Tooltip key={key} content={label}>
          <button
            type="button"
            data-layout={key}
            aria-pressed={layout === key}
            aria-label={label}
            onClick={() => onChange(key)}
            className={cn('relative inline-flex size-7 items-center justify-center rounded-md outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60',
              layout === key ? 'text-foreground' : 'text-muted-foreground hover:text-foreground')}
          >
            {layout === key && (
              <motion.span layoutId="active-layout" className="absolute inset-0 rounded-md bg-active shadow-[inset_0_0_0_1px_var(--border-strong)]"
                transition={{ type: 'spring', stiffness: 520, damping: 40 }} />
            )}
            <Icon className="relative size-3.5" />
          </button>
        </Tooltip>
      ))}
    </div>
  );
}

/** Filter tabs, layout switch and display options. The canvas puts them right above its first point list. */
export function OverviewControls({ data, t, view, update, className }) {
  if (!data.points.length) return null;
  return (
    <div className={cn('flex items-center justify-between gap-2 px-1', className)}>
      <Tabs data={data} t={t} filter={view.filter} onFilter={filter => update({ filter })} />
      <div className="flex shrink-0 items-center gap-2">
        <LayoutSwitch t={t} layout={view.layout} onChange={layout => update({ layout })} />
        <DisplayOptions t={t} view={view} update={update} />
      </div>
    </div>
  );
}

/** Title and counts, with the controls below unless the layout places them itself. */
export function OverviewHeader({ data, t, view, update, controls = true }) {
  const topics = new Set(data.points.map(point => point.topic)).size;
  const sections = (data.sections ?? []).filter(section => section.level === 2).length;
  // A free document without points is read, not worked through: no filters or layouts.
  const free = !data.points.length;
  return (
    <>
      <div className="mb-6 px-3">
        <h1 className="text-[28px] leading-tight font-semibold tracking-[-0.02em] text-foreground">{data.title}</h1>
        <p className="mt-1.5 text-[13px] text-muted-foreground">
          {data.status && <span className="text-foreground/80">{data.status} · </span>}
          {data.asOf && <span>{t.asOf} <span className="font-mono">{formatDate(data.asOf, data.lang)}</span> · </span>}
          {free
            ? <><span className="font-mono">{sections}</span> {t.sectionsLabel}</>
            : <><span className="font-mono">{data.points.length}</span> {data.points.every(point => point.kind === 'step') ? t.stepsLabel : t.pointsLabel} · <span className="font-mono">{topics}</span> {t.topicsLabel}</>}
        </p>
      </div>
      {controls && <OverviewControls data={data} t={t} view={view} update={update} className="mb-8" />}
    </>
  );
}
