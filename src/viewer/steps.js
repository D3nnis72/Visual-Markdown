import { CAPTION_ICONS } from '../icons.js';
import { escapeHtml } from '../html.js';
import { t } from '../labels.js';
import { linkMetadata } from '../links.js';
import { stagesOf, validateSteps } from '../steps/compute.js';
import { parseSteps } from '../steps/parse.js';

const DEFAULT_WORKFLOW = { done: 'done', running: 'in-progress', waiting: 'on-hold', open: 'todo' };
const STATUS_ICON = '<svg class="vm-caption-icon" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="8" cy="8" r="6.25"/><path d="M8 8V4.25A3.75 3.75 0 0 1 11.75 8z" fill="currentColor" stroke="none"/></svg>';

/** The workflow a step shows: its own field, or what its checkbox says. */
export const stepWorkflow = step => step.workflow ??
  (step.state === 'open' && step.waitingFor ? 'on-hold' : DEFAULT_WORKFLOW[step.state]);

const headingText = line => line.replace(/^##\s+/, '').replace(/\s*\{[^}]*\}\s*$/, '').trim();

/**
 * The text of a step's own page: current state first, then what it is about and what comes next.
 * `inline` renders a field's Markdown, `ids` are the steps of the document, so dependencies become links.
 */
function stepHtml(step, { lang, inline, ids }) {
  const field = (kind, label, icon, content) => content
    ? `<div class="vm-field vm-field-${kind}"><div class="vm-caption">${icon ?? ''}${escapeHtml(label)}</div><div class="vm-field-text">${content}</div></div>`
    : '';
  const after = step.after.map(id => ids.has(id)
    ? `<a href="#punkt-${encodeURIComponent(id)}" data-point="${escapeHtml(id)}">${escapeHtml(id)}</a>`
    : escapeHtml(id)).join(', ');
  return `<div class="vm-step-page">${[
    field('description', t(lang, 'description'), CAPTION_ICONS.description, step.description && inline(step.description)),
    field('status', t(lang, 'currentStatus'), STATUS_ICON, step.status && inline(step.status)),
    field('needs', t(lang, 'lineNeeds'), CAPTION_ICONS.needs, step.waitingFor && inline(step.waitingFor + (step.since ? ` (${t(lang, 'since', { when: step.since })})` : ''))),
    field('next', t(lang, 'lineNext'), CAPTION_ICONS.next, step.next && inline(step.next)),
    field('goal', t(lang, 'goal'), CAPTION_ICONS.goal, step.doneWhen && inline(step.doneWhen)),
    field('dependencies', t(lang, 'dependencies'), CAPTION_ICONS.dependencies, after),
    field('ticket', 'Ticket', CAPTION_ICONS.see, step.ticket && inline(step.ticket + (step.ticketStatus ? ` · ${step.ticketStatus}` : ''))),
    field('see', t(lang, 'see'), CAPTION_ICONS.see, step.see && inline(step.see)),
  ].join('')}</div>`;
}

/**
 * Takes the `steps` blocks out of a document. Each valid block becomes a point list placeholder at the
 * same place, each of its steps a point with the heading above the block as topic. Blocks with errors
 * stay in the text, so the renderer shows its error box with the line.
 */
export function extractSteps(source, { lang, inline }) {
  const lines = source.split(/\r?\n/);
  const output = [];
  const found = [];
  let topic = null;
  let fence = null;
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index];
    if (fence) {
      output.push(line);
      if (new RegExp(`^ {0,3}${fence}\\s*$`).test(line)) fence = null;
      continue;
    }
    if (/^##\s/.test(line)) topic = headingText(line);
    const open = /^(`{3,}|~{3,})(.*)$/.exec(line);
    if (!open) {
      output.push(line);
      continue;
    }
    let end = index + 1;
    while (end < lines.length && !new RegExp(`^ {0,3}${open[1][0]}{${open[1].length},}\\s*$`).test(lines[end])) end++;
    if (open[2].trim() !== 'steps') {
      output.push(line);
      fence = `${open[1][0]}{${open[1].length},}`;
      continue;
    }
    const { steps, errors } = parseSteps(lines.slice(index + 1, end).join('\n'), index + 2, lang);
    errors.push(...validateSteps(steps, lang));
    if (errors.length || !steps.length) {
      output.push(...lines.slice(index, end + 1));
    } else {
      const stages = steps.some(step => step.after.length) ? stagesOf(steps) : null;
      found.push({ topic, steps, stages });
      output.push('', `<div class="vm-points" data-vm-points="${steps.map(step => encodeURIComponent(step.id)).join(' ')}" data-vm-kind="steps"></div>`, '');
    }
    index = end;
  }
  const ids = new Set(found.flatMap(block => block.steps.map(step => step.id)));
  const seen = new Set();
  const points = found.flatMap(block => block.steps.map(step => {
    if (seen.has(step.id)) throw new Error(`Doppelte Kennung im Dokument: ${step.id}`);
    seen.add(step.id);
    return {
      id: step.id, title: step.label, workflow: stepWorkflow(step), topic: block.topic ?? '',
      updated: /^\d{4}-\d{2}-\d{2}$/.test(step.updated ?? '') ? step.updated : undefined,
      line: step.line, kind: 'step', priority: step.priority ?? undefined, owner: step.who ?? undefined,
      stage: block.stages?.get(step.id), after: step.after,
      links: [linkMetadata(step.ticket)].filter(Boolean),
      html: stepHtml(step, { lang, inline, ids }),
    };
  }));
  return { source: output.join('\n'), points };
}
