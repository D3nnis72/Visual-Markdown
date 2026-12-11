import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, constants, fstatSync, ftruncateSync, openSync, writeFileSync } from 'node:fs';
import { lstat, mkdir, readdir, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs, promisify } from 'node:util';
import { loadCanvas } from '../src/viewer/canvas.js';
import { renderPage } from '../src/viewer/page.js';

const MAX_AGE = 24 * 60 * 60 * 1000;
const GENERATED = /^vm-[a-z0-9._-]+--[a-f0-9]{16}\.html(?:\.[a-f0-9-]{36}\.tmp)?$/i;
const run = promisify(execFile);
const uid = process.getuid?.();
const cacheName = uid === undefined ? 'visual-markdown' : `visual-markdown-${uid}`;

async function ensureDirectory(directory) {
  await mkdir(directory, { mode: 0o700 }).catch(error => {
    if (error.code !== 'EEXIST') throw error;
  });
  return lstat(directory);
}

async function privateDirectory(directory) {
  const stat = await ensureDirectory(directory);
  if (!stat.isDirectory() || (uid !== undefined && (stat.uid !== uid || (stat.mode & 0o077)))) {
    throw new Error(`Kein privater Ordner für Vorschauen: ${directory}`);
  }
  return directory;
}

async function gitRoot(path) {
  try {
    const { stdout } = await run('git', ['-C', path, 'rev-parse', '--show-toplevel']);
    return await realpath(stdout.replace(/\r?\n$/, ''));
  } catch (error) {
    if (error.code !== 128 && error.code !== 'ENOENT') throw error;
    return null;
  }
}

async function ignored(root, file) {
  try {
    await run('git', ['-C', root, 'check-ignore', '--quiet', '--', file]);
    return true;
  } catch (error) {
    if (error.code !== 1) throw error;
    return false;
  }
}

async function previewDirectory(source, name, parent) {
  if (parent !== undefined) return privateDirectory(join(await realpath(parent), cacheName));
  const root = await gitRoot(dirname(source));
  if (!root) return privateDirectory(join(await realpath(tmpdir()), cacheName));

  const local = join(root, '.local');
  const preferred = join(local, cacheName);
  const localStat = await lstat(local).catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  if ((!localStat || localStat.isDirectory()) && await ignored(root, join(preferred, name))
      && (await ensureDirectory(local)).isDirectory()) {
    return privateDirectory(preferred);
  }

  const cache = await privateDirectory(join(root, `.${cacheName}`));
  const target = join(cache, name);
  if (!(await ignored(root, target))) {
    await writeFile(join(cache, '.gitignore'), '/.gitignore\n/vm-*.html\n', { flag: 'wx', mode: 0o600 }).catch(error => {
      if (error.code !== 'EEXIST') throw error;
    });
    if (!(await ignored(root, target))) throw new Error(`Git ignoriert den Vorschaupfad nicht: ${target}`);
  }
  return cache;
}

async function cleanOldPreviews(directory, target) {
  const cutoff = Date.now() - MAX_AGE;
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (!entry.isFile() || !GENERATED.test(entry.name)) continue;
    const file = join(directory, entry.name);
    if (file === target) continue;
    const stat = await lstat(file).catch(error => {
      if (error.code !== 'ENOENT') throw error;
    });
    if (stat?.isFile() && stat.mtimeMs < cutoff) await rm(file, { force: true });
  }
}

function writePreview(target, html) {
  const { O_WRONLY, O_CREAT, O_NOFOLLOW } = constants;
  const file = openSync(target, O_WRONLY | O_CREAT | (O_NOFOLLOW ?? 0), 0o600);
  try {
    if (!fstatSync(file).isFile()) throw new Error(`Keine Vorschau-Datei: ${target}`);
    // T3's file pane authorizes this inode. Replacing it breaks existing preview tabs.
    const bytes = Buffer.from(html);
    writeFileSync(file, bytes);
    ftruncateSync(file, bytes.length);
  } finally {
    closeSync(file);
  }
}

async function view() {
  const { positionals, values } = parseArgs({
    options: {
      workspace: { type: 'string' },
      'preview-dir': { type: 'string' },
      point: { type: 'string' },
      open: { type: 'boolean' },
      json: { type: 'boolean' },
    },
    allowPositionals: true,
  });
  if (positionals.length !== 1) {
    throw new Error('Aufruf: npm run view:temp -- <datei.md> [--workspace <projektordner>] [--preview-dir <ordner>] [--point <kennung>] [--open] [--json]');
  }
  if (values.open && process.platform !== 'darwin') throw new Error('--open ist für macOS verfügbar.');
  const source = await realpath(positionals[0]);
  const name = basename(source).replace(/(?:\.canvas)?\.md$/i, '').replace(/[^\w.-]/g, '-').slice(0, 72) || 'document';
  const key = createHash('sha256').update(source).digest('hex').slice(0, 16);
  const filename = `vm-${name}--${key}.html`;
  const directory = await previewDirectory(source, filename, values['preview-dir']);
  const target = join(directory, filename);
  await cleanOldPreviews(directory, target);

  const model = await loadCanvas(source, { workspace: values.workspace ? resolve(values.workspace) : dirname(source), linkBase: directory });
  let point;
  if (values.point !== undefined) {
    point = model.groups.flatMap(group => group.points).find(candidate => candidate.id === values.point);
    if (!point) throw new Error(`Unbekannter Punkt: ${values.point}`);
  }
  writePreview(target, await renderPage(model, { includeSource: true }));

  const hash = point ? '#punkt-' + encodeURIComponent(point.id) : '';
  if (values.open) await run('open', ['-u', pathToFileURL(target).href + hash]);
  if (values.json) {
    console.log(JSON.stringify({
      previewPath: target,
      sourcePath: point?.path ?? source,
      ...(hash ? { previewFragment: hash } : {}),
      ...(point?.line ? { sourceLine: point.line } : {}),
    }));
  } else console.log(target + hash);
}

try {
  await view();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
