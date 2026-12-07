import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { THEMES, buildTheme, serialize, readTokens, contrastReport } from '../scripts/build-themes.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('theme files match the tokens in style.less', () => {
  const tokens = readTokens();
  for (const theme of THEMES) {
    assert.equal(read(theme.file), serialize(buildTheme(theme, tokens)), `${theme.file} is stale, run node scripts/build-themes.mjs`);
  }
});

test('editor background equals the viewer page colour', () => {
  const tokens = readTokens();
  for (const theme of THEMES) {
    const { colors } = JSON.parse(read(theme.file));
    assert.equal(colors['editor.background'], tokens[theme.mode].page);
    assert.equal(colors['tab.activeBackground'], tokens[theme.mode].page);
  }
});

test('reading colours keep their contrast against the editor background', () => {
  for (const { theme, rows } of contrastReport()) {
    for (const row of rows) assert.ok(row.ratio >= row.min, `${theme}: ${row.name} ${row.color} has ${row.ratio.toFixed(2)}:1, needs ${row.min}:1`);
  }
});

test('package.json contributes both themes', () => {
  const { contributes } = JSON.parse(read('package.json'));
  assert.deepEqual(contributes.themes, THEMES.map(theme => ({ label: theme.label, uiTheme: theme.uiTheme, path: `./${theme.file}` })));
});
