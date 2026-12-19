// Installs the viewer as a VS Code extension that runs straight from this repo.
// VS Code only loads extensions it has registered, so a tiny package registers the id once.
// Its folder is then replaced by a link to the repo: after `npm run build` a reload is enough.
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(readFileSync(path.join(repo, 'package.json'), 'utf8'));
const id = `${manifest.publisher}.${manifest.name}`.toLowerCase();
const extensions = process.env.VSCODE_EXTENSIONS ?? path.join(homedir(), '.vscode', 'extensions');

const run = (command, args, options = {}) => execFileSync(command, args, { stdio: 'inherit', ...options });

function codeCli() {
  const candidates = [process.env.VSCODE_CLI, '/Applications/Visual Studio Code.app/Contents/Resources/app/bin/code'];
  try {
    candidates.push(execFileSync('which', ['code'], { encoding: 'utf8' }).trim());
  } catch {}
  return candidates.find(candidate => candidate && existsSync(candidate));
}

const code = codeCli();
if (!code) {
  console.log('VS Code nicht gefunden, Viewer-Erweiterung übersprungen. Pfad zur CLI über VSCODE_CLI setzen.');
  process.exit(0);
}

// The viewer needs its dependencies and the bundled app.
// `npm ci` also when package-lock.json changed after the last install (a pull added a dependency).
const installed = path.join(repo, 'node_modules', '.package-lock.json');
const stale = !existsSync(installed) || statSync(path.join(repo, 'package-lock.json')).mtimeMs > statSync(installed).mtimeMs;
if (stale) run('npm', ['ci'], { cwd: repo });
run('npm', ['run', 'build', '--silent'], { cwd: repo });

const linked = () => readdirSync(extensions).filter(name => name.toLowerCase().startsWith(id + '-'));
const target = path.join(extensions, `${id}-${manifest.version}`);
const isLink = file => existsSync(file) && lstatSync(file).isSymbolicLink();

// VS Code keeps its registered extensions in extensions.json; a registered id only needs its folder linked.
const registered = () => {
  try {
    return JSON.parse(readFileSync(path.join(extensions, 'extensions.json'), 'utf8'))
      .some(entry => entry.identifier?.id?.toLowerCase() === id && entry.relativeLocation === path.basename(target));
  } catch {
    return false;
  }
};

if (!isLink(target) && !registered()) {
  // Register the id with a stub package: same manifest, no code.
  const stub = mkdtempSync(path.join(tmpdir(), 'vm-extension-'));
  const { scripts, devDependencies, dependencies, type, ...rest } = manifest;
  writeFileSync(path.join(stub, 'package.json'), JSON.stringify({ ...rest, main: './extension.cjs' }, null, 2));
  writeFileSync(path.join(stub, 'extension.cjs'), 'exports.activate = () => {};\n');
  writeFileSync(path.join(stub, 'README.md'), '# Visual Markdown\n');
  writeFileSync(path.join(stub, 'LICENSE'), 'Private.\n');
  const vsix = path.join(stub, 'visual-markdown.vsix');
  run('npx', ['--yes', '@vscode/vsce', 'package', '--allow-missing-repository', '--no-dependencies', '--out', vsix], { cwd: stub });
  run(code, ['--install-extension', vsix, '--force']);
  rmSync(stub, { recursive: true, force: true });
  for (const name of linked()) {
    const folder = path.join(extensions, name);
    if (!isLink(folder)) rmSync(folder, { recursive: true, force: true });
  }
}
if (!isLink(target)) {
  rmSync(target, { recursive: true, force: true });
  mkdirSync(extensions, { recursive: true });
  symlinkSync(repo, target);
}

console.log(`Viewer-Erweiterung: ${target} -> ${repo}`);
console.log('In VS Code: Developer: Reload Window. Danach öffnet jede .md im Viewer.');
