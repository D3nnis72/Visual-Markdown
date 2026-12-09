import { extname, isAbsolute } from 'node:path';

const extensionId = 'd3nnis72.visual-markdown';

export function sourceLocation(file, line) {
  if (!file) return undefined;
  const query = new URLSearchParams({ file: Buffer.from(file).toString('base64url') });
  if (line) query.set('line', String(line));
  return {
    path: file,
    editorHref: `vscode://${extensionId}/source?${query}`,
    folderHref: `vscode://${extensionId}/folder?${query}`,
  };
}

export function sourceRequest(route, query) {
  if (route !== '/source' && route !== '/folder') return null;
  const params = new URLSearchParams(query);
  const encoded = params.get('file');
  if (!encoded || !/^[a-z0-9_-]+$/i.test(encoded)) return null;
  const file = Buffer.from(encoded, 'base64url').toString('utf8');
  if (!isAbsolute(file) || extname(file).toLowerCase() !== '.md' || file.includes('\0')) return null;
  const line = Number(params.get('line'));
  return { file, line: Number.isSafeInteger(line) && line > 0 ? line : undefined, reveal: route === '/folder' };
}
