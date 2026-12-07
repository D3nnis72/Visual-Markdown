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

// Muted, warm topic dots in the order of the chart palette: sand first.
const topicColors = ['#c2a27a', '#7f9bb8', '#73a98a', '#d98a5f', '#a58ccb', '#c96f64', '#a3a85a', '#d0819f'];
export const topicColor = (topics, topic) => topicColors[Math.max(0, topics.indexOf(topic)) % topicColors.length];

export function TopicDot({ color }) {
  return <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />;
}
