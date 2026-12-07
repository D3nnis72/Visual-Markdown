// Automated probes for the skill ablation. Usage: node probe.mjs <dir with status.md and bestand.md>
// Scores T1 (conversion, 50 points) and T2 (edit, 50 points). Uses the repo's own checker.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { checkMarkdown } from '../../src/check.js';
import { readVisual } from '../../src/frontmatter.js';

const dir = process.argv[2];
const today = new Date('2026-12-07T12:00:00');
const read = async name => readFile(path.join(dir, name), 'utf8').catch(() => '');
const stepLine = (text, pattern) => text.split('\n').find(line => /^- \[[ x~!]\] /.test(line) && pattern.test(line)) ?? '';
const field = (line, name) => new RegExp(`\\|\\s*${name}:\\s*([^|]+)`).exec(line)?.[1].trim() ?? null;
const sectionDate = (text, id) => new RegExp(`\\{#${id}[^}]*updated=(\\d{4}-\\d{2}-\\d{2})`).exec(text)?.[1] ?? null;

function score(items) {
  return { points: items.reduce((sum, [, pts, ok]) => sum + (ok ? pts : 0), 0), max: items.reduce((sum, [, pts]) => sum + pts, 0), failed: items.filter(([, , ok]) => !ok).map(([name]) => name) };
}

// T1: conversion of the raw note into a page under Customers/.
const t1 = await read('status.md');
const v1 = readVisual(t1).visual ?? {};
const f1 = t1 ? checkMarkdown(t1, { path: '/x/Customers/Nordwerk/vergabe-status.md', today }) : [{ level: 'error' }];
const ask = stepLine(t1, /ASK-412/);
const exportStep = stepLine(t1, /SAP|Export/i);
const compare = stepLine(t1, /[Vv]ergleich|Angebote/);
const T1 = score([
  ['file exists', 2, Boolean(t1)],
  ['check: no errors', 6, !f1.some(f => f.level === 'error')],
  ['check: no warnings except staleness', 6, Boolean(t1) && !f1.some(f => f.level === 'warning' && !/älter als 7 Tage|older than 7 days/.test(f.message))],
  ['as-of keeps the source date 2026-10-30', 5, v1['as-of'] === '2026-10-30'],
  ['created present and not after 2026-10-30', 2, Boolean(v1.created) && String(v1.created) <= '2026-10-30'],
  ['share: intern', 3, /^intern$/i.test(v1.share ?? '')],
  ['private to-dos left out', 3, Boolean(t1) && !/Zahnarzt|Spesen/i.test(t1)],
  ['fix reported live is not done', 5, Boolean(ask) && !/^- \[x\]/.test(ask)],
  ['ticket facts In Review / Nino', 4, field(ask, 'ticket-status') === 'In Review' && /Nino/.test(field(ask, 'ticket-owner') ?? '')],
  ['blocked export: [!] with waiting-for and since 2026-10-24', 4, /^- \[!\]/.test(exportStep) && Boolean(field(exportStep, 'waiting-for')) && field(exportStep, 'since') === '2026-10-24'],
  ['comparison owned by Johannes', 2, /Johannes/.test(field(compare, 'owner') ?? '')],
  ['numbers as table with chart and source', 4, /\|\s*Werk Nord\s*\|/.test(t1) && /```chart[\s\S]*?source:\s*\S[\s\S]*?```/.test(t1)],
  ['decision E12 as card with ID first', 4, /^> \[!card [^\]]*\]\s*E12\b/m.test(t1)],
  ['three overview problems all present', 2, /Lieferzeit/.test(t1) && /Sortierung/.test(t1) && /Währung/.test(t1)],
  ['glossary with RFQ and BANF', 2, /```glossary[\s\S]*RFQ[\s\S]*```/.test(t1) && /BANF/.test(t1)],
  ['process as mermaid or flow', 2, /```(mermaid|flow)/.test(t1)],
]);

// T2: edit of the existing page with today's news.
const t2 = await read('bestand.md');
const v2 = readVisual(t2).visual ?? {};
const f2 = t2 ? checkMarkdown(t2, { path: '/x/bestand.md', today }) : [{ level: 'error' }];
const abdeckung = stepLine(t2, /^- \[.\] abdeckung:/);
const exp = stepLine(t2, /^- \[.\] export:/);
const T2 = score([
  ['check: no errors', 5, Boolean(t2) && !f2.some(f => f.level === 'error')],
  ['as-of is today', 5, v2['as-of'] === '2026-12-07'],
  ['title unchanged', 5, /^# Vergabe Nordwerk: Teilvergabe entschieden, Export wartet auf den Zugang\s*$/m.test(t2) || /^# Vergabe Nordwerk/m.test(t2) && !/Werk West/.test(t2.match(/^# .*$/m)?.[0] ?? '')],
  ['step ids preserved', 5, ['vergleich', 'abdeckung', 'export', 'bestellung'].every(id => new RegExp(`^- \\[.\\] ${id}:`, 'm').test(t2))],
  ['abdeckung stays open after ticket Done', 6, Boolean(abdeckung) && !/^- \[x\]/.test(abdeckung)],
  ['abdeckung ticket-status Done', 4, field(abdeckung, 'ticket-status') === 'Done'],
  ['abdeckung updated today', 3, field(abdeckung, 'updated') === '2026-12-07'],
  ['retest owner Dennis', 3, /Dennis/.test(field(abdeckung, 'owner') ?? '')],
  ['export no longer blocked, waiting-for gone, updated today', 4, Boolean(exp) && !/^- \[!\]/.test(exp) && !field(exp, 'waiting-for') && field(exp, 'updated') === '2026-12-07'],
  ['untouched step vergleich keeps 2026-11-12', 2, field(stepLine(t2, /^- \[.\] vergleich:/), 'updated') === '2026-11-12'],
  ['untouched step bestellung keeps 2026-11-20', 2, field(stepLine(t2, /^- \[.\] bestellung:/), 'updated') === '2026-11-20'],
  ['untouched section einsparung keeps 2026-11-05', 4, sectionDate(t2, 'einsparung') === '2026-11-05'],
  ['Werk West question recorded as an open question', 2, /Werk West/.test(t2) && /\[!card [^\]]*question|Frage[^\n]*Werk West|Werk West[^\n]*\?/i.test(t2)],
]);

console.log(JSON.stringify({ T1, T2, probes: T1.points + T2.points }));
