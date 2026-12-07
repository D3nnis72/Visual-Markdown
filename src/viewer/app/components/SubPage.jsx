import { motion } from 'motion/react';
import { Prose } from './Prose.jsx';

/** A unit section of the document, such as one ticket, on a page of its own. */
export function SubPage({ page, data, t, onOpenPoint, onAnchor, onFile }) {
  return (
    <article id="sub-page" className="mx-auto w-full max-w-[calc(860px*var(--vm-wide,1))] px-6 pt-12 pb-28 sm:px-10">
      <p className="mb-3 truncate text-[11px] font-medium tracking-[0.08em] text-subtle-foreground uppercase">{data.title}</p>
      <motion.h1
        id="page-title"
        tabIndex={-1}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.2, 0.65, 0.3, 1] }}
        className="text-[28px] leading-[1.2] font-semibold tracking-[-0.02em] text-foreground outline-none [overflow-wrap:anywhere]"
      >
        {page.title}
      </motion.h1>
      <div className="mt-4">
        <Prose html={page.html} onOpenPoint={onOpenPoint} onAnchor={onAnchor} onFile={onFile} className="vm-canvas-text vm-sub-page" t={t} />
      </div>
    </article>
  );
}
