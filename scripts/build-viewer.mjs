import { build } from 'esbuild';
import { execFile } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { promisify } from 'node:util';

// Bundles the React viewer into one script and one stylesheet; page.js inlines both into every view.
await mkdir('viewer/dist', { recursive: true });
await Promise.all([
  build({
    entryPoints: ['src/viewer/app/main.jsx'], bundle: true, format: 'iife', target: 'es2022',
    minify: true, jsx: 'automatic', outfile: 'viewer/dist/app.js', legalComments: 'none',
    define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'warning',
  }),
  promisify(execFile)('node_modules/.bin/tailwindcss',
    ['-i', 'src/viewer/app/app.css', '-o', 'viewer/dist/app.css', '--minify']),
]);
