#!/usr/bin/env node
// Checks Visual Markdown files with the renderer's own parsers.
// Usage: node scripts/check.mjs [--strict] <file.md|folder> [...]
// Exit code 1 on errors, with --strict also on warnings.
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { checkEdit, checkMarkdown } from '../src/check.js';

// The committed version of a file, if it is tracked in git: an edit is then also checked against it.
function committed(file) {
  try {
    const dir = path.dirname(path.resolve(file));
    const relative = execFileSync('git', ['-C', dir, 'ls-files', '--full-name', '--error-unmatch', path.basename(file)], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    return execFileSync('git', ['-C', dir, 'show', 'HEAD:' + relative], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return null;
  }
}

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const targets = args.filter(arg => arg !== '--strict');
if (!targets.length) {
  console.error('Usage: node scripts/check.mjs [--strict] <file.md|folder> [...]');
  process.exit(2);
}
async function* markdownFiles(target) {
  if ((await stat(target)).isDirectory()) {
    for (const entry of await readdir(target, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
      yield* markdownFiles(path.join(target, entry.name));
    }
  } else if (target.endsWith('.md')) {
    yield target;
  }
}
let errors = 0;
let warnings = 0;
for (const target of targets) {
  for await (const file of markdownFiles(target)) {
    const text = await readFile(file, 'utf8');
    const before = committed(file);
    const findings = [...checkMarkdown(text, { path: path.resolve(file) }), ...(before && before !== text ? checkEdit(before, text) : [])]
      .sort((a, b) => a.line - b.line);
    for (const finding of findings) {
      if (finding.level === 'error') errors++; else warnings++;
      console.log(`${file}:${finding.line}: ${finding.level}: ${finding.message}`);
    }
  }
}
console.log(`${errors} error(s), ${warnings} warning(s)`);
process.exit(errors || (strict && warnings) ? 1 : 0);
