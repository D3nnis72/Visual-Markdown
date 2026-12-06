import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { escapeHtml as esc } from '../html.js';
import { renderWatermark } from '../share.js';
import { themeCss } from './theme.js';

const assets = Promise.all([
  themeCss,
  readFile(new URL('./viewer.css', import.meta.url), 'utf8'),
  readFile(new URL('./client.js', import.meta.url), 'utf8'),
  readFile(new URL('../../visual-markdown.js', import.meta.url), 'utf8'),
]);

const copy = {
  de: {
    all: 'Alle', open: 'Offen', progress: 'In Arbeit', review: 'Im Review', done: 'Erledigt', reading: 'Leseansicht',
    workspace: 'Arbeitsansicht', source: 'Quelle öffnen', export: 'HTML exportieren',
    close: 'Detail schließen', empty: 'In dieser Auswahl gibt es keine Punkte.',
    contents: 'Inhalt', state: 'Status', unavailable: 'Der Punkt ist nicht mehr in der Liste.',
    internal: 'Intern',
  },
  en: {
    all: 'All', open: 'Open', progress: 'In progress', review: 'In review', done: 'Done', reading: 'Reading view',
    workspace: 'Work view', source: 'Open source', export: 'Export HTML',
    close: 'Close details', empty: 'No points match this view.',
    contents: 'Contents', state: 'Status', unavailable: 'This point is no longer in the list.',
    internal: 'Internal',
  },
};

const anchor = id => 'punkt-' + encodeURIComponent(id);
const status = point => `<span class="viewer-state" data-workflow="${point.workflow}">${esc(point.status)}</span>`;

export function canvasContent(canvas) {
  const labels = copy[canvas.lang];
  const points = canvas.groups.flatMap(group => group.points);
  const rows = canvas.groups.map(group => `<section class="viewer-group">
    <h2>${esc(group.title)}</h2>
    <ul>${group.points.map(point => `<li data-workflow="${point.workflow}">
      <button type="button" class="viewer-row" data-open="${esc(point.id)}" aria-haspopup="dialog">
        <span class="viewer-id">${esc(point.id.toUpperCase())}</span>
        <span class="viewer-row-title">${esc(point.title)}</span>${status(point)}
      </button>
    </li>`).join('')}</ul>
  </section>`).join('');
  const filters = [
    ['all', labels.all], ['todo', labels.open], ['in-progress', labels.progress],
    ['review', labels.review], ['done', labels.done],
  ];
  const totals = filters.map(([key, label]) => {
    const count = key === 'all' ? points.length : points.filter(point => point.workflow === key).length;
    return `<button type="button" class="viewer-filter" data-filter="${key}" aria-pressed="${key === 'all'}">${label}<span>${count}</span></button>`;
  }).join('');
  const contents = canvas.groups.map(group => `<li>${esc(group.title)}<ul>${
    group.points.map(point => `<li><a href="#${anchor(point.id)}">${esc(point.title)}</a></li>`).join('')
  }</ul></li>`).join('');
  const reading = `<h1>${esc(canvas.title)}</h1>${canvas.internal ? `<p class="viewer-internal">${labels.internal}</p>` : ''}
    ${contents ? `<nav class="viewer-contents" aria-label="${labels.contents}"><ul>${contents}</ul></nav>` : ''}
    ${canvas.groups.map(group => group.points.map(point => `<article id="${anchor(point.id)}" data-note="${esc(point.id)}"
      data-group="${esc(group.title)}" data-workflow="${point.workflow}">
      <div class="viewer-note-head"><h2>${esc(point.title)}</h2>${status(point)}</div>
      <div class="viewer-prose">${point.html}</div>
    </article>`).join('')).join('')}`;
  return { title: canvas.title, rows, totals, reading };
}

export async function renderPage(canvas, { editor = false } = {}) {
  const [css, theme, script, blocks] = await assets;
  const labels = copy[canvas.lang];
  const content = canvasContent(canvas);
  const nonce = randomBytes(16).toString('base64');
  const csp = `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'`;
  return `<!doctype html>
<html lang="${canvas.lang}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<title>${esc(canvas.title)} | Visual Markdown</title><style>${css}\n${theme}</style>
${canvas.internal ? renderWatermark(canvas.visual, canvas.lang) : ''}</head>
<body class="preview-container"><main id="viewer">
  <section id="workspace" hidden>
    <header class="viewer-top"><span class="viewer-brand">Visual Markdown</span>
      <div class="viewer-actions">
        ${canvas.internal ? `<span class="viewer-internal">${labels.internal}</span>` : ''}
        <button id="mode" type="button" class="viewer-button" data-reading="${labels.reading}" data-workspace="${labels.workspace}">${labels.reading}</button>
        ${editor ? `<button id="export" type="button" class="viewer-button">${labels.export}</button>` : ''}
      </div>
    </header>
    <div id="work">
      <div class="viewer-heading"><h1 id="canvas-title" tabindex="-1">${esc(canvas.title)}</h1>
      <nav id="filters" aria-label="${labels.state}">${content.totals}</nav></div>
      <div id="groups">${content.rows}</div>
      <p class="viewer-empty" id="empty" hidden>${labels.empty}</p>
    </div>
  </section>
  <p id="viewer-error" class="viewer-render-error" role="status" hidden></p>
  <div id="read" class="markdown-preview" data-for="preview">${content.reading}</div>
  <dialog id="point-dialog" aria-labelledby="point-title" data-unavailable="${labels.unavailable}">
    <header class="viewer-dialog-bar">
      <div class="viewer-breadcrumb"><span id="point-group"></span><span aria-hidden="true">/</span><span class="viewer-id" id="point-id"></span></div>
      <div class="viewer-actions"><span id="point-status"></span>
      ${editor ? `<button id="source" type="button" class="viewer-button">${labels.source}</button>` : ''}
      <button id="close" type="button" class="viewer-close" aria-label="${labels.close}">×</button></div>
    </header>
    <div id="detail" class="markdown-preview" data-for="preview"></div>
  </dialog>
</main><script nonce="${nonce}">${script}\n${blocks}</script></body></html>`;
}
