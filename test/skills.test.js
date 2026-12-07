// The skills name blocks, classes and scripts of this repo. These tests fail when the code changes and the text does not.
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';
import { BLOCKS } from '../src/blocks/index.js';
import { MERMAID_CLASSES } from '../src/check.js';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('the Mermaid skill lists exactly the classes the theme styles and the check accepts', async () => {
  const skill = await read('skills/mermaid-theme/SKILL.md');
  const style = await read('style.less');
  const listed = [...skill.matchAll(/^\| `(\w+)`(?: \/ `(\w+)` \/ `(\w+)`)? \|/gm)].flatMap(match => match.slice(1).filter(Boolean));
  assert.deepEqual([...listed].sort(), [...MERMAID_CLASSES].sort());
  for (const name of MERMAID_CLASSES) assert.match(style, new RegExp(`\\.node\\.${name}\\b`), `style.less has no .node.${name}`);
});

test('every block the visual-markdown skill names exists in the renderer', async () => {
  const skill = await read('skills/visual-markdown/SKILL.md');
  const table = skill.slice(skill.indexOf('## Pick the block'), skill.indexOf('## Write each entry'));
  const named = new Set([...table.matchAll(/\| [^|]*\| `(\w+)`/g)].map(match => match[1]));
  assert.ok(named.size >= 8, `only ${named.size} blocks found in the table`);
  for (const name of named) {
    if (['visual', 'steps', 'mermaid'].includes(name)) continue;
    assert.ok(BLOCKS[name], `the skill names \`${name}\`, the renderer has no such block`);
  }
});

test('files and scripts the skills point to exist', async () => {
  for (const skill of ['visual-markdown', 'mermaid-theme', 'visual-markdown-feedback']) {
    const text = await read(`skills/${skill}/SKILL.md`);
    for (const [, path] of text.matchAll(/`((?:scripts|docs|src|examples)\/[\w./-]+\.(?:mjs|js|md))`/g)) {
      await access(new URL('../' + path, import.meta.url)).catch(() => assert.fail(`${skill} points to ${path}, which does not exist`));
    }
    for (const [, script] of text.matchAll(/npm run (\w[\w-]*)/g)) {
      const { scripts } = JSON.parse(await read('package.json'));
      assert.ok(scripts[script], `${skill} uses npm run ${script}, package.json has no such script`);
    }
  }
});
