import { MessageSquarePlus } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../ui/button.jsx';

/** Feedback on one block of the text: what the reader stumbled over, saved for the next learning pass. */
export const FeedbackContext = createContext(null);
export const useFeedback = () => useContext(FeedbackContext);

const plain = element => element.textContent.replace(/\s+/g, ' ').trim();

/** Names a block the way the README does, so the learning pass can tell which renderer or rule it concerns. */
export function describeBlock(element) {
  const kind =
    element.matches('figure.viewer-graph') ? (element.querySelector('.mermaid') ? 'mermaid' : 'chart') :
    element.matches('.vm-points') ? 'point-list' :
    element.matches('.vm-table-wrap') ? 'table' :
    element.matches('blockquote') ? (element.className.match(/vm-card/) ? 'card' : 'quote') :
    element.className.match(/\bvm-(steps|chart|scale|gallery|compare|glossary|message|flow|band|card)\b/)?.[1] ??
    element.tagName.toLowerCase();
  let heading = element;
  let section = '';
  while ((heading = heading.previousElementSibling)) {
    if (/^H[1-3]$/.test(heading.tagName)) {
      section = plain(heading);
      break;
    }
  }
  return { kind, classes: element.className || '', section, excerpt: plain(element).slice(0, 400), headingId: heading?.id?.replace(/^v\d+-/, '') ?? null };
}

/**
 * A small button in the margin of the block under the mouse. It sits in a portal with fixed position,
 * so the rendered Markdown stays untouched.
 */
export function FeedbackHandle({ root, t }) {
  const open = useFeedback();
  const [block, setBlock] = useState(null);
  const [box, setBox] = useState(null);
  const leave = useRef(0);
  useEffect(() => {
    const container = root.current;
    if (!open || !container) return undefined;
    const place = element => {
      const rect = element.getBoundingClientRect();
      setBox({ top: rect.top, left: rect.left });
    };
    const onMove = event => {
      clearTimeout(leave.current);
      let element = event.target;
      while (element && element.parentElement !== container) element = element.parentElement;
      if (!element || element.hidden || /^H[1-6]$/.test(element.tagName) || element.matches('.vm-anchor, .vm-section-meta, [data-vm-controls]')) return;
      setBlock(current => (current === element ? current : element));
      place(element);
    };
    const onLeave = () => {
      leave.current = setTimeout(() => setBlock(null), 400);
    };
    const onScroll = () => setBlock(null);
    container.addEventListener('mousemove', onMove);
    container.addEventListener('mouseleave', onLeave);
    addEventListener('scroll', onScroll, true);
    return () => {
      container.removeEventListener('mousemove', onMove);
      container.removeEventListener('mouseleave', onLeave);
      removeEventListener('scroll', onScroll, true);
      clearTimeout(leave.current);
    };
  }, [open, root]);
  if (!open || !block || !box) return null;
  return createPortal(
    <button
      type="button"
      className="vm-feedback-handle"
      aria-label={t.feedback}
      title={t.feedback}
      style={{ top: box.top + 2, left: box.left - 30 }}
      onMouseEnter={() => clearTimeout(leave.current)}
      onClick={() => {
        open(describeBlock(block));
        setBlock(null);
      }}
    >
      <MessageSquarePlus className="size-3.5" />
    </button>,
    document.body,
  );
}

/** The note itself: one text field, sent with ⌘↵. */
export function FeedbackDialog({ block, onClose, onSend, t }) {
  const [text, setText] = useState('');
  const field = useRef(null);
  useEffect(() => {
    if (block) {
      setText('');
      requestAnimationFrame(() => field.current?.focus());
    }
  }, [block]);
  const send = () => {
    if (!text.trim()) return;
    onSend({ ...block, comment: text.trim() });
  };
  return (
    <AnimatePresence>
      {block && (
        <motion.div
          key="feedback"
          role="dialog"
          aria-modal="true"
          aria-label={t.feedback}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          className="vm-app fixed inset-0 z-50 flex items-start justify-center bg-black/25 pt-[14vh]"
          onMouseDown={event => event.target === event.currentTarget && onClose()}
          onKeyDown={event => {
            event.stopPropagation();
            if (event.key === 'Escape') onClose();
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) send();
          }}
        >
          <motion.div
            initial={{ y: 8, scale: 0.98 }}
            animate={{ y: 0, scale: 1 }}
            className="w-[min(520px,calc(100vw-32px))] rounded-xl border border-border bg-popover p-4 text-popover-foreground shadow-2xl shadow-black/25"
          >
            <p className="text-[13px] font-medium">{t.feedbackTitle}</p>
            <p className="mt-1 text-[12px] text-muted-foreground">
              <span className="font-mono">{block.kind}</span>{block.section && <> · {block.section}</>}
            </p>
            {block.excerpt && <p className="mt-2 line-clamp-2 border-l-2 border-border pl-2 text-[12.5px] text-subtle-foreground">{block.excerpt}</p>}
            <textarea
              ref={field}
              id="feedback-text"
              value={text}
              onChange={event => setText(event.target.value)}
              placeholder={t.feedbackPlaceholder}
              rows={4}
              className="mt-3 w-full resize-none rounded-lg border border-border bg-panel px-3 py-2 text-[13.5px] text-foreground outline-none placeholder:text-subtle-foreground focus:border-border-strong"
            />
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[11.5px] text-subtle-foreground">{t.feedbackHint}</span>
              <div className="flex gap-1.5">
                <Button size="sm" onClick={onClose}>{t.cancel}</Button>
                <Button size="sm" variant="default" id="feedback-send" disabled={!text.trim()} onClick={send}>{t.send}</Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
