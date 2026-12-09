/** Read only the small, two-space-indented visual mapping. */
export function readVisual(markdown) {
  const lines = markdown.split(/\r?\n/);
  if (lines[0] !== '---') return { visual: null, endLine: -1 };
  const endLine = lines.findIndex((line, i) => i > 0 && line === '---');
  if (endLine < 0) return { visual: null, endLine: -1 };
  let visual = null;
  let inVisual = false;
  let inLinks = false;
  for (const line of lines.slice(1, endLine)) {
    if (line === 'visual:') { visual = {}; inVisual = true; continue; }
    if (line && !line.startsWith(' ')) { inVisual = false; inLinks = false; }
    if (!inVisual) continue;
    if (/^ {2}links:\s*$/.test(line)) {
      visual.links = [];
      inLinks = true;
      continue;
    }
    const item = inLinks && /^ {4}-\s+(.*?)\s*$/.exec(line);
    if (item) { visual.links.push(item[1].replace(/^(['"])(.*)\1$/, '$2')); continue; }
    const match = /^ {2}([^\s:][^:]*):\s*(.*?)\s*$/.exec(line);
    if (match) {
      inLinks = false;
      const value = match[2].replace(/^(["'])(.*)\1$/, '$2');
      visual[match[1]] = value;
    }
  }
  return { visual, endLine };
}
