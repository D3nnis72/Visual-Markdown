import { CalendarDays } from 'lucide-react';
import { motion } from 'motion/react';
import { formatDate } from '../i18n.js';
import { Prose } from './Prose.jsx';
import { StatusIcon, TopicDot, topicColor } from './StatusIcon.jsx';

const chip = 'inline-flex h-7 items-center gap-2 rounded-full border border-border bg-panel/60 px-3 text-[12.5px] text-foreground';

export function PointView({ point, data, lang, onOpenPoint }) {
  return (
    <article id="point-page" className="mx-auto w-full max-w-[780px] px-6 pt-12 pb-28 sm:px-10">
      <p className="mb-3 flex items-center gap-2 text-[11px] font-medium tracking-[0.08em] text-subtle-foreground uppercase">
        <span className="font-mono tracking-normal">{point.id.toUpperCase()}</span><span>·</span><span>{point.topic}</span>
      </p>
      <motion.h1
        id="point-title"
        tabIndex={-1}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.2, 0.65, 0.3, 1] }}
        className="text-[30px] leading-[1.15] font-semibold tracking-[-0.02em] text-foreground outline-none [overflow-wrap:anywhere]"
      >
        {point.title}
      </motion.h1>
      <motion.div
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, delay: 0.04, ease: [0.2, 0.65, 0.3, 1] }}
        className="mt-4 flex flex-wrap items-center gap-2"
        id="point-meta"
      >
        <span className={chip} data-workflow={point.workflow}><StatusIcon workflow={point.workflow} />{point.status}</span>
        <span className={chip}><TopicDot color={topicColor(data.topics, point.topic)} />{point.topic}</span>
        {point.updated && (
          <span className={chip}><CalendarDays className="size-3.5 text-muted-foreground" /><span className="font-mono text-[12px]">{formatDate(point.updated, lang)}</span></span>
        )}
      </motion.div>
      <div className="mt-8 border-t border-border pt-8">
        <Prose html={point.html} onOpenPoint={onOpenPoint} />
      </div>
    </article>
  );
}
