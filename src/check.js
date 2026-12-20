import { readVisual } from './frontmatter.js';
import { t } from './labels.js';
import { STALE_DAYS, parseDate, formatDate, isStale } from './dates.js';
import { parseSteps } from './steps/parse.js';
import { isDismissed } from './steps/schema.js';
import { validateSteps } from './steps/compute.js';
import { BLOCKS } from './blocks/index.js';
import { HEADING } from './sections.js';
import { CARD_START, CARD_COLORS, CARD_ICONS } from './cards.js';
import { BADGE_COLORS } from './badges.js';
import { SHARE_VALUES } from './share.js';
import { collectReferences } from './references.js';
import { linkMetadata } from './links.js';

const FENCE = /^ {0,3}(`{3,}|~{3,})(.*)$/;
// A viewer row shows about 60 characters of a step title; well past that the distinguishing words get cut off.
export const STEP_TITLE_MAX = 80;
export const GLOSSARY_MAX = 10;
// The node classes style.less defines for Mermaid; anything else renders unstyled.
export const MERMAID_CLASSES = ['code', 'llm', 'human', 'gate', 'store', 'accent', 'ok', 'warn', 'bad', 'dot'];
const MERMAID_LABEL_MAX = 40;
const ENGLISH = /\b(the|and|is|are|with|for|this|that|not|of|to|be|will|should|which)\b/gi;
const GERMAN = /\b(der|die|das|und|ist|sind|mit|für|nicht|ein|eine|wird|auf|den|dem|zu|von)\b/gi;

/** Mermaid rules of the theme: nodes take a class from style.less and never define colours themselves. */
function checkMermaid(body, firstLine, add) {
  body.forEach((line, index) => {
    const at = firstLine + index;
    if (/^\s*(classDef|style|linkStyle)\b/.test(line)) add('warning', at, 'checkMermaidColors', { what: line.trim().split(/\s/)[0] });
    else if (/%%\{\s*init/.test(line)) add('warning', at, 'checkMermaidColors', { what: '%%{init}%%' });
    else if (/#[0-9a-f]{3}(?:[0-9a-f]{3})?\b/i.test(line.replace(/"[^"]*"/g, ''))) add('warning', at, 'checkMermaidColors', { what: 'hex' });
  });
  if (!/^\s*(flowchart|graph)\b/.test(body.find(line => line.trim()) ?? '')) return;
  const defined = new Map();
  const classed = new Set();
  body.forEach((line, index) => {
    if (/^\s*(subgraph|end\b|direction\b|%%)/.test(line)) return;
    const assigned = /^\s*class\s+([\w,\s]+?)\s+(\w+)\s*;?\s*$/.exec(line);
    if (assigned) {
      for (const id of assigned[1].split(',')) classed.add(id.trim());
      if (!MERMAID_CLASSES.includes(assigned[2])) add('warning', firstLine + index, 'checkMermaidClass', { name: assigned[2] });
      return;
    }
    // Edge labels are text, not nodes.
    const text = line.replace(/\|[^|]*\|/g, ' ').replace(/--\s[^->]*?\s?-->/g, '-->');
    for (const node of text.matchAll(/(?:^|[\s;&>-])([A-Za-z_][\w]*)\s*(\(\(|\(\[|\[\(|\[\[|\[\/|\{\{|\[|\(|\{|>)(.*?)(\)\)|\]\)|\)\]|\]\]|\/\]|\}\}|\]|\)|\})(?::::(\w+))?/g)) {
      const [, id, open, label, , cls] = node;
      if (!defined.has(id)) defined.set(id, firstLine + index);
      if (cls) {
        classed.add(id);
        if (!MERMAID_CLASSES.includes(cls)) add('warning', firstLine + index, 'checkMermaidClass', { name: cls });
      }
      if (open === '{') add('warning', firstLine + index, 'checkMermaidDiamond', { id });
      const words = label.replace(/^["'(\[]+|["')\]]+$/g, '').split(/<br\s*\/?>/i).map(part => part.replace(/<[^>]+>/g, ''));
      if (words.some(part => part.length > MERMAID_LABEL_MAX)) add('warning', firstLine + index, 'checkMermaidLabel', { id, max: MERMAID_LABEL_MAX });
    }
    for (const node of text.matchAll(/([A-Za-z_][\w]*):::(\w+)/g)) classed.add(node[1]);
  });
  for (const [id, line] of defined) if (!classed.has(id)) add('warning', line, 'checkMermaidNoClass', { id });
}

/**
 * Checks a Visual Markdown file with the same parsers the renderer uses.
 * Errors break the preview (error box instead of a block); warnings are dates and descriptions that are missing or old.
 */
export function checkMarkdown(markdown, { path = '', today = new Date() } = {}) {
  const { visual, endLine } = readVisual(markdown);
  const lang = visual?.lang === 'en' ? 'en' : 'de';
  const lines = markdown.split(/\r?\n/);
  const findings = [];
  const add = (level, line, key, vars) => findings.push({ level, line, message: t(lang, key, vars) });
  const lineOf = pattern => Math.max(1, lines.findIndex((line, i) => i <= endLine && pattern.test(line)) + 1);
  if (visual && 'links' in visual) {
    const line = lineOf(/^ {2}links:/);
    if (!Array.isArray(visual.links) || !visual.links.length || visual.links.some(link => !linkMetadata(link))) {
      add('error', line, 'checkMetadataLinks');
    }
  }
  const dates = [];
  const checkDate = (value, line, what, stale = true) => {
    const date = parseDate(value);
    if (!date) { add('warning', line, 'checkBadDate', { value }); return; }
    dates.push(date);
    if (stale && isStale(date, today)) add('warning', line, 'checkStale', { what, days: STALE_DAYS, date: formatDate(date, lang) });
  };

  let uses = false;
  const sectionIds = new Map();
  let fence = null;
  for (let i = endLine + 1; i < lines.length; i++) {
    const line = lines[i];
    if (fence) {
      const close = FENCE.exec(line);
      if (close && !close[2].trim() && close[1][0] === fence.char && close[1].length >= fence.length) fence = null;
      continue;
    }
    const open = FENCE.exec(line);
    if (open) {
      const kind = line.startsWith(' ') ? null : open[2].trim();
      let end = i + 1;
      while (end < lines.length) {
        const close = FENCE.exec(lines[end]);
        if (close && !close[2].trim() && close[1][0] === open[1][0] && close[1].length >= open[1].length) break;
        end++;
      }
      if (kind === 'mermaid') checkMermaid(lines.slice(i + 1, end), i + 2, add);
      if (kind === 'flow') {
        const body = lines.slice(i + 1, end);
        // Fields such as `says:` stand above the diagram, so its rules start at the `flowchart` line.
        const header = Math.max(0, body.findIndex(text => /^\s*(flowchart|graph)\b/.test(text)));
        const split = body.findIndex((text, index) => index > header && text.trim() === '---');
        checkMermaid(body.slice(header, split < 0 ? body.length : split), i + 2 + header, add);
      }
      if (kind === 'glossary') {
        const terms = lines.slice(i + 1, end).filter(text => /^\S[^:]*:\s*\S/.test(text)).length;
        if (terms > GLOSSARY_MAX) add('warning', i + 1, 'checkGlossarySize', { count: terms, max: GLOSSARY_MAX });
      }
      if (kind === 'steps') {
        uses = true;
        const { steps, errors } = parseSteps(lines.slice(i + 1, end).join('\n'), i + 2, lang);
        // A next action every open entry shares is one step of its own, also when it is written into each status instead.
        const active = steps.filter(step => step.state !== 'done' && !isDismissed(step));
        for (const field of ['next', 'status']) {
          const same = Map.groupBy(active.filter(step => step[field]), step => step[field].trim().toLowerCase());
          for (const group of same.values()) if (group.length >= 3) add('warning', group[0].line, 'checkShared', { count: group.length, field, value: group[0][field] });
        }
        errors.push(...validateSteps(steps, lang));
        for (const error of errors) findings.push({ level: 'error', line: error.line, message: error.message });
        for (const step of steps) {
          if (!step.updated) add('warning', step.line, 'checkStepDate', { id: step.id });
          else checkDate(step.updated, step.line, `\`${step.id}\``, step.state !== 'done' && !isDismissed(step));
          if (step.state === 'running' && !step.status) add('warning', step.line, 'checkStepStatus', { id: step.id });
          if (step.ticket && !step.ticketStatus) add('warning', step.line, 'checkTicketStatus', { id: step.id });
          if (step.responsibility === 'delegated' && !step.who) add('warning', step.line, 'checkDelegatedOwner', { id: step.id });
          if (step.state !== 'done' && !isDismissed(step) && !step.description) add('warning', step.line, 'checkStepDescription', { id: step.id });
          if (step.label.length > STEP_TITLE_MAX) add('warning', step.line, 'checkStepTitle', { id: step.id, length: step.label.length, max: STEP_TITLE_MAX });
        }
      } else if (BLOCKS[kind]) {
        uses = true;
        const block = BLOCKS[kind](lines, i, end, lang);
        for (const error of block.errors ?? []) findings.push({ level: 'error', line: error.line, message: error.message });
        if (kind === 'chart' && !lines.slice(i + 1, end).some(text => /^source:\s*\S/.test(text))) add('warning', i + 1, 'checkChartSource');
      }
      i = end;
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      uses = true;
      const id = heading[3];
      if (sectionIds.has(id)) add('warning', i + 1, 'checkSectionDuplicate', { id });
      sectionIds.set(id, i + 1);
      const updated = /\supdated=([^\s}]+)/.exec(heading[4])?.[1];
      if (!updated) add('warning', i + 1, 'checkSectionDate', { id });
      else checkDate(updated, i + 1, `\`${id}\``, false);
    }
    // The band already shows `visual.status`; a „Status:“ line in the text repeats it.
    if (visual?.status && /^>?\s*\*\*Status:?\*\*/i.test(line)) add('warning', i + 1, 'checkStatusTwice');
    const card = CARD_START.exec(line);
    if (card) {
      uses = true;
      for (const word of card[1].trim().toLowerCase().split(/\s+/).filter(Boolean)) {
        if (!CARD_COLORS.includes(word) && !CARD_ICONS.includes(word)) add('warning', i + 1, 'checkCardWord', { word });
      }
    }
  }

  for (const { key, line } of collectReferences(lines, endLine + 1, lang).duplicates) add('warning', line, 'checkDuplicateRef', { key });

  // The language of labels, dates and the band follows `lang`; a page in the other language reads half translated.
  if (visual || uses) {
    const prose = lines.slice(endLine + 1).join('\n').replace(/^(`{3,}|~{3,})[\s\S]*?^\1/gm, '');
    const english = prose.match(ENGLISH)?.length ?? 0;
    const german = prose.match(GERMAN)?.length ?? 0;
    if (lang === 'de' && english >= 30 && english > german * 2) add('warning', 1, 'checkLangEn');
    if (lang === 'en' && german >= 30 && german > english * 2) add('warning', 1, 'checkLangDe');
  }

  if (!visual) {
    if (uses) add('warning', 1, 'checkNoVisual');
  } else {
    const asOf = visual['as-of'] ?? visual.stand;
    for (const field of ['as-of', 'created']) {
      if (!visual[field] && !(field === 'as-of' && visual.stand)) add('warning', lineOf(/^visual:/), 'checkMissing', { field });
    }
    if (visual.created && !parseDate(visual.created)) add('warning', lineOf(/^ {2}created:/), 'checkBadDate', { value: visual.created });
    // A page cannot be written after its content was last confirmed: created on a converted page is the oldest known date.
    else if (visual.created && parseDate(asOf) && parseDate(visual.created).timestamp > parseDate(asOf).timestamp) {
      add('warning', lineOf(/^ {2}created:/), 'checkCreatedAfter', { created: visual.created, asOf });
    }
    if (asOf) {
      const line = lineOf(/^ {2}(as-of|stand):/);
      const date = parseDate(asOf);
      if (!date) add('warning', line, 'checkBadDate', { value: asOf });
      else {
        if (isStale(date, today)) add('warning', line, 'checkStale', { what: '`as-of`', days: STALE_DAYS, date: formatDate(date, lang) });
        const newest = dates.reduce((max, d) => (d.timestamp > max.timestamp ? d : max), date);
        if (newest.timestamp > date.timestamp) add('warning', line, 'checkAsOfOld', { date: formatDate(newest, lang) });
      }
    }
    if (visual.share && !SHARE_VALUES.includes(visual.share.toLowerCase())) add('warning', lineOf(/^ {2}share:/), 'checkShareValue', { value: visual.share });
    for (const [, color] of String(visual.badges ?? '').matchAll(/:\s*([a-z]+)/gi)) {
      if (!BADGE_COLORS.includes(color)) add('warning', lineOf(/^ {2}badges:/), 'checkBadge', { color, list: BADGE_COLORS.join(', ') });
    }
  }
  if (/(^|\/)Customers\//.test(path) && (visual || uses) && !SHARE_VALUES.includes(String(visual?.share ?? '').toLowerCase())) {
    add('warning', 1, 'checkShare');
  }
  return findings.sort((a, b) => a.line - b.line);
}

// Steps and sections of a page with their text, without their own date, to compare two versions.
function datedParts(markdown) {
  const lines = markdown.split(/\r?\n/);
  const parts = new Map();
  let fence = null;
  lines.forEach((line, index) => {
    const marker = FENCE.exec(line);
    if (marker) fence = fence ? null : marker[2].trim();
    const step = fence === 'steps' && /^- \[[ x~!]\] ([a-z0-9][a-z0-9-]*):/i.exec(line);
    if (step) {
      let text = line;
      for (let next = index + 1; next < lines.length && /^\s+\S/.test(lines[next]); next++) text += '\n' + lines[next];
      parts.set('step:' + step[1], { kind: 'step', id: step[1], line: index + 1, updated: /\|\s*updated:\s*([^|\s]+)/.exec(line)?.[1], text: text.replace(/\s*\|\s*updated:\s*[^|]*/, '') });
    }
    const heading = !fence && HEADING.exec(line);
    if (heading) {
      let end = index + 1;
      while (end < lines.length && !/^#{1,2} /.test(lines[end])) end++;
      const body = [line.replace(/\supdated=[^\s}]+/, ''), ...lines.slice(index + 1, end)].join('\n');
      parts.set('section:' + heading[3], { kind: 'section', id: heading[3], line: index + 1, updated: /\supdated=([^\s}]+)/.exec(heading[4])?.[1], text: body });
    }
  });
  return parts;
}

/**
 * Compares an edited page with its previous version: a step or section whose text did not change keeps its date,
 * because `updated` tells the reader when the content last changed or was confirmed.
 */
export function checkEdit(before, after) {
  const lang = readVisual(after).visual?.lang === 'en' ? 'en' : 'de';
  const old = datedParts(before);
  const findings = [];
  for (const [key, part] of datedParts(after)) {
    const previous = old.get(key);
    if (previous && previous.text === part.text && previous.updated && part.updated && previous.updated !== part.updated) {
      findings.push({ level: 'warning', line: part.line, message: t(lang, part.kind === 'step' ? 'checkStepDateBumped' : 'checkSectionDateBumped', { id: part.id, before: previous.updated }) });
    }
  }
  return findings;
}
