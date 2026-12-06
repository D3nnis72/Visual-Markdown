import { writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { loadCanvas } from '../src/viewer/canvas.js';
import { renderPage } from '../src/viewer/page.js';

const [input, output, workspace] = process.argv.slice(2);
if (!input || !output) {
  console.error('Aufruf: npm run viewer -- <canvas.md> <ausgabe.html> [projektordner]');
  process.exitCode = 1;
} else {
  try {
    const source = resolve(input);
    const model = await loadCanvas(source, { workspace: workspace ? resolve(workspace) : dirname(source) });
    const target = resolve(output);
    if (!target.toLowerCase().endsWith('.html')) throw new Error('Die Ausgabedatei muss auf .html enden.');
    await writeFile(target, await renderPage(model), 'utf8');
    console.log(target);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
