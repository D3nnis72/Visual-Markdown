import { CalendarDays, Check, Layers, User } from 'lucide-react';
import { motion } from 'motion/react';
import { CAPTION_ICONS } from '../../../icons.js';
import { useState } from 'react';
import { formatDate } from '../i18n.js';
import { cn } from '../lib.js';
import { Kbd } from '../ui/tooltip.jsx';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover.jsx';
import { PointLinks } from './LinkActions.jsx';
import { PriorityIcon, PriorityMenu } from './PriorityMenu.jsx';
import { Prose } from './Prose.jsx';
import { StatusIcon, TopicDot, topicColor } from './StatusIcon.jsx';

const chip = 'inline-flex h-7 items-center gap-2 rounded-full border border-border bg-panel/60 px-3 text-[12.5px] text-foreground';
const STATUS_ORDER = ['backlog', 'todo', 'in-progress', 'on-hold', 'review', 'done', 'canceled', 'duplicate'];

/** The status chip; in VS Code it opens a menu that writes the new state into the point file. */
function StatusChip({ point, data, t, onWorkflow }) {
  const [open, setOpen] = useState(false);
  const label = <><StatusIcon workflow={point.workflow} />{point.status}</>;
  if (!onWorkflow) return <span className={chip} data-workflow={point.workflow}>{label}</span>;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button type="button" id="status-menu" aria-label={t.changeStatus} data-workflow={point.workflow}
          className={cn(chip, 'transition-colors hover:border-border-strong hover:bg-hover data-[state=open]:border-border-strong data-[state=open]:bg-hover')}>
          {label}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-56 p-1"
        onOpenAutoFocus={event => {
          // Start on the current state, like a select.
          event.preventDefault();
          event.currentTarget.querySelector('[aria-checked="true"]')?.focus();
        }}
      >
        <p className="flex items-center justify-between px-2 pt-1 pb-1.5 text-[11px] text-subtle-foreground">{t.changeStatus}<Kbd>S</Kbd></p>
        <div
          role="menu"
          onKeyDown={event => {
            if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
            event.preventDefault();
            const items = Array.from(event.currentTarget.querySelectorAll('button'));
            const index = items.indexOf(document.activeElement);
            items[(index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
          }}
        >
          {STATUS_ORDER.filter(workflow => data.statuses[workflow]).map(workflow => (
            <button
              key={workflow}
              type="button"
              role="menuitemradio"
              aria-checked={workflow === point.workflow}
              data-set-workflow={workflow}
              onClick={() => {
                setOpen(false);
                if (workflow !== point.workflow) onWorkflow(point.id, workflow);
              }}
              className="flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-[13px] text-foreground outline-none hover:bg-hover focus-visible:bg-hover"
            >
              <StatusIcon workflow={workflow} />
              <span className="flex-1">{data.statuses[workflow]}</span>
              {workflow === point.workflow && <Check className="size-3.5 text-muted-foreground" />}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** One related step as a row: its state, id and title; a click opens it. */
function RelatedStep({ step, onOpen, idWidth }) {
  return (
    <a
      href={'#punkt-' + encodeURIComponent(step.id)}
      data-related={step.id}
      onClick={event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        onOpen(step.id);
      }}
      className="-mx-2 -my-1 flex min-h-9 items-center gap-3 rounded-lg px-2 py-1.5 text-foreground no-underline outline-none transition-colors hover:bg-hover focus-visible:bg-hover"
    >
      <StatusIcon workflow={step.workflow} />
      <span style={{ width: idWidth }} className="shrink-0 truncate font-mono text-[12px] text-subtle-foreground max-sm:hidden">{step.id.toUpperCase()}</span>
      <span className="min-w-0 flex-1 text-[14px] leading-snug">{step.title}</span>
      <span className="shrink-0 text-[12.5px] text-muted-foreground max-sm:hidden">{step.status}</span>
    </a>
  );
}

/** What this step waits for and what waits for it, as in the list but with room to read. */
function Dependencies({ point, data, t, onOpenPoint }) {
  const byId = new Map(data.points.map(candidate => [candidate.id, candidate]));
  const groups = [
    [t.dependsOn, 'depends', (point.after ?? []).map(id => byId.get(id)).filter(Boolean)],
    [t.blocks, 'blocks', data.points.filter(candidate => candidate.after?.includes(point.id))],
  ].filter(([, , steps]) => steps.length);
  // Long step ids get the room they need, up to a limit, so the titles line up.
  const idWidth = `${Math.min(20, Math.max(9, ...groups.flatMap(([, , steps]) => steps.map(step => step.id.length)))) + 1}ch`;
  return groups.map(([label, kind, steps]) => (
    <section key={kind} className="vm-field-row" data-dependencies={kind}>
      <div className="flex items-start gap-1.5 pt-[3px] text-[11px] tracking-[0.06em] text-muted-foreground uppercase">
        <span className="mt-px" dangerouslySetInnerHTML={{ __html: CAPTION_ICONS.dependencies }} />{label}
      </div>
      <div className="min-w-0">
        {steps.map(step => <RelatedStep key={step.id} step={step} onOpen={onOpenPoint} idWidth={idWidth} />)}
      </div>
    </section>
  ));
}

export function PointView({ point, data, t, lang, onOpenPoint, onAnchor, onFile, onWorkflow, onPriority }) {
  return (
    <article id="point-page" className="mx-auto w-full max-w-[calc(780px*var(--vm-wide,1))] px-6 pt-12 pb-28 sm:px-10">
      <p id="point-key" className="mb-2.5 font-mono text-[12px] leading-none text-subtle-foreground">{point.id.toUpperCase()}</p>
      <motion.h1
        id="point-title"
        tabIndex={-1}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.2, 0.65, 0.3, 1] }}
        className="text-[30px] leading-[1.15] font-semibold tracking-[-0.02em] text-foreground outline-none [overflow-wrap:anywhere]"
      >
        {point.title}
      </motion.h1>
      <motion.div
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, delay: 0.04, ease: [0.2, 0.65, 0.3, 1] }}
        className="mt-4 flex flex-wrap items-center gap-2"
        id="point-meta"
      >
        <StatusChip point={point} data={data} t={t} onWorkflow={onWorkflow} />
        {(point.priority || (onPriority && point.kind === 'step')) && (
          <PriorityMenu point={point} t={t} onPriority={point.kind === 'step' ? onPriority : null} id="priority-menu"
            className={cn(chip, onPriority && point.kind === 'step' && 'transition-colors hover:border-border-strong hover:bg-hover data-[state=open]:border-border-strong data-[state=open]:bg-hover')}>
            <PriorityIcon priority={point.priority} />{point.priority ? t['priority_' + point.priority] : t.priority}
          </PriorityMenu>
        )}
        {point.topic && <span className={chip}><TopicDot color={topicColor(data.topics, point.topic)} />{point.topic}</span>}
        {point.owner && <span className={chip}><User className="size-3.5 text-muted-foreground" />{point.owner}</span>}
        {point.component && <span className={cn(chip, "h-auto min-h-7")}><Layers className="size-3.5 shrink-0 text-muted-foreground" />{point.component}</span>}
        {point.updated && (
          <span className={chip}><CalendarDays className="size-3.5 text-muted-foreground" /><span className="font-mono text-[12px]">{formatDate(point.updated, lang)}</span></span>
        )}
        <PointLinks links={point.links} />
      </motion.div>
      <div className={cn('mt-8', point.kind !== 'step' && 'border-t border-border pt-8')}>
        <Prose html={point.html} onOpenPoint={onOpenPoint} onAnchor={onAnchor} onFile={onFile} t={t} />
        {point.kind === 'step' && <Dependencies point={point} data={data} t={t} onOpenPoint={onOpenPoint} />}
      </div>
    </article>
  );
}
