import { useEffect, useState } from 'react';
import { cn } from '../lib.js';

/** The sections of the canvas text beside it on wide windows; the current one is highlighted while scrolling. */
export function Outline({ sections, t, scrollRef, onSection, zoom = 1, column = 860 }) {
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
  // The outline needs free space beside the text column; with large text or a wide column it steps aside.
  const [width, setWidth] = useState(() => innerWidth);
  useEffect(() => {
    const onResize = () => setWidth(innerWidth);
    addEventListener('resize', onResize);
    return () => removeEventListener('resize', onResize);
  }, []);
  if (items.length < 3 || width < Math.min(width, column * zoom) + 2 * 260 || width < 1400) return null;
  return (
    // The text around it may be zoomed; the outline keeps its own size.
    <nav aria-label={t.contents} style={{ zoom: 1 / zoom }} className="fixed top-[104px] right-6 max-h-[calc(100dvh-140px)] w-56 overflow-y-auto">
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
