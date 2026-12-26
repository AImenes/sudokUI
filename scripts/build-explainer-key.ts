// Builds the answer key of tests/explainerReplay.ts: Sudoku Explainer's
// own paths (scripts/explainerKey.ts) for all the puzzles of some lists, and for
// a sample of the rest of the key files in which every kind of step that
// occurs in them (a rule and its rating) occurs too.
//
//   npx vite-node scripts/build-explainer-key.ts -- <key files> --all <puzzle lists> --out <file.txt.gz>
//                                                   [--each n] [--every n]
//
// --all    files with a puzzle on each line, with a comma between them; those are all taken
// --each   from the rest, enough puzzles for so many (6) of every kind of step
// --every  and every so many-th puzzle (24)
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { keyKind, readKeyFile, type KeyPuzzle } from './explainerKey';

const files: string[] = [];
const options = new Map<string, string>();
const args = process.argv.slice(2).filter((a) => a !== '--');
for (let i = 0; i < args.length; i++) {
  if (args[i].startsWith('--')) options.set(args[i], args[++i]);
  else files.push(args[i]);
}
const lists = options.get('--all');
const out = options.get('--out');
if (!lists || !out) throw new Error('--all and --out are needed');
const each = Number(options.get('--each') ?? 6);
const every = Number(options.get('--every') ?? 24);

const plain = (puzzle: string) => puzzle.slice(0, 81).replace(/0/g, '.');
const whole = new Set(lists.split(',').flatMap((list) => readFileSync(list, 'utf8').trim().split('\n').map(plain)));
const key = files.flatMap(readKeyFile);
const taken: KeyPuzzle[] = [];
const rest: KeyPuzzle[] = [];
for (const puzzle of key) (whole.has(plain(puzzle.puzzle)) ? taken : rest).push(puzzle);
if (taken.length !== whole.size)
  throw new Error(`${taken.length} of the ${whole.size} puzzles of ${lists} are in the key`);

const counts = new Map<string, number>();
rest.forEach((puzzle, i) => {
  const kinds = new Set(puzzle.steps.map(keyKind));
  if (i % every !== 0 && [...kinds].every((kind) => (counts.get(kind) ?? 0) >= each)) return;
  for (const kind of kinds) counts.set(kind, (counts.get(kind) ?? 0) + 1);
  taken.push(puzzle);
});

const text = taken
  .map(({ puzzle, steps, er, ep, ed }) =>
    [`PUZZLE ${plain(puzzle)}`, ...steps, `FINAL ${er} ${ep} ${ed}`, ''].join('\n')
  )
  .join('');
writeFileSync(out, gzipSync(text, { level: 9 }));
const steps = taken.reduce((sum, p) => sum + p.steps.length, 0);
console.log(`${taken.length} puzzles (${whole.size} of ${lists}), ${steps} steps, ${counts.size} kinds in the sample`);
