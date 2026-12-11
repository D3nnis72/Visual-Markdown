import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, realpath, rm, stat, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, sep } from 'node:path';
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
  assert.deepEqual(JSON.parse(await view(source, '--json')), { previewPath: first, sourcePath: await realpath(source) });
  const original = await stat(first);
  const old = await view(other);
  const keep = join(dirname(first), 'manual.html');
  await writeFile(keep, 'manual file');
  const before = new Date(Date.now() - 25 * 60 * 60 * 1000);
  await Promise.all([utimes(old, before, before), utimes(keep, before, before)]);
  await writeFile(point, '# Updated\n\n[Evidence](Evidence%20%233.md#verified)\n');
  assert.equal(await view(source, '--point', 'case'), first + '#punkt-case');
  assert.deepEqual(JSON.parse(await view(source, '--point', 'case', '--json')), {
    previewPath: first,
    previewFragment: '#punkt-case',
    sourcePath: await realpath(point),
  });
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

test('a workspace scratch directory keeps the preview and its relative links inside the workspace', async t => {
  const root = await mkdtemp(join(tmpdir(), 'vm-preview-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const workspace = join(root, 'Workspace');
  const scratch = join(workspace, 'docs', 'tmp');
  await mkdir(scratch, { recursive: true });
  const source = join(workspace, 'notes.md');
  await writeFile(source, '# Notes\n\n[Evidence](evidence.pdf)\n');
  const args = [cli, source, '--workspace', workspace, '--preview-dir', scratch];
  const generate = async () => (await run(process.execPath, args)).stdout.trim();

  const preview = await generate();
  assert.equal(dirname(dirname(preview)), await realpath(scratch));
  assert.match(await readFile(preview, 'utf8'), /href="\.\.\/\.\.\/\.\.\/evidence\.pdf"/);
  const old = join(dirname(preview), 'vm-expired--0123456789abcdef.html');
  await writeFile(old, 'expired preview');
  const expired = new Date(Date.now() - 25 * 60 * 60 * 1000);
  await utimes(old, expired, expired);
  const original = await stat(preview);
  assert.equal(await generate(), preview);
  assert.equal((await stat(preview)).ino, original.ino);
  assert.deepEqual(await readdir(dirname(preview)), [basename(preview)]);
});

test('default previews stay in the source Git workspace and out of Git', async t => {
  const root = await mkdtemp(join(tmpdir(), 'vm-preview-test-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const workspace = await realpath(root);
  const git = (...args) => run('git', ['-C', workspace, ...args]);
  await git('init', '-q');
  await mkdir(join(workspace, 'docs'));
  const source = join(workspace, 'docs', 'notes.md');
  await writeFile(source, '# Notes\n\n[Evidence](evidence.pdf)\n');
  const generate = async () => (await run(process.execPath, [cli, source])).stdout.trim();

  const fallback = await generate();
  assert.equal(dirname(dirname(fallback)), workspace);
  assert.match(basename(dirname(fallback)), /^\.visual-markdown/);
  await git('check-ignore', '--quiet', '--', fallback);
  await git('check-ignore', '--quiet', '--', join(dirname(fallback), '.gitignore'));

  await writeFile(join(workspace, '.gitignore'), '/.local/\n');
  const preview = await generate();
  assert.equal(dirname(dirname(preview)), join(workspace, '.local'));
  await git('check-ignore', '--quiet', '--', preview);
  assert.match(await readFile(preview, 'utf8'), /href="\.\.\/\.\.\/docs\/evidence\.pdf"/);
  const original = await stat(preview);
  assert.equal(await generate(), preview);
  assert.equal((await stat(preview)).ino, original.ino);
});
