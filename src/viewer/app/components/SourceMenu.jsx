import { ChevronDown, Copy, FileCode2, FolderOpen } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover.jsx';
import { Kbd, Tooltip } from '../ui/tooltip.jsx';

export const copyPathShortcut = '⌥⇧O';

const action = 'flex min-h-8 w-full items-center gap-2 rounded-md px-2 text-left text-[13px] text-foreground outline-none hover:bg-hover focus-visible:bg-hover [&_svg]:size-4 [&_svg]:shrink-0';

export function SourceMenu({ source, t, open, onOpenChange, onOpenSource, onReveal, onCopy }) {
  if (!source) return null;
  const filenameStart = Math.max(source.path.lastIndexOf('/'), source.path.lastIndexOf('\\')) + 1;
  // Embedded previews such as T3's file pane can block app-protocol links.
  const standalone = window.self === window.top;
  return (
    <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-1">
      <Popover open={open} onOpenChange={onOpenChange}>
        <PopoverTrigger asChild>
          <button type="button" className="flex h-6 min-w-0 items-center gap-2 rounded-md px-1.5 text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            id="source" aria-label={t.sourceMenu + ": " + source.path} title={source.path}>
            <FileCode2 className="size-3.5 shrink-0" />
            <span className="flex min-w-0 font-mono text-[11px]">
              <span className="min-w-0 truncate">{source.path.slice(0, filenameStart)}</span>
              <span className="max-w-[65vw] shrink-0 truncate">{source.path.slice(filenameStart)}</span>
            </span>
            <ChevronDown className="size-3 shrink-0" />
          </button>
        </PopoverTrigger>
        <PopoverContent id="source-menu" aria-label={t.sourceMenu} align="start" className="w-[30rem] max-w-[calc(100vw-2rem)] p-1.5">
          <div className="px-2 pt-1 text-[11px] text-muted-foreground">{t.sourceMenu}</div>
          <code className="my-1 block select-text rounded-md bg-panel px-2 py-1.5 font-mono text-[11px] [overflow-wrap:anywhere]">{source.path}</code>
          {onOpenSource ? (
            <button type="button" className={action} onClick={onOpenSource}><FileCode2 />{t.sourceInCode}</button>
          ) : standalone && (
            <a className={action} href={source.editorHref}><FileCode2 />{t.sourceInCode}</a>
          )}
          {onReveal ? (
            <button type="button" className={action} onClick={onReveal}><FolderOpen />{t.sourceFolder}</button>
          ) : standalone && (
            <a className={action} href={source.folderHref}><FolderOpen />{t.sourceFolder}</a>
          )}
          <button type="button" className={action} onClick={onCopy}><Copy />{t.copySourcePath}<Kbd className="ml-auto">{copyPathShortcut}</Kbd></button>
        </PopoverContent>
      </Popover>
      <Tooltip content={t.copySourcePath} shortcut={copyPathShortcut}>
        <button type="button" id="copy-source-path" aria-label={t.copySourcePath} aria-keyshortcuts="Alt+Shift+O" onClick={onCopy}
          className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
          <Copy className="size-3.5" />
        </button>
      </Tooltip>
    </div>
  );
}
