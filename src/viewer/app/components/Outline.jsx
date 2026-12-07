import { ArrowUpRight, ChevronRight, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../lib.js';

/**
 * The outline of the canvas text: second and third level headings, the current one highlighted while scrolling,
 * folded sections marked. It lives in a portal, so neither the text zoom nor page transitions move it.
 */
export function Outline({ sections, t, scrollRef, onSection, placement, folded = [], onClose }) {
  // A subpage shows as one entry that opens it; its own headings belong to that page.
  const items = useMemo(() => sections.filter(section => section.level <= 3 && !(section.page && section.level === 3)), [sections]);
  const [active, setActive] = useState(null);
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller || !items.length || !placement) return undefined;
    let frame = 0;
    const measure = () => {
      frame = 0;
      // A section counts as current once its heading is in the upper third of the window.
      const top = scroller.getBoundingClientRect().top + scroller.clientHeight / 3;
      let current = null;
      for (const section of items) {
        const element = scroller.querySelector(`#canvas [id$="${CSS.escape(section.id)}"]`);
        if (element?.offsetParent && element.getBoundingClientRect().top <= top) current = section.id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    scroller.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      scroller.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [items, scrollRef, placement, folded]);

  // Third level entries under a folded section stay listed, dimmed; a click opens the section again.
  let owner = null;
  const rows = items.map(section => {
    if (section.level === 2) owner = section.id;
    return { ...section, folded: folded.includes(section.level === 2 ? section.id : owner), child: section.level === 3 };
  });
  const side = placement === 'side';

  return createPortal(
    <AnimatePresence>
      {placement && (
        <motion.nav
          key="outline"
          id="outline"
          aria-label={t.outline}
          data-placement={placement}
          initial={{ opacity: 0, x: side ? 0 : 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: side ? 0 : 12 }}
          transition={{ duration: 0.16, ease: [0.2, 0.65, 0.3, 1] }}
          className={cn(
            'vm-app fixed z-20 flex flex-col',
            side
              ? 'top-[104px] right-6 max-h-[calc(100dvh-140px)] w-56'
              : 'top-12 right-0 bottom-0 w-[272px] border-l border-border bg-panel/95 shadow-xl shadow-black/5 backdrop-blur-md',
            placement === 'overlay' && 'shadow-2xl shadow-black/20',
          )}
        >
          <div className={cn('flex shrink-0 items-center justify-between', side ? 'mb-2 px-2' : 'h-11 border-b border-border px-4')}>
            <p className="text-[11px] font-medium tracking-[0.08em] text-subtle-foreground uppercase">{t.outline}</p>
            {!side && (
              <button type="button" aria-label={t.close} onClick={onClose} className="-mr-1.5 flex size-6 items-center justify-center rounded-md text-subtle-foreground hover:bg-hover hover:text-foreground">
                <X className="size-3.5" />
              </button>
            )}
          </div>
          <ul className={cn('min-h-0 overflow-y-auto', side ? 'border-l border-border' : 'px-2 py-3')}>
            {rows.map(section => (
              <li key={section.id}>
                <button
                  type="button"
                  data-section={section.id}
                  title={section.title}
                  onClick={() => onSection(section.id)}
                  className={cn(
                    'flex w-full items-center gap-1 py-1 pr-2 text-left text-[12.5px] transition-colors',
                    side ? '-ml-px border-l pl-3' : 'rounded-md pl-2 hover:bg-hover',
                    section.child && (side ? 'pl-6' : 'pl-5'),
                    section.child && 'text-[12px]',
                    active === section.id
                      ? cn('text-foreground', side ? 'border-primary' : 'bg-active')
                      : cn('text-muted-foreground hover:text-foreground', side && 'border-transparent'),
                    section.folded && 'opacity-55',
                  )}
                >
                  <span className="min-w-0 flex-1 truncate">{section.title}</span>
                  {section.page && <ArrowUpRight aria-label={t.subPage} className="size-3 shrink-0 text-subtle-foreground" />}
                  {section.folded && !section.child && !section.page && <ChevronRight aria-label={t.folded} className="size-3 shrink-0 text-subtle-foreground" />}
                </button>
              </li>
            ))}
          </ul>
        </motion.nav>
      )}
    </AnimatePresence>,
    document.body,
  );
}
