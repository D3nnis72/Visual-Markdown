export function externalUrl(href) {
  if (typeof href !== 'string' || !/^https?:\/\/[^\s<>]+$/i.test(href)) return null;
  try {
    const url = new URL(href);
    return url.username || url.password ? null : url;
  } catch {
    return null;
  }
}

export function linkMetadata(value) {
  const match = /^\[([^\[\]]+)\]\((.+)\)$/.exec(value ?? '');
  if (!match || !match[1].trim() || !externalUrl(match[2])) return null;
  return { label: match[1].trim(), href: match[2] };
}

export function markdownLink(label, href) {
  const text = label.replace(/[\\[\]*_~`<>]/g, '\\$&');
  return `[${text}](${/[()]/.test(href) ? '<' + href + '>' : href})`;
}
