import { PRIORITIES, STATES, WORKFLOWS } from '../steps/schema.js';

// Edits the viewer writes back into the Markdown files. Both work on the file text, so everything else stays as written.

const listItem = /^([ \t]*)([-*+]|\d+[.)])([ \t]+)/;
const links = /\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g;

/** The lines of a list item: its own line plus indented continuation lines, without trailing blank lines. */
function itemEnd(lines, start) {
  const indent = listItem.exec(lines[start])[1].length;
  let end = start + 1;
  while (end < lines.length) {
    const line = lines[end];
    if (!line.trim()) {
      // A blank line belongs to the item only when indented text follows it.
      const next = lines.slice(end + 1).find(candidate => candidate.trim());
      if (next === undefined || next.length - next.trimStart().length <= indent) break;
    } else if (line.length - line.trimStart().length <= indent) break;
    end++;
  }
  return end;
}

/**
 * Numbers the ordered list around line `at` again, from `start` or else from its first number.
 * Returns the number the list started with; bullet lists stay as they are.
 */
function renumber(lines, at, start) {
  const own = listItem.exec(lines[at] ?? '');
  if (!own || !/\d/.test(own[2])) return undefined;
  const indent = own[1];
  const sameList = index => {
    const match = listItem.exec(lines[index] ?? '');
    return match && match[1] === indent && /\d/.test(match[2]);
  };
  let first = at;
  for (let index = at - 1; index >= 0; index--) {
    const line = lines[index];
    if (sameList(index)) first = index;
    else if (line.trim() && line.length - line.trimStart().length <= indent.length) break;
  }
  const initial = Number(/\d+/.exec(listItem.exec(lines[first])[2])[0]);
  let number = start ?? initial;
  for (let index = first; index < lines.length; index++) {
    const line = lines[index];
    if (sameList(index)) lines[index] = line.replace(/\d+/, String(number++));
    else if (line.trim() && line.length - line.trimStart().length <= indent.length) break;
  }
  return initial;
}

/** Finds a point list item by the point file it links to; `pointOf(href)` returns that point's id. */
export const linkedPoint = pointOf => (line, wanted) => Array.from(line.matchAll(links), match => pointOf(match[1])).includes(wanted);

const stepLine = /^- \[([x~! ])\] ([a-z0-9][a-z0-9-]*):\s/i;
/** Finds a step of a `steps` block by its id. */
export const stepItem = (line, wanted) => stepLine.exec(line)?.[2] === wanted;

/**
 * Moves the list item for point `id` before or after the item for `target`. `matches(line, id)` says
 * whether a line is the item of that point: a link to its file, or the step with that id.
 * The moved line takes over the marker of the target list, so a bullet item dropped into a numbered
 * list stays part of that list. Returns the new text, or null when one of the items cannot be found.
 */
export function moveListItem(source, { id, target, position }, matches) {
  if (id === target || !['before', 'after'].includes(position)) return null;
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  const lines = source.split(/\r?\n/);
  const find = wanted => lines.findIndex(line => listItem.test(line) && matches(line, wanted));
  const from = find(id);
  if (from < 0 || find(target) < 0) return null;
  // The list the point leaves keeps its first number, even when the point was its first item.
  const start = renumber(lines, from);
  const block = lines.splice(from, itemEnd(lines, from) - from);
  const left = [from, from - 1].find(index => listItem.exec(lines[index] ?? '')?.[1] === block[0].match(/^[ \t]*/)[0]);
  if (left !== undefined) renumber(lines, left, start);
  const at = find(target);
  const [, indent, marker, gap] = listItem.exec(lines[at]);
  block[0] = block[0].replace(listItem, indent + marker + gap);
  const insert = position === 'before' ? at : itemEnd(lines, at);
  lines.splice(insert, 0, ...block);
  renumber(lines, insert);
  return lines.join(newline);
}

/** Sets the `workflow:` line of a point file, or adds it below the title. Returns null for an unknown state. */
export function setWorkflow(source, workflow) {
  if (!Object.hasOwn(WORKFLOWS, workflow)) return null;
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  const lines = source.split(/\r?\n/);
  let start = 0;
  if (lines[0] === '---') {
    const close = lines.indexOf('---', 1);
    if (close > 0) start = close + 1;
  }
  const title = lines.findIndex((line, index) => index >= start && /^# /.test(line));
  const body = title >= 0 ? title + 1 : start;
  const first = lines.findIndex((line, index) => index >= body && line.trim());
  if (first >= 0 && /^workflow:/.test(lines[first])) lines[first] = 'workflow: ' + workflow;
  else if (title >= 0) lines.splice(title + 1, 0, '', 'workflow: ' + workflow, ...(lines[title + 1]?.trim() ? [''] : []));
  else lines.splice(start, 0, 'workflow: ' + workflow, '');
  return lines.join(newline);
}

const CHECKBOX = Object.fromEntries(Object.entries(STATES).map(([char, state]) => [state, char]));
// The state a checkbox means on its own; any other state needs a workflow field.
const DEFAULT_WORKFLOW = { x: 'done', '~': 'in-progress', '!': 'on-hold', ' ': 'todo' };

/**
 * Sets the state of step `id` in a `steps` block: the checkbox, and a `workflow:` field only where the
 * checkbox alone does not say it. A `waiting-for` field only fits on-hold and goes with any other state.
 */
export function setStepWorkflow(source, id, workflow) {
  if (!Object.hasOwn(WORKFLOWS, workflow)) return null;
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  const lines = source.split(/\r?\n/);
  const index = lines.findIndex(line => stepItem(line, id));
  if (index < 0) return null;
  const char = CHECKBOX[WORKFLOWS[workflow].state];
  const [head, ...fields] = lines[index].split(' | ');
  const kept = fields.filter(field => {
    const name = field.slice(0, field.indexOf(':')).trim();
    return name !== 'workflow' && !(name === 'waiting-for' && workflow !== 'on-hold');
  });
  if (DEFAULT_WORKFLOW[char] !== workflow) kept.push('workflow: ' + workflow);
  lines[index] = [head.replace(/^- \[[x~! ]\]/i, `- [${char}]`), ...kept].join(' | ');
  return lines.join(newline);
}

/** Sets the `priority:` field of step `id`, or removes it for `null`. Returns null for an unknown step or priority. */
export function setStepPriority(source, id, priority) {
  if (priority !== null && !PRIORITIES.includes(priority)) return null;
  const newline = source.includes('\r\n') ? '\r\n' : '\n';
  const lines = source.split(/\r?\n/);
  const index = lines.findIndex(line => stepItem(line, id));
  if (index < 0) return null;
  const [head, ...fields] = lines[index].split(' | ');
  const at = fields.findIndex(field => field.slice(0, field.indexOf(':')).trim() === 'priority');
  const field = priority && 'priority: ' + priority;
  if (at >= 0) {
    if (field) fields[at] = field;
    else fields.splice(at, 1);
  } else if (field) fields.push(field);
  lines[index] = [head, ...fields].join(' | ');
  return lines.join(newline);
}
