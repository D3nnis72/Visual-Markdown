import test from 'node:test';
import assert from 'node:assert/strict';
import { checkEdit, checkMarkdown } from '../src/check.js';
const today = new Date('2026-11-10T12:00:00');
const check = (markdown, path = '/x/doc.md') => checkMarkdown(markdown, { path, today }).map(f => `${f.line} ${f.level} ${f.message}`);
const front = (extra = '') => `---\nvisual:\n  created: 2026-11-01\n  as-of: 2026-11-09\n${extra}---\n# T\n`;

test('a complete page has no findings', () => {
  const md = front() + '\n## Plan {#plan updated=2026-11-09}\n\n```steps\n- [x] a: A | updated: 2026-10-01\n- [ ] b: B | after: a | updated: 2026-11-09\n  Was passiert und warum.\n```\n';
  assert.deepEqual(check(md), []);
});
test('reports broken blocks as errors with the file line', () => {
  const md = front() + '\n```steps\n- [ ] a: A | after: zz | updated: 2026-11-09\n  B\n```\n\n```chart\ntype: bar\n```\n';
  const findings = check(md);
  assert.ok(findings.includes('9 error „zz“ in after gibt es nicht'), findings.join('\n'));
  assert.ok(findings.some(f => /^14 error Pflichtfeld „x“ fehlt/.test(f)), findings.join('\n'));
});
test('warns about missing and old dates, descriptions and an as-of behind the content', () => {
  const md = '---\nvisual:\n  as-of: 2026-10-01\n---\n# T\n\n## A {#a}\n\n```steps\n- [ ] a: A\n- [~] b: B | updated: 2026-10-02\n  B\n- [ ] c: C | updated: 2026-11-09\n  C\n```\n';
  assert.deepEqual(check(md), [
    '2 warning `created` fehlt unter `visual:`',
    '3 warning `as-of` ist älter als 7 Tage (1. Oktober 2026)',
    '3 warning `as-of` ist älter als das neueste `updated` (9. November 2026)',
    '7 warning Abschnitt `a` hat kein `updated=`',
    '10 warning Schritt `a` hat kein `updated`',
    '10 warning Schritt `a` hat keine Beschreibung in der Zeile darunter',
    '11 warning `b` ist älter als 7 Tage (2. Oktober 2026)',
    '11 warning Laufender Schritt `b` hat keinen konkreten `status` mit aktuellem Arbeitsstand',
  ]);
});
test('asks for share: intern under Customers and flags unknown words', () => {
  assert.deepEqual(check(front(), '/Users/d/Customers/Acme/status.md'), ['1 warning Datei liegt unter Customers/, aber `share: intern` fehlt']);
  assert.deepEqual(check(front('  share: intern\n'), '/Users/d/Customers/Acme/status.md'), []);
  assert.deepEqual(check(front('  share: geheim\n  badges: { offen: orange }\n') + '\n> [!card flag lila] X\n'), [
    '5 warning `share: geheim` kennt der Renderer nicht, gemeint ist wohl `intern`',
    '6 warning Badge-Farbe `orange` gibt es nicht, erlaubt sind ok, warn, bad, info, muted',
    '10 warning `lila` ist weder Icon noch Farbe einer Karte',
  ]);
});
test('ignores plain Markdown and blocks inside longer fences', () => {
  assert.deepEqual(check('# T\n\nText.\n'), []);
  assert.deepEqual(check('# T\n\n````markdown\n```steps\n- [ ] a: A | after: zz\n```\n````\n'), []);
});
test('asks for a source on every chart', () => {
  const table = '\n| Werk | Positionen |\n| --- | --- |\n| Nord | 3 |\n';
  const chart = extra => `\n\`\`\`chart\ntype: bar\nx: Werk\ny: Positionen\nsays: S\nbasis: B\n${extra}\`\`\`\n`;
  assert.deepEqual(check(front() + table + chart('')), ['12 warning Diagramm ohne `source`: Wo liegt die Auswertung?']);
  assert.deepEqual(check(front() + table + chart('source: Auswertung\n')), []);
});

test('flags a status line in the text when the band already shows the status', () => {
  assert.deepEqual(check(front('  status: Läuft\n') + '\n> **Status:** Läuft noch.\n'), ['9 warning Status steht schon im Band aus `visual.status`, die Zeile im Text doppelt ihn']);
  assert.deepEqual(check(front() + '\n> **Status:** Läuft noch.\n'), []);
});

test('a step title longer than a viewer row shows is a warning', () => {
  const long = 'Procurement Agent → RFQ → Supplier overview: Offer totals omit item coverage and declined items';
  const md = front() + '\n```steps\n- [ ] a: ' + long + ' | updated: 2026-11-09\n  B\n```\n';
  assert.ok(check(md).some(f => /^9 warning Titel von `a` hat \d+ Zeichen/.test(f)), check(md).join('\n'));
});

test('the same next action on three open steps belongs in a step of its own', () => {
  const step = id => `- [ ] ${id}: ${id.toUpperCase()} | next: Ticket schreiben | updated: 2026-11-09\n  B`;
  const md = front() + '\n```steps\n' + ['a', 'b', 'c'].map(step).join('\n') + '\n- [x] d: D | next: Ticket schreiben | updated: 2026-11-09\n```\n';
  assert.deepEqual(check(md).filter(f => /next/.test(f)), ['9 warning 3 offene Schritte haben dasselbe `next: Ticket schreiben`. Was alle teilen, ist ein eigener Schritt']);
});

test('a glossary with more than ten terms is a warning', () => {
  const terms = Array.from({ length: 11 }, (_, i) => `T${i}: Bedeutung ${i}`).join('\n');
  assert.ok(check(front() + '\n```glossary\n' + terms + '\n```\n').some(f => /Glossar mit 11 Begriffen/.test(f)));
});

test('the page language must match lang', () => {
  const english = 'The supplier is asked to confirm the order, and the agent will check that the dates are correct for this site. '.repeat(4);
  assert.ok(check(front() + '\n' + english + '\n').includes('1 warning Der Text ist Englisch, aber `lang: en` fehlt unter `visual:`'));
  assert.deepEqual(check(front('  lang: en\n') + '\n' + english + '\n').filter(f => /lang/.test(f)), []);
  const german = 'Der Lieferant soll die Bestellung bestätigen, und der Agent prüft, ob die Daten für den Standort stimmen und nicht fehlen. '.repeat(4);
  assert.ok(check(front('  lang: en\n') + '\n' + german + '\n').some(f => /German but `lang: en` is set/.test(f)));
});

test('Mermaid nodes take a theme class and never colours', () => {
  const md = front() + '\n```mermaid\nflowchart LR\n  A["Export"]:::code --> B{"Klar?"}\n  B -- ja --> C(["Fertig"]):::ok\n  B -- nein --> D["Eine sehr lange Beschriftung ohne Umbruch, die über vierzig Zeichen geht"]:::human\n  class C ok\n  E[(Ablage)]:::blau\n  classDef x fill:#f00\n  style A fill:#fff\n```\n';
  assert.deepEqual(check(md).filter(f => !/älter/.test(f)), [
    '10 warning Entscheidung `B` als Raute: im Theme als Sechseck `{{"…"}}` schreiben',
    '10 warning Knoten `B` hat keine Klasse (`:::code`, `:::human`, …)',
    '12 warning Beschriftung von `D` ist länger als 40 Zeichen ohne `<br/>`',
    '14 warning Klasse `blau` gibt es im Theme nicht, erlaubt sind code, llm, human, gate, store, accent, ok, warn, bad, dot',
    '15 warning `classDef` im Diagramm: Farben kommen aus dem Theme, Knoten bekommen nur eine Klasse',
    '16 warning `style` im Diagramm: Farben kommen aus dem Theme, Knoten bekommen nur eine Klasse',
  ]);
});

test('the node of a flow block is checked like a Mermaid diagram, its notes are not', () => {
  const md = front() + '\n```flow\nflowchart LR\n  A["Prüfen"]:::human --> B{{"Ok?"}}:::gate\n---\nA: Text mit #fff und {Klammern} | gebaut\n```\n';
  assert.deepEqual(check(md).filter(f => /Klasse|Raute|Farben/.test(f)), []);
});

test('a flow block with a says line still checks its nodes', () => {
  const md = front() + '\n```flow\nsays: Ein Satz über das Diagramm\nflowchart LR\n  A["Eine sehr lange Beschriftung ohne Umbruch, die über vierzig Zeichen geht"]:::human --> B["Ok"]\n---\nA: Text\n```\n';
  const findings = check(md);
  assert.ok(findings.some(f => /^\d+ warning Beschriftung von `A` ist länger als 40 Zeichen/.test(f)), findings.join('\n'));
  assert.ok(findings.some(f => /^\d+ warning Knoten `B` hat keine Klasse/.test(f)), findings.join('\n'));
});

test('created after as-of is a warning', () => {
  assert.ok(check('---\nvisual:\n  created: 2026-11-09\n  as-of: 2026-10-30\n---\n# T\n').some(f => /^3 warning `created: 2026-11-09` liegt nach `as-of: 2026-10-30`/.test(f)));
});

test('the same status on three open steps is a shared step too', () => {
  const step = id => `- [ ] ${id}: ${id.toUpperCase()} | status: Ticket noch nicht geschrieben | updated: 2026-11-09\n  B`;
  assert.ok(check(front() + '\n```steps\n' + ['a', 'b', 'c'].map(step).join('\n') + '\n```\n').some(f => /dasselbe `status: Ticket noch nicht geschrieben`/.test(f)));
});

test('an edit keeps the dates of steps and sections it did not change', () => {
  const page = (stepDate, sectionDate, text = 'Text.') => `${front()}\n## Plan {#plan updated=${sectionDate}}\n\n${text}\n\n\`\`\`steps\n- [ ] a: A | updated: ${stepDate}\n  B\n- [ ] b: B | updated: 2026-11-01\n  C\n\`\`\`\n\n## Rest {#rest updated=2026-11-01}\n\nUnverändert.\n`;
  const before = page('2026-11-01', '2026-11-01');
  assert.deepEqual(checkEdit(before, page('2026-11-09', '2026-11-01')).map(f => f.message), ['Schritt `a` ist unverändert, aber sein `updated` nicht mehr 2026-11-01. Ein Datum ändert sich nur mit dem Inhalt']);
  assert.deepEqual(checkEdit(before, page('2026-11-01', '2026-11-09', 'Neuer Text.')), []);
  const bumped = before.replace('## Rest {#rest updated=2026-11-01}', '## Rest {#rest updated=2026-11-09}');
  assert.deepEqual(checkEdit(before, bumped).map(f => f.message), ['Abschnitt `rest` ist unverändert, aber sein `updated` nicht mehr 2026-11-01. Ein Datum ändert sich nur mit dem Inhalt']);
});
