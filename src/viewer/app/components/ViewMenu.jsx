import { ALargeSmall, ChevronsDownUp, ChevronsUpDown, Minus, Plus } from 'lucide-react';
import { Button } from '../ui/button.jsx';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover.jsx';
import { Tooltip } from '../ui/tooltip.jsx';
import { cn } from '../lib.js';
import { WIDTHS, ZOOMS, nextZoom } from '../view.js';

/** Text size, column width and folding all sections at once. */
export function ViewMenu({ t, view, update, sections, onFoldAll }) {
  return (
    <Popover>
      <Tooltip content={t.view}>
        <PopoverTrigger asChild>
          <Button size="icon" id="view-menu" aria-label={t.view}><ALargeSmall /></Button>
        </PopoverTrigger>
      </Tooltip>
      <PopoverContent className="w-[260px] p-3" onCloseAutoFocus={event => event.preventDefault()}>
        <div className="flex h-8 items-center justify-between">
          <span className="text-[13px] text-muted-foreground">{t.textSize}</span>
          <div className="flex items-center gap-0.5">
            <Button size="icon" aria-label={t.smaller} disabled={view.zoom <= ZOOMS[0]} onClick={() => update({ zoom: nextZoom(view.zoom, -1) })}><Minus /></Button>
            <button type="button" id="zoom-reset" onClick={() => update({ zoom: 1 })} className="w-11 text-center font-mono text-[12px] text-foreground">{Math.round(view.zoom * 100)}%</button>
            <Button size="icon" aria-label={t.larger} disabled={view.zoom >= ZOOMS.at(-1)} onClick={() => update({ zoom: nextZoom(view.zoom, 1) })}><Plus /></Button>
          </div>
        </div>
        <div className="mt-2">
          <span className="text-[13px] text-muted-foreground">{t.width}</span>
          <div role="radiogroup" aria-label={t.width} className="mt-1.5 grid grid-cols-4 gap-1 rounded-lg border border-border p-0.5">
            {Object.keys(WIDTHS).map(key => (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={view.width === key}
                onClick={() => update({ width: key })}
                className={cn('h-6 rounded-md text-[12px] transition-colors', view.width === key ? 'bg-active text-foreground' : 'text-muted-foreground hover:text-foreground')}
              >
                {t['width_' + key]}
              </button>
            ))}
          </div>
        </div>
        {sections > 0 && onFoldAll && (
          <div className="mt-3 flex gap-1 border-t border-border pt-3">
            <Button size="sm" variant="outline" className="flex-1" onClick={() => onFoldAll(true)}><ChevronsDownUp className="size-3.5" />{t.foldAll}</Button>
            <Button size="sm" variant="outline" className="flex-1" onClick={() => onFoldAll(false)}><ChevronsUpDown className="size-3.5" />{t.unfoldAll}</Button>
          </div>
        )}
        <p className="mt-3 text-[11.5px] leading-snug text-subtle-foreground">{t.viewHint}</p>
      </PopoverContent>
    </Popover>
  );
}
