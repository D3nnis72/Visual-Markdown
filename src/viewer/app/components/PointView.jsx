import { CalendarDays } from 'lucide-react';
import { motion } from 'motion/react';
import { formatDate } from '../i18n.js';
import { Prose } from './Prose.jsx';
import { StatusIcon, TopicDot, topicColor } from './StatusIcon.jsx';

const chip = 'inline-flex h-7 items-center gap-1.5 rounded-md border border-border px-2 text-[12.5px] text-foreground';

export function PointView({ point, data, lang, onOpenPoint }) {
  return (
    <article id="point-page" className="mx-auto w-full max-w-[800px] px-6 pt-10 pb-28 sm:px-10">
      <motion.h1
        id="point-title"
        tabIndex={-1}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.2, 0.65, 0.3, 1] }}
        className="text-[26px] leading-tight font-semibold tracking-[-0.02em] text-foreground outline-none [overflow-wrap:anywhere]"
      >
        {point.title}
      </motion.h1>
      <motion.div
        initial={{ opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, delay: 0.04, ease: [0.2, 0.65, 0.3, 1] }}
        className="mt-3 flex flex-wrap items-center gap-1.5"
        id="point-meta"
      >
        <span className={chip} data-workflow={point.workflow}><StatusIcon workflow={point.workflow} />{point.status}</span>
        <span className={chip}><TopicDot color={topicColor(data.topics, point.topic)} />{point.topic}</span>
        {point.updated && (
          <span className={chip}><CalendarDays className="size-3.5 text-muted-foreground" />{formatDate(point.updated, lang)}</span>
        )}
      </motion.div>
      <div className="mt-7 border-t border-border pt-7">
        <Prose html={point.html} onOpenPoint={onOpenPoint} />
      </div>
    </article>
  );
}
