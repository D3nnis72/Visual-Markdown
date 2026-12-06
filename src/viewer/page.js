import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { escapeHtml as esc } from '../html.js';
import { renderWatermark } from '../share.js';
import { WORKFLOWS } from '../steps/schema.js';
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
    list: 'Übersicht', previous: 'Vorheriger Punkt', next: 'Nächster Punkt',
    properties: 'Eigenschaften', topic: 'Thema', topics: 'Themen', groupBy: 'Gruppieren nach',
    empty: 'In dieser Auswahl gibt es keine Punkte.',
    contents: 'Inhalt', state: 'Status', unavailable: 'Der Punkt ist nicht mehr in der Liste.',
    internal: 'Intern',
  },
  en: {
    all: 'All', open: 'Open', progress: 'In progress', review: 'In review', done: 'Done', reading: 'Reading view',
    workspace: 'Work view', source: 'Open source', export: 'Export HTML',
    list: 'Overview', previous: 'Previous item', next: 'Next item',
    properties: 'Properties', topic: 'Topic', topics: 'Topics', groupBy: 'Group by',
    empty: 'No points match this view.',
    contents: 'Contents', state: 'Status', unavailable: 'This point is no longer in the list.',
    internal: 'Internal',
  },
};

const anchor = id => 'punkt-' + encodeURIComponent(id);
const workflows = ['review', 'in-progress', 'todo', 'on-hold', 'backlog', 'done', 'canceled', 'duplicate'];
const statusIcon = workflow => `<svg class="viewer-state-icon" data-workflow="${workflow}" viewBox="0 0 16 16" aria-hidden="true">${WORKFLOWS[workflow].shape}</svg>`;
const status = point => `<span class="viewer-state" data-workflow="${point.workflow}">${statusIcon(point.workflow)}<span>${esc(point.status)}</span></span>`;

function renderGroups(groups, byStatus) {
  return groups.map(({ title, workflow, points }) => `<section class="viewer-group">
    <h2>${byStatus ? statusIcon(workflow) : ''}<span>${esc(title)}</span><span class="viewer-count">${points.length}</span></h2>
    <ul>${points.map(point => `<li data-workflow="${point.workflow}">
      <a class="viewer-row" href="#${anchor(point.id)}" data-open="${esc(point.id)}">
        <span class="viewer-id">${esc(point.id.toUpperCase())}</span>
        ${status(point)}
        <span class="viewer-row-title">${esc(point.title)}</span>
        ${byStatus ? `<span class="viewer-row-topic">${esc(point.topic)}</span>` : ''}
      </a>
    </li>`).join('')}</ul>
  </section>`).join('');
}

export function canvasContent(canvas) {
  const labels = copy[canvas.lang];
  const points = canvas.groups.flatMap(group => group.points.map(point => ({ ...point, topic: group.title })));
  const statusGroups = workflows.flatMap(workflow => {
    const members = points.filter(point => point.workflow === workflow);
    return members.length ? [{ title: members[0].status, workflow, points: members }] : [];
  });
  const rows = { status: renderGroups(statusGroups, true), topic: renderGroups(canvas.groups, false) };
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
  const reading = `<h1 id="reading-title" tabindex="-1">${esc(canvas.title)}</h1>${canvas.internal ? `<p class="viewer-internal">${labels.internal}</p>` : ''}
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
    <header class="viewer-top">
      <div class="viewer-location">
        <span class="viewer-brand" id="brand"><span class="viewer-mark" aria-hidden="true"></span>Visual Markdown</span>
        <nav id="breadcrumb" class="viewer-breadcrumb" aria-label="${labels.list}" hidden>
          <a id="back" class="viewer-back" href="#"><span aria-hidden="true">←</span> <span id="back-label">${esc(canvas.title)}</span></a>
          <span aria-hidden="true">/</span><span class="viewer-id" id="point-id" aria-current="page"></span>
        </nav>
      </div>
      <div class="viewer-actions">
        ${canvas.internal ? `<span class="viewer-internal">${labels.internal}</span>` : ''}
        <button id="mode" type="button" class="viewer-button" data-reading="${labels.reading}" data-workspace="${labels.workspace}">${labels.reading}</button>
        ${editor ? `<button id="export" type="button" class="viewer-button">${labels.export}</button>` : ''}
      </div>
    </header>
    <section id="work" aria-labelledby="canvas-title">
      <h1 id="canvas-title" tabindex="-1">${esc(canvas.title)}</h1>
      <div class="viewer-toolbar">
        <nav id="filters" aria-label="${labels.state}">${content.totals}</nav>
        <label class="viewer-grouping">${labels.groupBy}
          <select id="group-by"><option value="status">${labels.state}</option><option value="topic">${labels.topics}</option></select>
        </label>
      </div>
      <div id="groups" data-group-by="status">${content.rows.status}</div>
      <template id="topic-rows">${content.rows.topic}</template>
      <p class="viewer-empty" id="empty" hidden>${labels.empty}</p>
    </section>
    <section id="point-page" aria-labelledby="point-title" data-unavailable="${labels.unavailable}" hidden>
      <h1 id="point-title" tabindex="-1"></h1>
      <div id="detail" class="markdown-preview" data-for="preview"></div>
      <aside class="viewer-properties" aria-labelledby="properties-title">
        <h2 id="properties-title">${labels.properties}</h2>
        <dl>
          <div><dt>${labels.state}</dt><dd id="point-status"></dd></div>
          <div><dt>${labels.topic}</dt><dd id="point-group"></dd></div>
        </dl>
        <div class="viewer-point-actions">
          ${editor ? `<button id="source" type="button" class="viewer-button">${labels.source}</button>` : ''}
          <nav id="point-nav" class="viewer-page-nav" aria-label="${labels.contents}">
            <button type="button" data-step="-1" aria-label="${labels.previous}" title="${labels.previous}">↑</button>
            <span id="point-position"></span>
            <button type="button" data-step="1" aria-label="${labels.next}" title="${labels.next}">↓</button>
          </nav>
        </div>
      </aside>
    </section>
  </section>
  <p id="viewer-error" class="viewer-render-error" role="status" hidden></p>
  <div id="read" class="markdown-preview" data-for="preview">${content.reading}</div>
</main><script nonce="${nonce}">${script}\n${blocks}</script></body></html>`;
}
