import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, constants, fstatSync, ftruncateSync, openSync, writeFileSync } from 'node:fs';
import { lstat, mkdir, readdir, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs, promisify } from 'node:util';
import { loadCanvas } from '../src/viewer/canvas.js';
import { renderPage } from '../src/viewer/page.js';

const MAX_AGE = 24 * 60 * 60 * 1000;
const GENERATED = /^vm-[a-z0-9._-]+--[a-f0-9]{16}\.html(?:\.[a-f0-9-]{36}\.tmp)?$/i;
const run = promisify(execFile);

async function previewDirectory(parent) {
  const uid = process.getuid?.();
  const directory = join(await realpath(parent), uid === undefined ? 'visual-markdown' : `visual-markdown-${uid}`);
  await mkdir(directory, { mode: 0o700 }).catch(error => {
    if (error.code !== 'EEXIST') throw error;
  });
  const stat = await lstat(directory);
  if (!stat.isDirectory() || (uid !== undefined && (stat.uid !== uid || (stat.mode & 0o077)))) {
    throw new Error(`Kein privater Ordner für Vorschauen: ${directory}`);
  }
  return directory;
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
  const directory = await previewDirectory(values['preview-dir'] ?? tmpdir());
  const name = basename(source).replace(/(?:\.canvas)?\.md$/i, '').replace(/[^\w.-]/g, '-').slice(0, 72) || 'document';
  const key = createHash('sha256').update(source).digest('hex').slice(0, 16);
  const target = join(directory, `vm-${name}--${key}.html`);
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
