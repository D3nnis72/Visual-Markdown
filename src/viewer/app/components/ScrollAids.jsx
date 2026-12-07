import { ArrowUp } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

/** A thin reading progress line under the header and, further down a long page, a way back to the top. */
export function ScrollAids({ scrollRef, t, screen }) {
  const [state, setState] = useState({ progress: 0, far: false, long: false });
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller) return undefined;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const range = scroller.scrollHeight - scroller.clientHeight;
      const next = {
        progress: range > 0 ? scroller.scrollTop / range : 0,
        far: scroller.scrollTop > scroller.clientHeight * 1.2,
        long: range > scroller.clientHeight * 0.8,
      };
      setState(current => (Math.abs(current.progress - next.progress) < 0.002 && current.far === next.far && current.long === next.long ? current : next));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(scroller);
    if (scroller.firstElementChild) observer.observe(scroller.firstElementChild);
    scroller.addEventListener('scroll', schedule, { passive: true });
    measure();
    return () => {
      observer.disconnect();
      scroller.removeEventListener('scroll', schedule);
      cancelAnimationFrame(frame);
    };
  }, [scrollRef, screen]);
  return (
    <>
      {state.long && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-12 z-20 h-px">
          <div className="vm-read-progress h-full origin-left bg-primary/70" style={{ transform: `scaleX(${state.progress})` }} />
        </div>
      )}
      <AnimatePresence>
        {state.far && (
          <motion.button
            type="button"
            id="to-top"
            aria-label={t.toTop}
            title={t.toTop}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.15 }}
            onClick={() => scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
            className="fixed right-5 bottom-12 z-30 flex size-9 items-center justify-center rounded-full border border-border bg-panel/90 text-muted-foreground shadow-lg shadow-black/10 backdrop-blur transition-colors hover:text-foreground"
          >
            <ArrowUp className="size-4" />
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
