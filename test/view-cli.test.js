import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, readdir, realpath, rm, stat, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, relative, sep } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const cli = fileURLToPath(new URL('../scripts/view.mjs', import.meta.url));
const run = promisify(execFile);

test('the preview command reuses one private file, rebases links and prunes only expired exports', async t => {
  const root = await mkdtemp(join(tmpdir(), 'vm-preview-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const source = join(root, 'board.canvas.md');
  const point = join(root, 'case.md');
  const other = join(root, 'other.md');
  const unrelated = join(root, 'Evidence #3.md');
  await writeFile(source, '# Cases\n\n## Review\n\n- [Case](case.md)\n');
  await writeFile(point, '# Case detail\n\n[Evidence](Evidence%20%233.md#verified)\n');
  await writeFile(other, '# Other document\n');
  await writeFile(unrelated, '# Evidence\n');
  const view = async (...args) => (await run(process.execPath, [cli, ...args], {
    env: { ...process.env, TMPDIR: root, TMP: root, TEMP: root },
  })).stdout.trim();

  const first = await view(source);
  const original = await stat(first);
  const old = await view(other);
  const keep = join(dirname(first), 'manual.html');
  await writeFile(keep, 'manual file');
  const before = new Date(Date.now() - 25 * 60 * 60 * 1000);
  await Promise.all([utimes(old, before, before), utimes(keep, before, before)]);
  await writeFile(point, '# Updated\n\n[Evidence](Evidence%20%233.md#verified)\n');
  assert.equal(await view(source, '--point', 'case'), first + '#punkt-case');
  const refreshed = await stat(first);
  assert.equal(refreshed.ino, original.ino);
  assert.ok(refreshed.size < original.size);
  const html = await readFile(first, 'utf8');
  assert.match(html, /Updated/);
  assert.doesNotMatch(html, /Case detail/);
  const data = JSON.parse(/<script type="application\/json" id="canvas-data">([^<]*)<\/script>/.exec(html)[1]);
  assert.equal(data.source.path, await realpath(source));
  assert.equal(data.points[0].source.path, await realpath(point));
  const rebased = relative(dirname(first), await realpath(unrelated)).split(sep).map(encodeURIComponent).join('/');
  assert.ok(html.includes('href="' + rebased + '#verified"'));
  await assert.rejects(stat(old), { code: 'ENOENT' });
  assert.equal(await readFile(keep, 'utf8'), 'manual file');
  assert.equal((await readdir(dirname(first))).length, 2);
  if (process.getuid) assert.equal((await stat(first)).mode & 0o777, 0o600);
  await assert.rejects(view(source, '--point', 'missing'), /Unbekannter Punkt/);
  assert.equal(await readFile(first, 'utf8'), html);
});
