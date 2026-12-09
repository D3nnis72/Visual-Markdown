import { readFile, realpath } from 'node:fs/promises';
import { basename, dirname, extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import MarkdownIt from 'markdown-it';
import sanitizeHtml from 'sanitize-html';
import { transform } from '../core.js';
import { readVisual } from '../frontmatter.js';
import { escapeHtml } from '../html.js';
import { linkMetadata } from '../links.js';
import { isInternal } from '../share.js';
import { WORKFLOWS } from '../steps/schema.js';
import { createMermaidRenderer, renderChart } from './diagrams.js';
import { scopeIds } from './scope-ids.js';
import { extractSteps } from './steps.js';

const md = new MarkdownIt({ html: true });
const mediaTypes = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml',
};
const german = {
  todo: 'Offen', 'in-progress': 'In Arbeit', review: 'Im Review', backlog: 'Backlog',
  'on-hold': 'Wartet', done: 'Erledigt', canceled: 'Abgebrochen', duplicate: 'Doppelt',
};

export const statusLabel = (workflow, lang) => lang === 'de' ? german[workflow] : WORKFLOWS[workflow].label;

const clean = (html, namespace, { sourcePath, linkBase } = {}) => sanitizeHtml(html, {
  allowedTags: [...sanitizeHtml.defaults.allowedTags, 'figure', 'figcaption', 'details', 'summary',
    'img', 'button', 'sup', 'section', 'svg', 'g', 'path', 'circle', 'rect', 'line', 'polygon', 'polyline', 'title'],
  allowedAttributes: {
    '*': ['class', 'id', 'title', 'role', 'aria-*', 'data-*', 'style', 'tabindex'],
    a: ['href'], img: ['src', 'alt', 'width', 'height', 'loading'],
    button: ['type', 'disabled'], details: ['open'], ol: ['start'],
    svg: ['viewBox', 'fill', 'stroke', 'width', 'height', 'xmlns'],
    g: ['fill', 'stroke', 'transform'],
    path: ['d', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin'],
    circle: ['cx', 'cy', 'r', 'fill', 'stroke', 'stroke-width'],
    rect: ['x', 'y', 'width', 'height', 'rx', 'fill', 'stroke'],
    line: ['x1', 'x2', 'y1', 'y2', 'stroke', 'stroke-width'],
    polygon: ['points', 'fill', 'stroke'],
    polyline: ['points', 'fill', 'stroke', 'stroke-width'],
  },
  allowedStyles: {
    '*': {
      width: [/^\d+(?:\.\d+)?%$/],
      left: [/^-?\d+(?:\.\d+)?%$/],
      flex: [/^\d+(?:\.\d+)? 1 0$/],
      '--vm-gallery-columns': [/^[1-6]$/],
    },
  },
  allowedSchemes: ['https', 'http', 'mailto'],
  allowedSchemesByTag: { img: ['data'] },
  allowProtocolRelative: false,
  parser: { lowerCaseAttributeNames: false },
  transformTags: {
    '*': (tagName, attributes) => {
      if (attributes.id) attributes.id = namespace + '--' + attributes.id;
      if (attributes.href?.startsWith('#') && !attributes['data-point']) {
        attributes.href = '#' + namespace + '--' + attributes.href.slice(1);
      }
      if (linkBase && tagName === 'a' && attributes.href) {
        const name = relativePath(attributes.href);
        if (name) {
          const target = resolve(dirname(sourcePath), name);
          const fromPreview = relative(linkBase, target);
          const pathname = isAbsolute(fromPreview)
            ? pathToFileURL(target).pathname
            : fromPreview.split(sep).map(encodeURIComponent).join('/');
          attributes.href = (pathname || './') + attributes.href.slice(attributes.href.split(/[?#]/, 1)[0].length);
        }
      }
      if (attributes['data-copy-id']) attributes['data-copy-id'] = namespace + '--' + attributes['data-copy-id'];
      return { tagName, attribs: attributes };
    },
  },
});

// Diagrams are inserted inline after sanitizing, so the theme in style.less styles them like the preview does.
// They come from Mermaid (strict mode, HTML labels) and Vega; this pass still removes anything that could run or load code.
const cleanSvg = svg => sanitizeHtml(svg, {
  allowedTags: false,
  allowedAttributes: false,
  allowVulnerableTags: true,
  parser: { xmlMode: true },
  exclusiveFilter: frame => ['script', 'iframe', 'object', 'embed', 'a', 'image', 'use'].includes(frame.tag),
  transformTags: {
    '*': (tagName, attribs) => {
      for (const name of Object.keys(attribs)) {
        if (/^on/i.test(name) || (/href$/i.test(name) && !attribs[name].startsWith('#'))) delete attribs[name];
      }
      return { tagName, attribs };
    },
  },
});

const withoutFrontmatter = source => source.split(/\r?\n/).slice(readVisual(source).endLine + 1).join('\n');
const dataImage = (type, buffer) => 'data:' + type + ';base64,' + Buffer.from(buffer).toString('base64');

function isWithin(root, path) {
  const difference = relative(root, path);
  return difference !== '..' && !difference.startsWith('..' + sep) && !isAbsolute(difference);
}

function relativePath(href) {
  if (!href || /^(?:[\w+.-]+:|[/\\#])/.test(href)) return null;
  try { return decodeURIComponent(href.split(/[?#]/, 1)[0]); } catch { return null; }
}

async function checkedPath(root, path, dependencies) {
  if (!isWithin(root, path)) throw new Error('Der Verweis liegt außerhalb des Canvas-Projekts.');
  dependencies.add(path);
  const actual = await realpath(path);
  if (!isWithin(root, actual)) throw new Error('Der Verweis führt außerhalb des Canvas-Projekts.');
  dependencies.add(actual);
  return actual;
}

function parseIndex(input) {
  let title = 'Canvas';
  const groups = [];
  let listDepth = 0;
  const tokens = md.parse(input, {});
  for (const [index, token] of tokens.entries()) {
    if (token.type === 'list_item_open') listDepth++;
    if (token.type === 'list_item_close') listDepth--;
    if (token.type === 'heading_open' && token.tag === 'h1') title = tokens[index + 1].content;
    if (token.type === 'heading_open' && token.tag === 'h2') {
      groups.push({ title: tokens[index + 1].content, files: [] });
    }
    if (listDepth && token.type === 'inline' && groups.length) {
      for (const link of token.children.filter(child => child.type === 'link_open')) {
        const file = relativePath(link.attrGet('href'));
        if (file && extname(file) === '.md') groups.at(-1).files.push(file);
      }
    }
  }
  return { title, groups: groups.filter(group => group.files.length) };
}

function parsePoint(source, file) {
  const id = basename(file, '.md');
  const visual = readVisual(source).visual;
  const body = withoutFrontmatter(source).trimStart();
  const heading = /^# ([^\n]+)\n*/.exec(body);
  const remainder = heading ? body.slice(heading[0].length) : body;
  const state = /^workflow:[ \t]*([^\s]*)[ \t]*(?:\n+|$)/.exec(remainder);
  const workflow = state?.[1] ?? 'todo';
  if (!Object.hasOwn(WORKFLOWS, workflow)) throw new Error(`${id}.md: unbekannter workflow „${workflow}“.`);
  return {
    id, title: heading?.[1] ?? id, workflow,
    badges: visual?.badges, internal: isInternal(visual),
    component: visual?.component || undefined,
    links: Array.isArray(visual?.links) ? visual.links.map(linkMetadata).filter(Boolean) : [],
    updated: /^\d{4}-\d{2}-\d{2}$/.test(visual?.['as-of'] ?? '') ? visual['as-of'] : undefined,
    body: state ? remainder.slice(state[0].length) : remainder,
  };
}

/**
 * In the canvas itself, a top-level list whose every item links to a point file becomes a placeholder.
 * The viewer renders the live point list there, so the text around it stays where the author wrote it.
 */
function replacePointLists(tokens, path, routes) {
  const target = href => {
    const name = relativePath(href);
    return name ? routes.get(resolve(dirname(path), name)) : undefined;
  };
  for (let start = 0; start < tokens.length; start++) {
    const open = tokens[start];
    if (!['bullet_list_open', 'ordered_list_open'].includes(open.type) || open.level !== 0) continue;
    const close = tokens.findIndex((token, index) => index > start && token.level === 0 && token.type === open.type.replace('_open', '_close'));
    const ids = [];
    let items = 0;
    let linked = 0;
    for (let index = start + 1; index < close; index++) {
      const token = tokens[index];
      if (token.type === 'list_item_open' && token.level === 1) items++;
      if (token.type === 'inline' && token.level === 3) {
        const id = token.children.map(child => child.type === 'link_open' && target(child.attrGet('href'))).find(Boolean);
        if (id) {
          ids.push(id);
          linked++;
        }
      }
    }
    if (!items || linked !== items) continue;
    const block = Object.assign(new tokens[start].constructor('html_block', '', 0), {
      content: `<div class="vm-points" data-vm-points="${ids.map(encodeURIComponent).join(' ')}"></div>\n`, block: true,
    });
    tokens.splice(start, close - start + 1, block);
  }
}

async function renderBody(point, path, { root, dependencies, mermaid, routes, lang, cached, diagrams, counter, linkBase, pointLists = false }) {
  const inline = [];
  const badges = point.badges ? `  badges: ${point.badges}\n` : '';
  // A whole document brings its own front matter, so the band and badges render as in the preview.
  const source = point.source ?? `---\nvisual:\n  lang: ${lang}\n${badges}---\n${point.body}`;
  const tokens = md.parse(withoutFrontmatter(transform(source)), {});
  if (pointLists) replacePointLists(tokens, path, routes);
  for (const token of tokens) {
    if (token.type === 'fence' && ['mermaid', 'vega-lite'].includes(token.info.trim())) {
      const kind = token.info.trim();
      const label = kind === 'mermaid' ? 'Ablaufdiagramm' : 'Chart';
      try {
        const key = kind + '\n' + token.content;
        const svg = diagrams.get(key) ?? cached.get(key) ??
          cleanSvg(kind === 'mermaid' ? await mermaid.render(token.content) : await renderChart(token.content));
        diagrams.set(key, svg);
        inline.push(scopeIds(kind === 'mermaid' ? `<div class="mermaid">${svg}</div>` : svg, `d${++counter.value}-`));
        token.type = 'html_block';
        token.content = `<div data-vm-diagram="${inline.length - 1}" role="img" aria-label="${label}"></div>`;
      } catch (error) {
        token.type = 'html_block';
        token.content = `<p class="viewer-render-error">${label}: ${escapeHtml(error.message)}</p><pre>${escapeHtml(token.content)}</pre>`;
      }
    }
    for (const child of token.children ?? []) {
      if (child.type === 'image') {
        const name = relativePath(child.attrGet('src'));
        const file = name && resolve(dirname(path), name);
        const type = file && mediaTypes[extname(file).toLowerCase()];
        try {
          if (!type) throw new Error('Lokales Bildformat erforderlich.');
          child.attrSet('src', dataImage(type, await readFile(await checkedPath(root, file, dependencies))));
        } catch {
          child.type = 'text';
          child.content = `[Bild: ${child.content || name || 'Bildverweis'}]`;
        }
      } else if (child.type === 'link_open') {
        const href = child.attrGet('href');
        const name = relativePath(href);
        const destination = name && routes.get(resolve(dirname(path), name));
        if (destination) {
          child.attrSet('href', '#punkt-' + encodeURIComponent(destination));
          child.attrSet('data-point', destination);
        }
      }
    }
  }
  return clean(md.renderer.render(tokens, md.options, {}), 'punkt-' + encodeURIComponent(point.id), { sourcePath: path, linkBase })
    .replace(/<div data-vm-diagram="(\d+)" role="img" aria-label="([^"]*)"><\/div>/g,
      (_, index, label) => `<figure class="viewer-graph" role="img" aria-label="${label}">${inline[index]}</figure>`)
    // Wide tables scroll sideways instead of breaking words and numbers inside narrow cells.
    .replace(/<table(\s[^>]*)?>/g, '<div class="vm-table-wrap"><table$1>').replace(/<\/table>/g, '</table></div>');
}

const entities = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" };
const plain = html => html.replace(/<[^>]+>/g, '').replace(/&(amp|lt|gt|quot|#39);/g, (_, name) => entities[name]).trim();

/** Gives every second and third level heading of the canvas text an id and lists them for the outline and search. */
function outline(html) {
  const sections = [];
  const text = html.replace(/<h([23])((?:\s[^>]*)?)>([\s\S]*?)<\/h\1>/g, (match, level, attributes, content) => {
    // Headings the renderer draws inside a block, such as the stage titles of a steps list, are not sections.
    if (/\sclass="[^"]*\bvm-/.test(attributes)) return match;
    let id = /\sid="([^"]+)"/.exec(attributes)?.[1];
    if (!id) {
      id = `punkt-canvas--abschnitt-${sections.length + 1}`;
      attributes += ` id="${id}"`;
    }
    sections.push({ id, level: Number(level), title: plain(content) });
    return `<h${level}${attributes}>${content}</h${level}>`;
  });
  return { html: text, sections };
}

/**
 * A document of similar units, such as tickets or suppliers, has an overview table that links to one `##` section per
 * unit. The viewer shows each such section as a page of its own, so the document itself stays short: intro, table,
 * next steps. The file does not change. A section only becomes a page when the table links at least two of them,
 * and never when it holds a point list, which only the document view can show.
 */
export function splitPages(html, sections) {
  const linked = new Set();
  for (const [table] of html.matchAll(/<table[\s\S]*?<\/table>/g)) {
    for (const link of table.matchAll(/<a href="#punkt-canvas--([^"]+)"/g)) linked.add(link[1]);
  }
  const heads = Array.from(html.matchAll(/(?:<div id="punkt-canvas--([^"]+)" class="vm-anchor"><\/div>\s*)?<h2 id="(punkt-canvas--[^"]+)">([\s\S]*?)<\/h2>/g));
  const candidates = heads.map((head, index) => {
    const id = head[1] ?? head[2].slice('punkt-canvas--'.length);
    const end = heads[index + 1]?.index ?? html.length;
    // A rule before the next heading separates the document's parts; it stays in the document.
    const segment = html.slice(head.index, end).replace(/\s*<hr\s*\/?>\s*$/, '');
    return { id, headingId: head[2], title: plain(head[3]), start: head.index, end: head.index + segment.length, segment, body: segment.slice(head[0].length) };
  }).filter(candidate => (linked.has(candidate.id) || linked.has(candidate.headingId.slice('punkt-canvas--'.length))) && !candidate.segment.includes('data-vm-points'));
  if (candidates.length < 2) return { html, sections, pages: [] };
  let text = html;
  for (const candidate of [...candidates].reverse()) text = text.slice(0, candidate.start) + text.slice(candidate.end);
  const ids = new Map(candidates.flatMap(candidate => [[candidate.id, candidate.id], [candidate.headingId.slice('punkt-canvas--'.length), candidate.id]]));
  text = text.replace(/<a href="#punkt-canvas--([^"]+)"/g, (match, id) => ids.has(id) ? `<a class="vm-page-link" href="#punkt-canvas--${id}"` : match);
  const pages = candidates.map(({ id, headingId, title, body }) => ({ id, headingId, title, html: body }));
  const pageOf = section => candidates.find(candidate => candidate.headingId === section.id || candidate.segment.includes(`id="${section.id}"`))?.id;
  return { html: text, sections: sections.map(section => {
    const page = pageOf(section);
    return page ? { ...section, page } : section;
  }), pages };
}

const words = text => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/**
 * The source line of every section, so the viewer and the text editor can scroll together.
 * Headings are matched by level and text in order; one that cannot be found keeps no line.
 */
export function sectionLines(source, sections) {
  const headings = [];
  let fence = null;
  source.split(/\r?\n/).forEach((line, index) => {
    const marker = /^\s{0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (marker && (!fence || marker[0] === fence[0] && marker.length >= fence.length)) fence = fence ? null : marker;
    const heading = !fence && /^(#{1,6})\s+(.*?)\s*(?:\{[^}]*\})?\s*#*\s*$/.exec(line);
    if (heading) headings.push({ level: heading[1].length, text: words(heading[2].replace(/[*_`~]|\[([^\]]*)\]\([^)]*\)/g, '$1')), line: index + 1 });
  });
  let from = 0;
  return sections.map(section => {
    const title = words(section.title);
    const at = headings.findIndex((heading, index) => index >= from && heading.level === section.level && heading.text === title);
    if (at < 0) return section;
    from = at + 1;
    return { ...section, line: headings[at].line };
  });
}

/**
 * Reads a canvas for the viewer. A `.canvas.md` lists point files; any other Visual Markdown document
 * becomes a canvas too, with the steps of its `steps` blocks as points.
 */
export async function loadCanvas(file, { workspace = dirname(file), cached = new Map(), linkBase } = {}) {
  const root = await realpath(workspace);
  const dependencies = new Set();
  const canvas = await checkedPath(root, await realpath(file), dependencies);
  const source = await readFile(canvas, 'utf8');
  const visual = readVisual(source).visual;
  const lang = visual?.lang === 'en' ? 'en' : 'de';
  const index = /\.canvas\.md$/i.test(file);
  // Only a Visual Markdown document turns its steps into points. In a README or a skill a steps block is an
  // example of the format and stays as the renderer draws it.
  const steps = index || !visual ? { source, points: [] }
    : extractSteps(source, { lang, inline: text => md.renderInline(text) });
  const input = steps.source;
  const { title, groups } = index ? parseIndex(withoutFrontmatter(input))
    : { title: parseIndex(withoutFrontmatter(input)).title, groups: [] };
  const routes = new Map();
  for (const group of groups) {
    group.points = [];
    for (const name of group.files) {
      const path = resolve(dirname(canvas), name);
      if (routes.has(path)) continue;
      const actual = await checkedPath(root, path, dependencies);
      const point = parsePoint(await readFile(actual, 'utf8'), path);
      if (Array.from(routes.values()).includes(point.id)) throw new Error(`Doppelte Kennung: ${point.id}`);
      routes.set(path, point.id);
      group.points.push({ ...point, path });
    }
  }

  const mermaid = createMermaidRenderer();
  const diagrams = new Map();
  const counter = { value: 0 };
  let internal = isInternal(visual);
  let html = '';
  let sections = [];
  let pages = [];
  try {
    for (const group of groups) {
      for (const point of group.points) {
        point.html = await renderBody(point, point.path, { root, dependencies, mermaid, routes, lang, cached, diagrams, counter, linkBase });
        delete point.body;
        internal ||= point.internal;
        point.status = statusLabel(point.workflow, lang);
      }
      delete group.files;
    }
    // Steps are points of the document itself; their text is already rendered and only needs cleaning.
    for (const point of steps.points) {
      let group = groups.find(candidate => candidate.title === point.topic);
      if (!group) groups.push(group = { title: point.topic, points: [] });
      group.points.push({ ...point, path: canvas, status: statusLabel(point.workflow, lang), html: clean(point.html, 'punkt-canvas', { sourcePath: canvas, linkBase }) });
    }
    // The canvas text itself, without its title: intro, notes, cards and diagrams around the point lists.
    const body = withoutFrontmatter(input).replace(/^\s*# [^\n]*\n?/, '');
    ({ html, sections } = outline(await renderBody({ id: 'canvas', body, badges: visual?.badges }, canvas, {
      root, dependencies, mermaid, routes, lang, cached, diagrams, counter, linkBase, pointLists: true,
    })));
  } finally {
    await mermaid.close();
  }
  sections = sectionLines(source, sections);
  ({ html, sections, pages } = splitPages(html, sections));
  const lines = source.split(/\r?\n/).length;
  return { title, path: canvas, groups, lang, dependencies, internal, visual, diagrams, html, sections, pages, index, lines };
}

/**
 * Renders a whole Markdown file the way the preview shows it, for PDF: title, band, steps blocks and all,
 * with diagrams as SVG and local images embedded. A `.canvas.md` prints as its reading view instead.
 */
export async function loadDocument(file, { workspace = dirname(file) } = {}) {
  if (/\.canvas\.md$/i.test(file)) return { ...await loadCanvas(file, { workspace }), print: 'reading' };
  const root = await realpath(workspace);
  const dependencies = new Set();
  const path = await checkedPath(root, await realpath(file), dependencies);
  const source = await readFile(path, 'utf8');
  const visual = readVisual(source).visual;
  const lang = visual?.lang === 'en' ? 'en' : 'de';
  const title = parseIndex(withoutFrontmatter(source)).title;
  const mermaid = createMermaidRenderer();
  try {
    const html = await renderBody({ id: 'canvas', source }, path, {
      root, dependencies, mermaid, routes: new Map(), lang, cached: new Map(), diagrams: new Map(), counter: { value: 0 },
    });
    return { title, lang, visual, internal: isInternal(visual), html, groups: [], dependencies, print: 'document' };
  } finally {
    await mermaid.close();
  }
}
