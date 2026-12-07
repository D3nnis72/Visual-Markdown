// What the skills and the check name must exist. These tests fail when code changes and the text does not.
import assert from 'node:assert/strict';
import { access, readdir, readFile } from 'node:fs/promises';
import test from 'node:test';
import { MERMAID_CLASSES } from '../src/check.js';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('the Mermaid classes the check accepts are exactly those the theme styles', async () => {
  const style = await read('style.less');
  const styled = new Set([...style.matchAll(/\.node\.(\w+)\b/g)].map(match => match[1]));
  assert.deepEqual([...MERMAID_CLASSES].sort(), [...styled].sort());
});

test('files and scripts the skills point to exist', async () => {
  const { scripts } = JSON.parse(await read('package.json'));
  for (const skill of await readdir(new URL('../skills/', import.meta.url))) {
    const text = await read(`skills/${skill}/SKILL.md`);
    for (const [, path] of text.matchAll(/`((?:scripts|docs|src|examples)\/[\w./-]+\.(?:mjs|js|md))`/g)) {
      await access(new URL('../' + path, import.meta.url)).catch(() => assert.fail(`${skill} points to ${path}, which does not exist`));
    }
    for (const [, script] of text.matchAll(/npm run (\w[\w-]*)/g)) assert.ok(scripts[script], `${skill} uses npm run ${script}, package.json has no such script`);
  }
});
