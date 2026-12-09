import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { escapeHtml as esc } from '../html.js';
import { renderWatermark } from '../share.js';
import { WORKFLOWS } from '../steps/schema.js';
import { statusLabel } from './canvas.js';
import { sourceLocation } from './source.js';
import { themeCss } from './theme.js';

const missingBuild = () => {
  throw new Error('Der Viewer ist nicht gebaut. Bitte „npm run build“ ausführen.');
};
const assets = Promise.all([
  themeCss,
  readFile(new URL('../../viewer/dist/app.css', import.meta.url), 'utf8').catch(missingBuild),
  readFile(new URL('../../viewer/dist/app.js', import.meta.url), 'utf8').catch(missingBuild),
  readFile(new URL('../../visual-markdown.js', import.meta.url), 'utf8'),
]);

const anchor = id => 'punkt-' + encodeURIComponent(id);
const statusIcon = workflow => `<svg class="viewer-state-icon" data-workflow="${workflow}" viewBox="0 0 16 16" aria-hidden="true">${WORKFLOWS[workflow].shape}</svg>`;
// JSON inside a script element must not be able to close the element.
const json = value => JSON.stringify(value).replace(/</g, '\\u003c');

/** The data the React viewer renders; the VS Code extension sends it again after every save. */
export function canvasContent(canvas, { includeSource = false } = {}) {
  return {
    title: canvas.title,
    ...(includeSource ? { source: sourceLocation(canvas.path) } : {}),
    lang: canvas.lang,
    internal: Boolean(canvas.internal),
    topics: canvas.groups.map(group => group.title),
    html: canvas.html ?? '',
    sections: canvas.sections ?? [],
    lines: canvas.lines ?? 0,
    pages: canvas.pages ?? [],
    status: canvas.visual?.status ?? null,
    asOf: /^\d{4}-\d{2}-\d{2}$/.test(canvas.visual?.['as-of'] ?? '') ? canvas.visual['as-of'] : null,
    statuses: Object.fromEntries(Object.keys(WORKFLOWS).map(workflow => [workflow, statusLabel(workflow, canvas.lang)])),
    points: canvas.groups.flatMap(group => group.points.map(point => ({
      id: point.id, title: point.title, workflow: point.workflow, status: point.status,
      topic: group.title, updated: point.updated, html: point.html, component: point.component, links: point.links,
      ...(includeSource ? { source: sourceLocation(point.path, point.line) } : {}),
      ...(point.kind === 'step' ? { kind: 'step', priority: point.priority, owner: point.owner, stage: point.stage, after: point.after } : {}),
    }))),
  };
}

/** Static reading view, shown only without JavaScript: the canvas text with plain point lists, then every point. */
function readingView(canvas) {
  const points = new Map(canvas.groups.flatMap(group => group.points.map(point => [point.id, point])));
  const lists = (canvas.html ?? '').replace(/<div class="vm-points" data-vm-points="([^"]*)"><\/div>/g, (_, ids) => `<ul>${
    ids.split(' ').map(decodeURIComponent).map(id => points.get(id)).filter(Boolean)
      .map(point => `<li><a href="#${anchor(point.id)}">${esc(point.title)}</a> · ${esc(point.status)}</li>`).join('')
  }</ul>`);
  // Without JavaScript the subpages follow the text, each under its own heading again.
  const pages = (canvas.pages ?? []).map(page => `<section id="${page.headingId}"><h2>${esc(page.title)}</h2>${page.html}</section>`).join('');
  return `<h1>${esc(canvas.title)}</h1>
    ${lists}${pages}
    ${canvas.groups.map(group => group.points.map(point => `<article id="${anchor(point.id)}" data-note="${esc(point.id)}" data-workflow="${point.workflow}">
      <div class="viewer-note-head"><h2>${esc(point.title)}</h2><span class="viewer-state">${statusIcon(point.workflow)} ${esc(point.status)}</span></div>
      ${point.component ? `<p>${esc(point.component)}</p>` : ''}
      ${point.links?.length ? `<p>${point.links.map(link => `<a href="${esc(link.href)}">${esc(link.label)}</a>`).join(' · ')}</p>` : ''}
      <div class="viewer-prose">${point.html}</div>
    </article>`).join('')).join('')}`;
}

export async function renderPage(canvas, options) {
  const [theme, css, script, blocks] = await assets;
  const nonce = randomBytes(16).toString('base64');
  const csp = `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'`;
  return `<!doctype html>
<html lang="${canvas.lang}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<title>${esc(canvas.title)} | Visual Markdown</title><style>${theme}\n${css}</style>
${canvas.internal ? renderWatermark(canvas.visual, canvas.lang) : ''}</head>
<body class="preview-container">
<div id="app"></div>
<p id="viewer-fallback-error" role="status" hidden></p>
<div id="read" class="markdown-preview" data-for="preview">${readingView(canvas)}</div>
<script type="application/json" id="canvas-data">${json(canvasContent(canvas, options))}</script>
<script nonce="${nonce}">${script}\n${blocks}</script></body></html>`;
}

/**
 * A static page for printing to PDF: no app, only the theme. A document shows as in the preview,
 * a canvas as its reading view with every point after the text.
 */
export async function renderPrint(canvas) {
  const [theme, css] = await assets;
  const body = canvas.print === 'document'
    ? `<div class="markdown-preview" data-for="preview">${canvas.html}</div>`
    : `<div id="read" class="markdown-preview" data-for="preview">${readingView(canvas)}</div>`;
  return `<!doctype html>
<html lang="${canvas.lang}"><head><meta charset="UTF-8">
<title>${esc(canvas.title)}</title><style>${theme}\n${css}
/* Paper stays white; the preview's page colour would end at the text column. */
html, body, .markdown-preview.markdown-preview[data-for="preview"] { background: #fff !important; }
#read { max-width: none; padding: 0; }
#read .viewer-note-head { break-after: avoid; }
#read .viewer-state { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; font-size: 12px; }
#read article { break-before: auto; margin-top: 2em; }</style>
${canvas.internal ? renderWatermark(canvas.visual, canvas.lang) : ''}</head>
<body class="preview-container">${body}</body></html>`;
}
