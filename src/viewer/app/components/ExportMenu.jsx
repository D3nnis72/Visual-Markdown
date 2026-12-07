import { Download, FileText, Globe } from 'lucide-react';
import { Button } from '../ui/button.jsx';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover.jsx';
import { Tooltip } from '../ui/tooltip.jsx';

export function ExportMenu({ t, onExport }) {
  const item = 'flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-left text-[13px] text-foreground hover:bg-hover';
  return (
    <Popover>
      <Tooltip content={t.exportMenu}>
        <PopoverTrigger asChild>
          <Button size="icon" id="export" aria-label={t.exportMenu}><Download /></Button>
        </PopoverTrigger>
      </Tooltip>
      <PopoverContent className="w-[200px] p-1">
        <button type="button" id="export-pdf" className={item} onClick={() => onExport('pdf')}><FileText className="size-4 text-muted-foreground" />{t.exportPdf}</button>
        <button type="button" id="export-html" className={item} onClick={() => onExport('html')}><Globe className="size-4 text-muted-foreground" />{t.export}</button>
      </PopoverContent>
    </Popover>
  );
}
