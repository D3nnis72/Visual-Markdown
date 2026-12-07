// Prints a Markdown file to PDF as the viewer renders it: npm run pdf -- datei.md [ziel.pdf]
import path from 'node:path';
import { loadDocument } from '../src/viewer/canvas.js';
import { renderPrint } from '../src/viewer/page.js';
import { printPdf } from '../src/viewer/pdf.js';

const [input, output] = process.argv.slice(2);
if (!input) throw new Error('Aufruf: npm run pdf -- <datei.md> [ziel.pdf]');
const file = path.resolve(input);
const target = path.resolve(output ?? file.replace(/(\.canvas)?\.md$/i, '') + '.pdf');
const workspace = process.env.VM_WORKSPACE ?? process.cwd();
await printPdf(await renderPrint(await loadDocument(file, { workspace: file.startsWith(workspace) ? workspace : path.dirname(file) })), target);
console.log(target);
