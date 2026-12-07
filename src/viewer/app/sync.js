import { useEffect } from 'react';
import { editor } from './state.js';

// How long a scroll that the other side caused is not sent back, so the two never chase each other.
const QUIET = 300;

/**
 * Keeps the document in the viewer and the same file in a text editor beside it at the same place.
 * Section headings are the fixed points; between two of them the position is interpolated by height and lines.
 */
export function useScrollSync({ scrollRef, data, active }) {
  useEffect(() => {
    const scroller = scrollRef.current;
    if (!editor || !active || !scroller || !data.lines) return undefined;
    let quietUntil = 0;
    let frame = 0;
    let sent = 0;

    // Pairs of (offset in the scroller, source line), from the top of the text to its end.
    const anchors = () => {
      const top = scroller.getBoundingClientRect().top - scroller.scrollTop;
      const points = [{ y: 0, line: 1 }];
      for (const section of data.sections ?? []) {
        if (!section.line) continue;
        const element = scroller.querySelector(`#canvas [id$="${CSS.escape(section.id)}"]`);
        if (!element || !element.offsetParent) continue;
        const y = element.getBoundingClientRect().top - top;
        if (y > points.at(-1).y && section.line > points.at(-1).line) points.push({ y, line: section.line });
      }
      points.push({ y: Math.max(points.at(-1).y + 1, scroller.scrollHeight - scroller.clientHeight), line: data.lines });
      return points;
    };
    const between = (points, value, from, to) => {
      for (let index = 0; index < points.length - 1; index++) {
        const a = points[index];
        const b = points[index + 1];
        if (value <= b[from] || index === points.length - 2) {
          const ratio = Math.min(1, Math.max(0, (value - a[from]) / ((b[from] - a[from]) || 1)));
          return a[to] + ratio * (b[to] - a[to]);
        }
      }
      return points[0][to];
    };

    const send = () => {
      frame = 0;
      if (Date.now() < quietUntil) return;
      const line = Math.max(1, Math.round(between(anchors(), scroller.scrollTop + 24, 'y', 'line')));
      if (line === sent) return;
      sent = line;
      editor.postMessage({ type: 'scroll', line });
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(send);
    };
    const onMessage = ({ data: message }) => {
      if (message?.type !== 'reveal') return;
      quietUntil = Date.now() + QUIET;
      sent = message.line;
      scroller.scrollTop = Math.max(0, between(anchors(), message.line, 'line', 'y') - 24);
    };
    scroller.addEventListener('scroll', onScroll, { passive: true });
    addEventListener('message', onMessage);
    return () => {
      scroller.removeEventListener('scroll', onScroll);
      removeEventListener('message', onMessage);
      cancelAnimationFrame(frame);
    };
  }, [scrollRef, data, active]);
}
