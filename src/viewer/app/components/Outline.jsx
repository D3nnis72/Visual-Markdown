import { useEffect, useState } from 'react';
import { cn } from '../lib.js';

/** The sections of the canvas text beside it on wide windows; the current one is highlighted while scrolling. */
export function Outline({ sections, t, scrollRef, onSection }) {
  const items = sections.filter(section => section.level === 2);
  const [active, setActive] = useState(null);
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller || !items.length) return undefined;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const top = scroller.getBoundingClientRect().top + 220;
      let current = null;
      for (const section of items) {
        const element = scroller.querySelector(`#canvas [id$="${CSS.escape(section.id)}"]`);
        if (element && element.getBoundingClientRect().top <= top) current = section.id;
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
  }, [items, scrollRef]);
  if (items.length < 3) return null;
  return (
    <nav aria-label={t.contents} className="fixed top-[104px] right-6 hidden max-h-[calc(100dvh-140px)] w-56 overflow-y-auto min-[1400px]:block">
      <p className="mb-2 px-2 text-[11px] font-medium tracking-[0.08em] text-subtle-foreground uppercase">{t.contents}</p>
      <ul className="border-l border-border">
        {items.map(section => (
          <li key={section.id}>
            <button
              type="button"
              data-section={section.id}
              onClick={() => onSection(section.id)}
              className={cn(
                '-ml-px block w-full truncate border-l py-1 pr-2 pl-3 text-left text-[12.5px] transition-colors',
                active === section.id ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              {section.title}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
