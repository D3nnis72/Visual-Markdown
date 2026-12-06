import { WORKFLOWS } from '../../../steps/schema.js';
import { cn } from '../lib.js';

export function StatusIcon({ workflow, className }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      data-workflow={workflow}
      className={cn('vm-status-icon size-3.5 shrink-0 fill-none stroke-current stroke-[1.5]', className)}
      style={{ color: `var(--st-${workflow})` }}
      dangerouslySetInnerHTML={{ __html: WORKFLOWS[workflow].shape }}
    />
  );
}

const topicColors = ['#5e6ad2', '#26b5ce', '#4cb782', '#f2994a', '#eb5757', '#bb87fc', '#e0a43a', '#8f9bb3'];
export const topicColor = (topics, topic) => topicColors[Math.max(0, topics.indexOf(topic)) % topicColors.length];

export function TopicDot({ color }) {
  return <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />;
}
