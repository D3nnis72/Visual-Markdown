import assert from 'node:assert/strict';
import { mkdtemp, mkdir, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { loadCanvas, loadDocument, sectionLines } from '../src/viewer/canvas.js';
import { canvasContent, renderPage, renderPrint } from '../src/viewer/page.js';
import { blockingPredecessors, canvasOrder, passes, setPointWorkflow } from '../src/viewer/app/model.js';
import { nextZoom, outlineLayout } from '../src/viewer/app/view.js';
import { scopeIds } from '../src/viewer/scope-ids.js';
import { sourceLocation, sourceRequest } from '../src/viewer/source.js';

test('a saved point update drives both views and keeps the existing chart available offline', async t => {
  const root = await mkdtemp(join(tmpdir(), 'canvas-viewer-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const canvas = join(root, 'test.canvas.md');
  const source = join(root, 'one.md');
  await writeFile(canvas, '# Prüfung\n\n## Pakete\n\n- [Eintrag](one.md)\n');
  const chart = [
    '| Paket | Anzahl |', '| --- | ---: |', '| Nord | 4 |', '',
    '```chart', 'type: bar', 'x: Paket', 'y: Anzahl',
    'says: Nord hat vier Positionen.', 'basis: Beispieldaten', 'source: Test', '```',
  ].join('\n');
  await writeFile(source, '# Beispiel\n\nworkflow: todo\n\nOffen.\n\n' + chart);
  const before = await loadCanvas(canvas);
  assert.equal(before.groups[0].points[0].status, 'Offen');
  assert.equal(before.diagrams.size, 1);
  await writeFile(source, '# Beispiel\n\nworkflow: review\n\nJetzt prüfen.\n\n' + chart);
  const after = await loadCanvas(canvas, { cached: before.diagrams });
  const html = await renderPage(after);
  const data = JSON.parse(/<script type="application\/json" id="canvas-data">([^<]*)<\/script>/.exec(html)[1]);
  assert.deepEqual(data.topics, ['Pakete']);
  assert.equal(data.points[0].id, 'one');
  assert.equal(data.source, undefined);
  assert.equal(data.points[0].source, undefined);
  const local = canvasContent(after, { includeSource: true });
  assert.equal(local.source.path, await realpath(canvas));
  assert.equal(local.points[0].source.path, await realpath(source));
  assert.equal(data.points[0].workflow, 'review');
  assert.equal(data.points[0].status, 'Im Review');
  assert.equal(data.points[0].topic, 'Pakete');
  assert.equal(data.statuses['in-progress'], 'In Arbeit');
  assert.match(data.points[0].html, /<figure class="viewer-graph" role="img" aria-label="Chart"><svg [^>]*class="marks"/);
  assert.doesNotMatch(data.points[0].html, /<img alt="Chart"/);
  assert.match(html, /<div id="app"><\/div>/);
  assert.match(html, /<div id="read"[\s\S]*Jetzt prüfen\./);
});

test('only project files are read and Markdown cannot add a script to a view', async t => {
  const root = await mkdtemp(join(tmpdir(), 'canvas-viewer-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const workspace = join(root, 'projekt');
  await mkdir(workspace);
  const canvas = join(workspace, 'test.canvas.md');
  const point = join(workspace, 'one.md');
  await writeFile(canvas, '# Prüfung\n\n## Pakete\n\n- [Eintrag](one.md)\n');
  await writeFile(point, '# Beispiel\n\nLesbarer Text.\n\n<script>document.body.dataset.untrusted = 1</script>\n');
  const model = await loadCanvas(canvas);
  assert.match(model.groups[0].points[0].html, /Lesbarer Text/);
  assert.doesNotMatch(model.groups[0].points[0].html, /dataset\.untrusted/);

  const other = join(root, 'other.md');
  await writeFile(other, '# Außerhalb');
  await rm(point);
  await symlink(other, point);
  await assert.rejects(loadCanvas(canvas), /außerhalb des Canvas-Projekts/);
});

test('point text cannot close the data block that carries the canvas', async t => {
  const root = await mkdtemp(join(tmpdir(), 'canvas-viewer-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const canvas = join(root, 'test.canvas.md');
  await writeFile(canvas, '# Prüfung\n\n## Pakete\n\n- [Eintrag](one.md)\n');
  await writeFile(join(root, 'one.md'), '---\nvisual:\n  as-of: 2026-12-05\n---\n# Titel </script><script>alert(1)</script>\n\nworkflow: todo\n\nText.\n');
  const html = await renderPage(await loadCanvas(canvas));
  const block = /<script type="application\/json" id="canvas-data">([^<]*)<\/script>/.exec(html);
  const data = JSON.parse(block[1]);
  assert.equal(data.points[0].title, 'Titel </script><script>alert(1)</script>');
  assert.equal(data.points[0].updated, '2026-12-05');
});

test('case links and component reach the point header and printed reading view', async t => {
  const root = await mkdtemp(join(tmpdir(), 'canvas-viewer-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const canvas = join(root, 'test.canvas.md');
  await writeFile(canvas, '# Prüfung\n\n## Fälle\n\n- [Eintrag](one.md)\n');
  await writeFile(join(root, 'one.md'), [
    '---', 'visual:', '  component: Catalog orders', '  links:',
    '    - "[Core-Chat](https://teams.microsoft.com/l/message/example?a=1&b=2)"',
    '    - "[Unsafe](javascript:alert(1))"', '---', '# Beispiel', '', 'Text.', '',
  ].join('\n'));
  const model = await loadCanvas(canvas);
  const [point] = canvasContent(model).points;
  assert.equal(point.component, 'Catalog orders');
  assert.deepEqual(point.links, [{ label: 'Core-Chat', href: 'https://teams.microsoft.com/l/message/example?a=1&b=2' }]);
  assert.match(await renderPrint(model), /<a href="https:\/\/teams\.microsoft\.com\/l\/message\/example\?a=1&amp;b=2">Core-Chat<\/a>/);
});

test('source links round-trip paths with special characters and reject non-Markdown locations', () => {
  const file = join(tmpdir(), 'Work & Notes #2', 'Case Ä.md');
  const source = sourceLocation(file, 12);
  for (const [href, reveal] of [[source.editorHref, false], [source.folderHref, true]]) {
    const url = new URL(href);
    assert.deepEqual(sourceRequest(url.pathname, url.search), { file, line: 12, reveal });
  }
  for (const invalid of ['relative.md', join(tmpdir(), 'private.txt')]) {
    const url = new URL(sourceLocation(invalid).editorHref);
    assert.equal(sourceRequest(url.pathname, url.search), null);
  }
  assert.equal(sourceRequest('/other', new URL(source.editorHref).search), null);
});

test('two copies of a diagram keep their own markers and styles', () => {
  const svg = '<svg id="m"><style>#m .edge{stroke:#333}</style><marker id="end"></marker>' +
    '<path marker-end="url(#end)"></path><a href="#end">x</a><a href="#elsewhere">y</a></svg>';
  const scoped = scopeIds(svg, 'v1-');
  assert.match(scoped, /<svg id="v1-m"><style>#v1-m \.edge\{stroke:#333\}<\/style>/);
  assert.match(scoped, /<marker id="v1-end">/);
  assert.match(scoped, /marker-end="url\(#v1-end\)"/);
  assert.match(scoped, /href="#v1-end"/);
  assert.match(scoped, /href="#elsewhere"/);
});

test('canvas text stays around the point lists, which become live list slots', async t => {
  const root = await mkdtemp(join(tmpdir(), 'canvas-viewer-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const canvas = join(root, 'test.canvas.md');
  await writeFile(canvas, [
    '# Prüfung', '', 'Einleitung vor allem.', '', '## Pakete', '', 'Frage zum Thema.', '',
    '- [Eins](one.md)', '- [Zwei](two.md)', '', 'Text danach mit [Verweis](one.md).', '',
    '- Normale Liste', '- ohne Punkte', '',
  ].join('\n'));
  await writeFile(join(root, 'one.md'), '# Erster\n\nworkflow: review\n\nA.\n');
  await writeFile(join(root, 'two.md'), '# Zweiter\n\nB.\n');
  const model = await loadCanvas(canvas);
  assert.doesNotMatch(model.html, /<h1>/);
  assert.match(model.html, /<p>Einleitung vor allem\.<\/p>[\s\S]*<h2 id="punkt-canvas--abschnitt-1">Pakete<\/h2>\s*<p>Frage zum Thema\.<\/p>\s*<div class="vm-points" data-vm-points="one two"><\/div>/);
  assert.match(model.html, /<a href="#punkt-one" data-point="one">Verweis<\/a>/);
  assert.match(model.html, /<li>Normale Liste<\/li>/);
  const html = await renderPage(model);
  const data = JSON.parse(/<script type="application\/json" id="canvas-data">([^<]*)<\/script>/.exec(html)[1]);
  assert.equal(data.html, model.html);
  // Without JavaScript the slot is a plain list of links.
  assert.match(html, /<div id="read"[\s\S]*Einleitung vor allem[\s\S]*<a href="#punkt-one">Erster<\/a> · Im Review/);
});

test('a normal Visual Markdown document opens with its steps as points', async t => {
  const root = await mkdtemp(join(tmpdir(), 'canvas-viewer-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const file = join(root, 'doc.md');
  await writeFile(file, [
    '---', 'visual:', '  as-of: 2026-12-05', '  status: In Progress', '---', '# Vergabe', '', 'Einleitung.', '',
    '## Nächste Schritte {#schritte updated=2026-12-05}', '', '```steps',
    '- [x] lesen: Angebot neu lesen | updated: 2026-12-05',
    '- [ ] senden: Datei schicken | priority: P1 | owner: Dennis | after: lesen | see: [Savings](#savings) | ticket: [EX-4](https://linear.app/example/issue/EX-4)',
    '  Johannes will die Datei vorher an Accenture geben.',
    '```', '', '## Savings {#savings}', '', 'Text.', '',
  ].join('\n'));
  const model = await loadCanvas(file);
  assert.equal(model.title, 'Vergabe');
  const points = model.groups.flatMap(group => group.points);
  assert.deepEqual(points.map(point => [point.id, point.workflow, point.topic, point.line]),
    [['lesen', 'done', 'Nächste Schritte', 13], ['senden', 'todo', 'Nächste Schritte', 14]]);
  const senden = points[1];
  assert.deepEqual(canvasContent(model).points[1].links, [{ label: 'EX-4', href: 'https://linear.app/example/issue/EX-4' }]);
  assert.equal(senden.priority, 'P1');
  assert.match(senden.html, /Johannes will die Datei/);
  assert.match(senden.html, /data-point="lesen"/);
  assert.match(senden.html, /href="#punkt-canvas--savings"/);
  assert.match(model.html, /data-vm-points="lesen senden" data-vm-kind="steps"/);
  assert.doesNotMatch(model.html, /vm-steps-head/);
  assert.match(model.html, /id="punkt-canvas--savings"/);
  assert.deepEqual(model.sections.map(section => [section.level, section.title]), [[2, 'Nächste Schritte'], [2, 'Savings']]);
});

test('document stages keep their order and blockers across workflow changes and filters', async t => {
  const root = await mkdtemp(join(tmpdir(), 'canvas-viewer-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const file = join(root, 'stages.md');
  await writeFile(file, [
    '---', 'visual:', '  lang: de', '---', '# Plan', '', '## Umsetzung', '', '```steps',
    '- [ ] einstellen: Standardansicht einstellen | after: phase, supplier',
    '- [x] phase: Phase anzeigen',
    '- [ ] supplier: Supplier-Spalte ergänzen | priority: P1',
    '```', '', '## Weiteres', '', '```steps', '- [ ] notiz: Notiz ergänzen', '```', '',
  ].join('\n'));
  const data = canvasContent(await loadCanvas(file));
  const mapOf = content => new Map(content.points.map(point => [point.id, point]));
  const points = mapOf(data);
  assert.deepEqual(canvasOrder(data), ['phase', 'supplier', 'einstellen', 'notiz']);
  assert.deepEqual(data.points.map(point => [point.id, point.stage]), [
    ['einstellen', 2], ['phase', 1], ['supplier', 1], ['notiz', undefined],
  ]);
  const configure = points.get('einstellen');
  assert.deepEqual(blockingPredecessors(configure, points).map(point => point.id), ['supplier']);
  assert.deepEqual(canvasOrder(data).filter(id => passes(points.get(id), { filter: 'todo' })), ['supplier', 'einstellen', 'notiz']);
  const canceled = setPointWorkflow(data, 'supplier', 'canceled');
  assert.deepEqual(blockingPredecessors(configure, mapOf(canceled)).map(point => point.id), ['supplier']);
  const finished = setPointWorkflow(data, 'supplier', 'done');
  assert.equal(mapOf(finished).get('einstellen').stage, 2);
  assert.deepEqual(blockingPredecessors(configure, mapOf(finished)), []);
});

test('a plain Markdown file keeps its steps blocks as examples', async t => {
  const root = await mkdtemp(join(tmpdir(), 'canvas-viewer-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const file = join(root, 'README.md');
  await writeFile(file, '# Format\n\n```steps\n- [ ] lesen: Beispiel | updated: 2026-12-05\n```\n');
  const model = await loadCanvas(file);
  assert.equal(model.groups.flatMap(group => group.points).length, 0);
  assert.doesNotMatch(model.html, /data-vm-points/);
  assert.match(model.html, /Beispiel/);
});

test('a free document lists its sections and keeps wide tables scrollable', async t => {
  const root = await mkdtemp(join(tmpdir(), 'canvas-viewer-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const file = join(root, 'tickets.md');
  await writeFile(file, '# Tickets\n\n## Overview {#overview}\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\n## Ticket A\n\n### Problem\n\nText & more.\n');
  const model = await loadCanvas(file);
  assert.equal(model.groups.length, 0);
  assert.deepEqual(model.sections.map(section => [section.level, section.title]), [[2, 'Overview'], [2, 'Ticket A'], [3, 'Problem']]);
  assert.match(model.html, /<h2 id="punkt-canvas--abschnitt-2">Ticket A<\/h2>/);
  assert.match(model.html, /<div class="vm-table-wrap"><table>[\s\S]*<\/table><\/div>/);
});

test('sections know their source line, also past code fences and {#id} suffixes', () => {
  const source = ['---', 'visual: {}', '---', '# Titel', '', '## Eins {#eins updated=2026-12-07}', '', '```md', '## Kein Abschnitt', '```', '',
    '## **Zwei** mit `Code`', '### Unter', '## Fehlt im Text'].join('\n');
  const sections = sectionLines(source, [
    { id: 'a', level: 2, title: 'Eins' }, { id: 'b', level: 2, title: 'Zwei mit Code' }, { id: 'c', level: 3, title: 'Unter' }, { id: 'd', level: 2, title: 'Anders' },
  ]);
  assert.deepEqual(sections.map(section => section.line), [6, 12, 13, undefined]);
});

test('a document prints as the preview shows it: title, band and its steps block', async t => {
  const root = await mkdtemp(join(tmpdir(), 'canvas-viewer-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const file = join(root, 'doc.md');
  await writeFile(file, ['---', 'visual:', '  status: In Arbeit', '  as-of: 2026-12-05', '  share: intern', '---', '# Vergabe', '', '```steps',
    '- [ ] senden: Datei schicken | updated: 2026-12-05', '```', ''].join('\n'));
  const model = await loadDocument(file);
  assert.equal(model.print, 'document');
  assert.equal(model.internal, true);
  const html = await renderPrint(model);
  assert.match(html, /<h1[^>]*>Vergabe<\/h1>/);
  assert.match(html, /vm-band/);
  assert.match(html, /vm-steps/);
  assert.match(html, /Datei schicken/);
  assert.match(html, /vm-watermark/);
  assert.doesNotMatch(html, /<script/);
});

test('text size steps through fixed sizes and 0 resets it', () => {
  assert.equal(nextZoom(1, 1), 1.1);
  assert.equal(nextZoom(1, -1), 0.9);
  assert.equal(nextZoom(1.6, 1), 1.6);
  assert.equal(nextZoom(0.7, -1), 0.7);
  assert.equal(nextZoom(1.4, 0), 1);
});

test('the outline sits beside wide text by itself and opens on demand everywhere else', () => {
  const base = { column: 860, zoom: 1, count: 8 };
  assert.deepEqual(outlineLayout({ ...base, width: 1500 }), { visible: true, placement: 'side' });
  assert.deepEqual(outlineLayout({ ...base, width: 1100 }), { visible: false, placement: null });
  assert.deepEqual(outlineLayout({ ...base, width: 1100, mode: 'open' }), { visible: true, placement: 'dock' });
  assert.deepEqual(outlineLayout({ ...base, width: 640, mode: 'open' }), { visible: true, placement: 'overlay' });
  assert.deepEqual(outlineLayout({ ...base, width: 1500, mode: 'closed' }), { visible: false, placement: null });
  assert.deepEqual(outlineLayout({ ...base, width: 1500, zoom: 1.4 }), { visible: false, placement: null });
  assert.equal(outlineLayout({ ...base, width: 1500, count: 0, mode: 'open' }).visible, false);
});

test('headings inside a rendered block do not become sections', async t => {
  const root = await mkdtemp(join(tmpdir(), 'canvas-viewer-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const file = join(root, 'README.md');
  await writeFile(file, '# Format\n\n## Beispiel\n\n```steps\n- [ ] a: Eins\n- [ ] b: Zwei | after: a\n```\n');
  const model = await loadCanvas(file);
  assert.deepEqual(model.sections.map(section => section.title), ['Beispiel']);
});

test('sections an overview table links to open as pages of their own', async t => {
  const root = await mkdtemp(join(tmpdir(), 'canvas-viewer-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const file = join(root, 'tickets.md');
  await writeFile(file, ['---', 'visual:', '  lang: en', '---', '# Tickets', '', 'Intro.', '', '## Overview {#overview}', '',
    '| Ticket | What |', '| --- | --- |', '| [A](#ticket-a) | one |', '| [B](#ticket-b) | two |', '', '## Next steps', '', 'Later.', '', '---', '',
    '## Ticket A: first {#ticket-a updated=2026-12-06}', '', '### Problem', '', 'A breaks. See [B](#ticket-b).', '',
    '## Ticket B: second {#ticket-b}', '', '### Problem', '', 'B breaks.', ''].join('\n'));
  const model = await loadCanvas(file);
  assert.deepEqual(model.pages.map(page => [page.id, page.title]), [['ticket-a', 'Ticket A: first'], ['ticket-b', 'Ticket B: second']]);
  assert.doesNotMatch(model.html, /A breaks/);
  assert.match(model.html, /Later\./);
  assert.match(model.html, /<hr/);
  assert.match(model.html, /class="vm-page-link" href="#punkt-canvas--ticket-a"/);
  assert.match(model.pages[0].html, /A breaks/);
  assert.doesNotMatch(model.pages[0].html, /<h2/);
  const problems = model.sections.filter(section => section.title === 'Problem');
  assert.deepEqual(problems.map(section => section.page), ['ticket-a', 'ticket-b']);
  assert.equal(model.sections.find(section => section.title === 'Next steps').page, undefined);
  // Without JavaScript the pages follow the text.
  assert.match(await renderPage(model), /<div id="read"[\s\S]*Ticket A: first[\s\S]*A breaks/);
});

test('a single linked section stays in the document', async t => {
  const root = await mkdtemp(join(tmpdir(), 'canvas-viewer-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const file = join(root, 'one.md');
  await writeFile(file, '# Doc\n\n| Part |\n| --- |\n| [A](#a) |\n\n## A {#a}\n\nText.\n');
  const model = await loadCanvas(file);
  assert.equal(model.pages.length, 0);
  assert.match(model.html, /Text\./);
});
