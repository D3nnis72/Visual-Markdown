import { Check } from 'lucide-react';
import { useState } from 'react';
import { PRIORITY_SHAPES } from '../../../icons.js';
import { PRIORITIES } from '../../../steps/schema.js';
import { cn } from '../lib.js';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover.jsx';

/** Priority as in Linear: urgent is a filled square, the others are signal bars, none is a dashed circle. */
export function PriorityIcon({ priority, className }) {
  const key = (priority ?? 'none').toLowerCase();
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={cn('vm-status-icon size-3.5 shrink-0 fill-none stroke-current stroke-[1.5]', className)}
      style={{ color: key === 'p1' ? 'var(--vm-p1)' : 'var(--muted-foreground)' }}
      dangerouslySetInnerHTML={{ __html: PRIORITY_SHAPES[key] }} />
  );
}

/**
 * Wraps a priority icon or chip in a menu that sets the step's priority. Without `onPriority` (no editor
 * behind the page) it renders the children as they are.
 */
export function PriorityMenu({ point, t, onPriority, className, id, children }) {
  const [open, setOpen] = useState(false);
  if (!onPriority) return <span className={className}>{children}</span>;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          id={id}
          data-row-action
          aria-label={t.changePriority}
          data-priority={point.priority ?? 'none'}
          // Inside a list row the click must neither follow the row's link nor open the step. A prevented
          // click also skips the trigger's own toggle, so the menu opens here.
          onClick={event => {
            event.preventDefault();
            event.stopPropagation();
            setOpen(current => !current);
          }}
          className={className}
        >
          {children}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-52 p-1"
        onClick={event => event.stopPropagation()}
        onOpenAutoFocus={event => {
          event.preventDefault();
          event.currentTarget.querySelector('[aria-checked="true"]')?.focus();
        }}
      >
        <p className="px-2 pt-1 pb-1.5 text-[11px] text-subtle-foreground">{t.changePriority}</p>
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
          {[...PRIORITIES, null].map(priority => (
            <button
              key={priority ?? 'none'}
              type="button"
              role="menuitemradio"
              aria-checked={priority === (point.priority ?? null)}
              data-set-priority={priority ?? 'none'}
              onClick={() => {
                setOpen(false);
                if (priority !== (point.priority ?? null)) onPriority(point.id, priority);
              }}
              className="flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-[13px] text-foreground outline-none hover:bg-hover focus-visible:bg-hover"
            >
              <PriorityIcon priority={priority} />
              <span className="flex-1">{priority ? t['priority_' + priority] : t.noPriority}</span>
              {priority === (point.priority ?? null) && <Check className="size-3.5 text-muted-foreground" />}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
