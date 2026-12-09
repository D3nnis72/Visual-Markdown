import { Copy, ExternalLink, FileCode2 } from 'lucide-react';
import { DropdownMenu } from 'radix-ui';
import { useRef, useState } from 'react';
import { externalUrl, markdownLink } from '../../../links.js';
import { editor } from '../state.js';

const item = 'flex h-8 cursor-default items-center gap-2 rounded-md px-2 text-[13px] outline-none data-[highlighted]:bg-hover [&_svg]:size-4 [&_svg]:shrink-0';

export function LinkActions({ t, onCopyResult, children }) {
  const [link, setLink] = useState(null);
  const target = useRef(null);

  function show(event, keyboard = false) {
    const anchor = event.target.closest?.('a[href]');
    const href = anchor?.getAttribute('href');
    if (!externalUrl(href)) return;
    event.preventDefault();
    target.current = anchor;
    const rect = anchor.getBoundingClientRect();
    setLink({
      href,
      label: anchor.textContent.trim() || href,
      x: keyboard ? rect.left : event.clientX,
      y: keyboard ? rect.bottom : event.clientY,
    });
  }

  function open() {
    if (editor) editor.postMessage({ type: 'openExternalLink', href: link.href });
    else window.open(link.href, '_blank', 'noopener,noreferrer');
  }

  async function copy(format) {
    const text = format === 'markdown' ? markdownLink(link.label, link.href) : link.href;
    if (editor) {
      editor.postMessage({ type: 'copyExternalLink', text });
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      onCopyResult(true);
    } catch {
      onCopyResult(false);
    }
  }

  return (
    <div className="contents"
      onContextMenu={event => show(event, event.clientX === 0 && event.clientY === 0)}
      onKeyDown={event => {
        if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) show(event, true);
      }}>
      {children}
      <DropdownMenu.Root modal={false} open={Boolean(link)} onOpenChange={open => { if (!open) setLink(null); }}>
        <DropdownMenu.Trigger tabIndex={-1} aria-hidden="true" className="pointer-events-none fixed size-px opacity-0"
          style={{ left: link?.x, top: link?.y }} />
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="start" sideOffset={2} collisionPadding={8}
            aria-label={t.linkActions}
            onKeyDownCapture={event => {
              const { key } = event;
              if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) return;
              event.preventDefault();
              event.stopPropagation();
              const items = [...event.currentTarget.querySelectorAll('[role="menuitem"]')];
              const index = items.indexOf(document.activeElement);
              if (key === 'Home') items[0]?.focus();
              else if (key === 'End') items.at(-1)?.focus();
              else items[(index + (key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
            }}
            onCloseAutoFocus={event => { event.preventDefault(); target.current?.focus({ preventScroll: true }); }}
            className="z-50 min-w-48 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-xl shadow-black/20">
            <DropdownMenu.Item className={item} onSelect={open}><ExternalLink />{t.openExternalLink}</DropdownMenu.Item>
            <DropdownMenu.Item className={item} onSelect={() => copy('url')}><Copy />{t.copyExternalUrl}</DropdownMenu.Item>
            <DropdownMenu.Item className={item} onSelect={() => copy('markdown')}><FileCode2 />{t.copyAsMarkdown}</DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  );
}

export function PointLinks({ links }) {
  return links?.map(({ href, label }) => (
    <a key={href + label} className="vm-point-link" href={href} target="_blank" rel="noopener noreferrer">{label}</a>
  ));
}
