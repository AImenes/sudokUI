// Step 2, part 2 of docs/hodoku-rater.md: does the rater's port of
// HoDoKu's singles queues (src/rater/hodokuSudoku.ts) take every single
// HoDoKu takes, the same cell and the same kind, in the same order?
//
//   npx vite-node scripts/hodoku-rater-singles.ts -- <HoDoKu output> [--show n]
import { readHodokuFile } from './hodokuOutput';
import { replaySingles } from './hodokuRaterReplay';

const args = process.argv.slice(2).filter((a) => a !== '--');
const input = args.find((a) => !a.startsWith('--')) ?? 'tests/fixtures/hodoku-batch-2026-12.txt.out.txt.gz';
const show = args.includes('--show') ? Number(args[args.indexOf('--show') + 1]) : 0;

const r = replaySingles(readHodokuFile(input));
const off = new Set(r.mismatches.map((m) => m.label)).size;
const pct = (n: number, d: number) => `${n} of ${d} (${((100 * n) / d).toFixed(2)}%)`;
console.log(`${input}`);
console.log(`positions where the rater's single is not HoDoKu's: ${pct(r.mismatches.length, r.positions)}`);
console.log(`puzzles with such a position: ${pct(off, r.puzzles)}`);
for (const m of r.mismatches.slice(0, show))
  console.log(`  ${m.label} step ${m.step}: HoDoKu ${m.hodoku} | rater ${m.rater}`);
