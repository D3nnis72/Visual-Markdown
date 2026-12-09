import { CalendarDays, Check, Layers, User } from 'lucide-react';
import { PRIORITY_SHAPES } from '../../../icons.js';
import { motion } from 'motion/react';
import { useState } from 'react';
import { formatDate } from '../i18n.js';
import { cn } from '../lib.js';
import { Kbd } from '../ui/tooltip.jsx';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover.jsx';
import { PointLinks } from './LinkActions.jsx';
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

/** Priority as in Linear: urgent is a filled square, the others are signal bars. */
export function PriorityIcon({ priority, className }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={cn('vm-status-icon size-3.5 shrink-0 fill-none stroke-current stroke-[1.5]', className)}
      style={{ color: priority === 'P1' ? 'var(--vm-p1)' : 'var(--muted-foreground)' }}
      dangerouslySetInnerHTML={{ __html: PRIORITY_SHAPES[priority.toLowerCase()] }} />
  );
}

export function PointView({ point, data, t, lang, onOpenPoint, onAnchor, onFile, onWorkflow }) {
  return (
    <article id="point-page" className="mx-auto w-full max-w-[calc(780px*var(--vm-wide,1))] px-6 pt-12 pb-28 sm:px-10">
      <p className="mb-3 flex items-center gap-2 text-[11px] font-medium tracking-[0.08em] text-subtle-foreground uppercase">
        <span className="font-mono tracking-normal">{point.id.toUpperCase()}</span><span>·</span><span>{point.topic}</span>
      </p>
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
        {point.priority && (
          <span className={chip} data-priority={point.priority}><PriorityIcon priority={point.priority} />{t['priority_' + point.priority]}</span>
        )}
        {point.topic && <span className={chip}><TopicDot color={topicColor(data.topics, point.topic)} />{point.topic}</span>}
        {point.owner && <span className={chip}><User className="size-3.5 text-muted-foreground" />{point.owner}</span>}
        {point.component && <span className={cn(chip, "h-auto min-h-7")}><Layers className="size-3.5 shrink-0 text-muted-foreground" />{point.component}</span>}
        {point.updated && (
          <span className={chip}><CalendarDays className="size-3.5 text-muted-foreground" /><span className="font-mono text-[12px]">{formatDate(point.updated, lang)}</span></span>
        )}
        <PointLinks links={point.links} />
      </motion.div>
      <div className="mt-8 border-t border-border pt-8">
        <Prose html={point.html} onOpenPoint={onOpenPoint} onAnchor={onAnchor} onFile={onFile} t={t} />
      </div>
    </article>
  );
}
