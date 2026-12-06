import { SlidersHorizontal } from 'lucide-react';
import { Button } from '../ui/button.jsx';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select.jsx';
import { Switch } from '../ui/switch.jsx';
import { Toggle } from '../ui/toggle.jsx';
import { Tooltip } from '../ui/tooltip.jsx';
import { defaults } from '../state.js';

function Row({ label, children, htmlFor }) {
  return (
    <div className="flex h-8 items-center justify-between gap-3">
      <label htmlFor={htmlFor} className="text-[13px] text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}

export function DisplayOptions({ t, view, update }) {
  const changed = ['groupBy', 'orderBy', 'showDone', 'compact'].some(key => view[key] !== defaults[key]) ||
    Object.entries(defaults.props).some(([key, value]) => view.props[key] !== value);
  return (
    <Popover>
      <Tooltip content={t.display} shortcut="⇧ V">
        <PopoverTrigger asChild>
          <Button variant="outline" size="default" id="display-options" className="relative">
            <SlidersHorizontal className="size-3.5" />
            <span className="max-sm:sr-only">{t.display}</span>
            {changed && <span className="absolute -top-0.5 -right-0.5 size-1.5 rounded-full bg-primary" />}
          </Button>
        </PopoverTrigger>
      </Tooltip>
      <PopoverContent className="w-[300px]" onCloseAutoFocus={event => event.preventDefault()}>
        {view.layout === 'list' && <div className="space-y-1 border-b border-border p-3">
          <Row label={t.grouping}>
            <Select value={view.groupBy} onValueChange={groupBy => update({ groupBy })}>
              <SelectTrigger aria-label={t.grouping}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="status">{t.status}</SelectItem>
                <SelectItem value="topic">{t.topic}</SelectItem>
                <SelectItem value="none">{t.none}</SelectItem>
              </SelectContent>
            </Select>
          </Row>
          <Row label={t.ordering}>
            <Select value={view.orderBy} onValueChange={orderBy => update({ orderBy })}>
              <SelectTrigger aria-label={t.ordering}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="manual">{t.manual}</SelectItem>
                <SelectItem value="status">{t.status}</SelectItem>
                <SelectItem value="title">{t.title}</SelectItem>
                <SelectItem value="updated">{t.updated}</SelectItem>
              </SelectContent>
            </Select>
          </Row>
        </div>}
        <div className="space-y-1 p-3">
          <Row label={t.showDone} htmlFor="show-done">
            <Switch id="show-done" checked={view.showDone} onCheckedChange={showDone => update({ showDone })} />
          </Row>
          <Row label={t.compact} htmlFor="compact">
            <Switch id="compact" checked={view.compact} onCheckedChange={compact => update({ compact })} />
          </Row>
        </div>
        <div className="border-t border-border p-3">
          <p className="mb-2 text-xs text-muted-foreground">{t.properties}</p>
          <div className="flex flex-wrap gap-1.5">
            {[['id', t.id], ['status', t.status], ['topic', t.topic], ['updated', t.updated]].map(([key, label]) => (
              <Toggle key={key} pressed={view.props[key]} onPressedChange={value => update({ props: { ...view.props, [key]: value } })}>
                {label}
              </Toggle>
            ))}
          </div>
        </div>
        {changed && (
          <div className="flex justify-end border-t border-border px-3 py-2">
            <Button size="sm" onClick={() => update({ ...defaults, filter: view.filter, collapsed: view.collapsed })}>{t.reset}</Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
