// The feedback inbox from the viewer, for the learning pass (skills/visual-markdown-feedback).
//   npm run feedback                       open notes as Markdown, grouped by block kind
//   npm run feedback -- --all              also the handled ones
//   npm run feedback -- --done <id> <note> mark a note handled and say what changed
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const inbox = process.env.VM_FEEDBACK ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'feedback', 'inbox.jsonl');
const args = process.argv.slice(2);

async function load() {
  try {
    return (await readFile(inbox, 'utf8')).split('\n').filter(Boolean).map(line => JSON.parse(line));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

const entries = await load();

if (args[0] === '--done') {
  const [, id, ...rest] = args;
  const entry = entries.find(candidate => candidate.id === id);
  if (!entry) throw new Error(`Kein Feedback mit der Kennung ${id}.`);
  Object.assign(entry, { status: 'done', handled: new Date().toISOString().slice(0, 10), resolution: rest.join(' ') });
  await writeFile(inbox, entries.map(candidate => JSON.stringify(candidate)).join('\n') + '\n', 'utf8');
  console.log(`${id} erledigt.`);
} else {
  const shown = entries.filter(entry => args.includes('--all') || entry.status !== 'done');
  if (!shown.length) {
    console.log(`Kein offenes Feedback in ${inbox}.`);
  } else {
    const kinds = Map.groupBy(shown, entry => entry.kind);
    console.log(`# Feedback aus dem Viewer (${shown.length})\n\nQuelle: ${inbox}\n`);
    for (const [kind, notes] of kinds) {
      console.log(`## ${kind} (${notes.length})\n`);
      for (const note of notes) {
        const where = `${note.file}${note.line ? ':' + note.line : ''}${note.section ? ` · ${note.section}` : ''}`;
        console.log(`- **${note.id}**${note.status === 'done' ? ' (erledigt)' : ''} · ${where}`);
        console.log(`  ${note.comment.replace(/\n/g, '\n  ')}`);
        if (note.excerpt) console.log(`  > ${note.excerpt.slice(0, 240)}`);
        if (note.resolution) console.log(`  Erledigt: ${note.resolution}`);
        console.log('');
      }
    }
  }
}
