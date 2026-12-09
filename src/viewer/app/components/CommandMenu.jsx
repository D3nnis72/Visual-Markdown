import { BookOpen, Copy, Download, FileText, Hash, LayoutList, MessageSquarePlus } from 'lucide-react';
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '../ui/command.jsx';
import { Kbd } from '../ui/tooltip.jsx';
import { copyPathShortcut } from './SourceMenu.jsx';
import { StatusIcon } from './StatusIcon.jsx';

export function CommandMenu({ open, onOpenChange, data, t, onOpenPoint, onSection, onList, onReading, onCopySource, onExport, onPdf, onFeedback }) {
  const run = action => () => {
    onOpenChange(false);
    action();
  };
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange} label={t.search}>
      <CommandInput placeholder={t.searchPlaceholder} />
      <CommandList>
        <CommandEmpty>{t.noResults}</CommandEmpty>
        {data.points.length > 0 && <CommandGroup heading={t.points}>
          {data.points.map(point => (
            <CommandItem key={point.id} value={`${point.id} ${point.title} ${point.topic} ${point.status}`} onSelect={run(() => onOpenPoint(point.id))}>
              <StatusIcon workflow={point.workflow} />
              <span className="w-[84px] shrink-0 font-mono text-[12px] text-subtle-foreground">{point.id.toUpperCase()}</span>
              <span className="min-w-0 flex-1 truncate">{point.title}</span>
              <span className="truncate text-xs text-muted-foreground">{point.topic}</span>
            </CommandItem>
          ))}
        </CommandGroup>}
        {(data.sections ?? []).length > 0 && (
          <CommandGroup heading={t.sections}>
            {data.sections.map(section => (
              <CommandItem key={section.id} value={`abschnitt ${section.title} ${section.id}`} onSelect={run(() => onSection(section.id))}>
                <Hash className="size-3.5 text-subtle-foreground" />
                <span className={section.level === 3 ? 'pl-4 text-muted-foreground' : ''}>{section.title}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        <CommandGroup heading={t.actions}>
          <CommandItem value={t.overview} onSelect={run(onList)}><LayoutList className="size-4 text-muted-foreground" />{t.overview}</CommandItem>
          <CommandItem value={t.reading} onSelect={run(onReading)}><BookOpen className="size-4 text-muted-foreground" />{t.reading}</CommandItem>
          {onCopySource && (
            <CommandItem value={t.copySourcePath} keywords={['markdown', 'path', 'pfad']} onSelect={run(onCopySource)}>
              <Copy className="size-4 text-muted-foreground" />{t.copySourcePath}<Kbd className="ml-auto">{copyPathShortcut}</Kbd>
            </CommandItem>
          )}
          {onFeedback && <CommandItem value={t.feedbackDocument} onSelect={run(onFeedback)}><MessageSquarePlus className="size-4 text-muted-foreground" />{t.feedbackDocument}</CommandItem>}
          {onPdf && <CommandItem value={t.exportPdf} onSelect={run(onPdf)}><FileText className="size-4 text-muted-foreground" />{t.exportPdf}</CommandItem>}
          {onExport && <CommandItem value={t.export} onSelect={run(onExport)}><Download className="size-4 text-muted-foreground" />{t.export}</CommandItem>}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
