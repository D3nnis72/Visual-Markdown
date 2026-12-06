/**
 * Prefixes every id in an HTML fragment and every reference to it (links, url(#…), CSS in <style>).
 * Inline SVG resolves markers and clip paths by id, so two copies of a diagram on one page need distinct ids.
 */
export function scopeIds(html, prefix) {
  const ids = new Set(Array.from(html.matchAll(/\sid="([^"]+)"/g), match => match[1]));
  if (!ids.size) return html;
  const scoped = id => ids.has(id) ? prefix + id : id;
  return html
    .replace(/(\sid=")([^"]+)"/g, (_, start, id) => `${start}${scoped(id)}"`)
    .replace(/((?:href|data-copy-id)=")(#?)([^"]+)"/g, (match, start, hash, id) =>
      hash || start.startsWith('data-') ? `${start}${hash}${scoped(id)}"` : match)
    .replace(/url\(#([^)]+)\)/g, (_, id) => `url(#${scoped(id)})`)
    .replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (_, open, css, close) =>
      open + css.replace(/#([\w-]+)/g, (match, id) => ids.has(id) ? '#' + prefix + id : match) + close);
}
