import assert from 'node:assert/strict';
import test from 'node:test';
import { moveListItem, setWorkflow } from '../src/viewer/edit.js';
import { movePoint } from '../src/viewer/app/model.js';

const canvas = `# Paket

Intro mit einem [Link](punkte/a.md) im Text.

## Erstes Thema

- [A](punkte/a.md)
- [B](punkte/b.md)
  Notiz zu B, gehört zum Eintrag.

## Zweites Thema

1. [C](punkte/c.md)
2. [D](<punkte/d.md>)
`;
const pointOf = href => /punkte\/(\w)\.md$/.exec(href)?.[1];

test('a point moves to another list with its note and takes over the numbered marker', () => {
  const moved = moveListItem(canvas, { id: 'b', target: 'd', position: 'before' }, pointOf);
  assert.equal(moved, `# Paket

Intro mit einem [Link](punkte/a.md) im Text.

## Erstes Thema

- [A](punkte/a.md)

## Zweites Thema

1. [C](punkte/c.md)
2. [B](punkte/b.md)
  Notiz zu B, gehört zum Eintrag.
3. [D](<punkte/d.md>)
`);
});

test('numbered lists are numbered again on both sides of a move', () => {
  const numbered = '## Eins\n\n1. [A](punkte/a.md)\n2. [B](punkte/b.md)\n3. [C](punkte/c.md)\n\n## Zwei\n\n- [D](punkte/d.md)\n';
  assert.equal(moveListItem(numbered, { id: 'a', target: 'd', position: 'after' }, pointOf),
    '## Eins\n\n1. [B](punkte/b.md)\n2. [C](punkte/c.md)\n\n## Zwei\n\n- [D](punkte/d.md)\n- [A](punkte/a.md)\n');
});

test('moving within a list keeps the text around it, links in paragraphs are not list items', () => {
  const moved = moveListItem(canvas, { id: 'a', target: 'b', position: 'after' }, pointOf);
  assert.match(moved, /Intro mit einem \[Link\]\(punkte\/a\.md\) im Text\./);
  assert.match(moved, /- \[B\]\(punkte\/b\.md\)\n  Notiz zu B, gehört zum Eintrag\.\n- \[A\]\(punkte\/a\.md\)\n\n## Zweites/);
});

test('a move to an unknown point or onto itself changes nothing', () => {
  assert.equal(moveListItem(canvas, { id: 'a', target: 'x', position: 'before' }, pointOf), null);
  assert.equal(moveListItem(canvas, { id: 'a', target: 'a', position: 'before' }, pointOf), null);
  assert.equal(moveListItem(canvas, { id: 'a', target: 'b', position: 'inside' }, pointOf), null);
});

test('the status is replaced in place or added below the title', () => {
  assert.equal(setWorkflow('---\nvisual:\n  lang: de\n---\n# Titel\n\nworkflow: todo\n\nText\n', 'review'),
    '---\nvisual:\n  lang: de\n---\n# Titel\n\nworkflow: review\n\nText\n');
  assert.equal(setWorkflow('# Titel\n\nText\n', 'done'), '# Titel\n\nworkflow: done\n\nText\n');
  assert.equal(setWorkflow('# Titel\nText\n', 'done'), '# Titel\n\nworkflow: done\n\nText\n');
  assert.equal(setWorkflow('# Titel\r\n\r\nworkflow: todo\r\n', 'done'), '# Titel\r\n\r\nworkflow: done\r\n');
  assert.equal(setWorkflow('# Titel\n', 'erfunden'), null);
});

test('the viewer applies the same move to its data before the file comes back', () => {
  const data = {
    html: '<p>x</p><div class="vm-points" data-vm-points="a b"></div><div class="vm-points" data-vm-points="c d"></div>',
    points: [{ id: 'a', topic: 'Eins' }, { id: 'b', topic: 'Eins' }, { id: 'c', topic: 'Zwei' }, { id: 'd', topic: 'Zwei' }],
  };
  const moved = movePoint(data, { id: 'b', target: 'd', position: 'before' });
  assert.match(moved.html, /data-vm-points="a".*data-vm-points="c b d"/);
  assert.equal(moved.points.find(point => point.id === 'b').topic, 'Zwei');
  assert.equal(movePoint(data, { id: 'a', target: 'x', position: 'before' }), data);
});
