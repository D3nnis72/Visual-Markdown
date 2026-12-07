// Text size and column width of the viewer, as plain values so tests can import them.
export const ZOOMS = [0.7, 0.8, 0.9, 1, 1.1, 1.25, 1.4, 1.6];
export const WIDTHS = { narrow: 0.85, normal: 1, wide: 1.4, full: 100 };

/** Steps the text size along fixed stops, so + and - always land on the same values. */
export function nextZoom(current, direction) {
  if (direction === 0) return 1;
  const index = ZOOMS.findIndex(value => value >= current - 0.001);
  const at = index < 0 ? ZOOMS.length - 1 : index;
  return ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, at + direction))];
}

export const OUTLINE_WIDTH = 272;

/**
 * Where the outline goes. On wide windows it sits beside the text by itself ("side"). Opened on a narrower
 * window it takes a column on the right and the text moves left ("dock"); on very narrow ones it floats over the text.
 * mode is "auto" until the reader toggles it, then "open" or "closed".
 */
export function outlineLayout({ mode = 'auto', width, column, zoom = 1, count }) {
  const room = count >= 3 && width >= 1400 && width >= column * zoom + 2 * 260;
  const visible = count > 0 && (mode === 'open' || (mode === 'auto' && room));
  if (!visible) return { visible, placement: null };
  return { visible, placement: room ? 'side' : width >= 760 ? 'dock' : 'overlay' };
}
