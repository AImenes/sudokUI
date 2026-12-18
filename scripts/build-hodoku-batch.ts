// Builds the puzzle file the owner runs through HoDoKu's batch solver, to
// measure sudokUI's rating against HoDoKu's on more than a handful of
// puzzles (docs/hodoku-comparison-2026-12.md):
//
//   hodoku.exe /bs <full path>\hodoku-batch-2026-12.txt /vp
//
// HoDoKu writes <file>.out.txt: each puzzle with its level and score, and
// with /vp its whole solve path. scripts/compare-hodoku.ts reads that file
// with the manifest written here.
//
// The puzzles:
// - every puzzle sudokUI stores and serves or shows: the dailies, the
//   advent doors, the seeds, the practice puzzles, the technique examples,
//   and the 18 of the first comparison;
// - puzzles from the app's own generator, rated as the app rates them:
//   - a sample of each level;
//   - extra puzzles whose sudokUI score lies near one of HoDoKu's level
//     limits, widened downwards because sudokUI scores hard puzzles lower;
//   - puzzles whose sudokUI path uses one of sudokUI's own techniques,
//     where a level is most likely to differ.
//
// Writes tests/fixtures/hodoku-batch-2026-12.txt (one puzzle a line, the
// order HoDoKu numbers them in) and tests/fixtures/hodoku-batch-2026-12.json
// (each puzzle's line, where it came from and its sudokUI rating when the
// file was built). The generated puzzles are random, so building again
// gives another sample; the files are one sample, kept.
//
//   npx vite-node scripts/build-hodoku-batch.ts            25,000 generated
//   npx vite-node scripts/build-hodoku-batch.ts 50000      50,000 generated
//   npx vite-node scripts/build-hodoku-batch.ts 50000 --name 2026-12-18 --held-out
//       a held-out set: generated puzzles only, none that an earlier batch
//       (tests/fixtures/hodoku-batch-*.json) holds, so a change measured on the
//       first batch is checked on puzzles it was never tuned on
//   npx vite-node scripts/build-hodoku-batch.ts 120000 --name 2026-12-18-10k --held-out --size 10000
//       the generated puzzles' mix (by level, near HoDoKu's limits, with
//       sudokUI's own techniques) scaled to 10,000 puzzles, as the held-out
//       set of 1,460 has it
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { generatePuzzle } from '../src/engine/generator';
import { gridToString } from '../src/engine/board';
import { ratePuzzle } from '../src/engine/humanSolver';
import { LEVELS, Level, Tech } from '../src/engine/ratings';

const argv = process.argv.slice(2);
const GENERATE = Number(argv.find((a) => /^\d+$/.test(a)) ?? 25000);
const NAME = argv.includes('--name') ? argv[argv.indexOf('--name') + 1] : '2026-12';
const HELD_OUT = argv.includes('--held-out');
const OUT = `tests/fixtures/hodoku-batch-${NAME}`;
/** every puzzle an earlier batch holds, which a held-out set leaves out */
const EARLIER = new Set<string>(
  HELD_OUT
    ? readdirSync('tests/fixtures')
        .filter((f) => /^hodoku-batch-.*\.json$/.test(f) && `tests/fixtures/${f}` !== `${OUT}.json`)
        .flatMap((f) => (JSON.parse(readFileSync(`tests/fixtures/${f}`, 'utf8')) as { puzzle: string }[]).map((e) => e.puzzle))
    : []
);

/** --size: the generated mix scaled to this many puzzles in all (1,460 at scale 1) */
const SIZE = argv.includes('--size') ? Number(argv[argv.indexOf('--size') + 1]) : null;
const SCALE = SIZE ? SIZE / 1460 : 1;
const scaled = (n: number) => Math.round(n * SCALE);
/** generated puzzles taken at random from each level */
const PER_LEVEL: Record<Level, number> = { Easy: scaled(150), Medium: scaled(150), Hard: scaled(200), Unfair: scaled(150), Extreme: scaled(150) };
/** sudokUI score windows around HoDoKu's limits (800, 1000, 1600, 1800), and how many from each */
const WINDOWS: [number, number, number][] = [
  [650, 950, scaled(80)],
  [880, 1120, scaled(80)],
  [1350, 1700, scaled(150)],
  [1550, 1950, scaled(150)]
];
/** sudokUI techniques HoDoKu does not rate with by default */
const OWN: Tech[] = [
  'CHUTE_REMOTE_PAIR',
  'WXYZ_WING',
  'EXTENDED_RECTANGLE',
  'MEDUSA_3D',
  'X_CYCLES',
  'GROUPED_X_CYCLES',
  'AIC_ALS',
  'DEATH_BLOSSOM',
  'FIREWORKS',
  'TRIDAGON',
  'ALIGNED_PAIR_EXCLUSION',
  'EXOCET',
  'PATTERN_OVERLAY'
];
// the rest of --size, so the rounding leaves the total as asked
const OWN_COUNT = SIZE ? SIZE - Object.values(PER_LEVEL).reduce((n, k) => n + k, 0) - WINDOWS.reduce((n, w) => n + w[2], 0) : 200;

interface Entry {
  puzzle: string;
  sources: string[];
  sudokui?: { level: Level; score: number; solvable: boolean; techs: Tech[] };
}

const entries = new Map<string, Entry>();
const add = (puzzle: string, source: string) => {
  const p = puzzle.replace(/0/g, '.');
  if (!/^[.1-9]{81}$/.test(p)) return;
  const e = entries.get(p) ?? { puzzle: p, sources: [] };
  if (!e.sources.includes(source)) e.sources.push(source);
  entries.set(p, e);
};
const json = (f: string) => JSON.parse(readFileSync(f, 'utf8'));

// the 18 of the first comparison, first, so they keep lines 1 to 18
if (!HELD_OUT) for (const line of readFileSync('tests/fixtures/hodoku-paths-2026-12.txt', 'utf8').split(/\r?\n/)) {
  if (/^[.0-9]{81}$/.test(line.trim())) add(line.trim(), 'first-18');
}
if (!HELD_OUT) {
for (const d of json('src/content/dailies.json')) add(d.puzzle, 'daily');
for (const d of json('src/content/advent.json')) add(d.puzzle, 'advent');
for (const [band, list] of Object.entries(json('src/content/seeds.json')) as [string, { puzzle: string }[]][])
  for (const s of list) add(s.puzzle, `seed:${band}`);
for (const [tech, list] of Object.entries(json('src/content/practicePuzzles.json')) as [string, { puzzle: string }[]][])
  for (const s of list) add(s.puzzle, `practice:${tech}`);
for (const [tech, ex] of Object.entries(json('src/content/examples.json')) as [string, { puzzle: string }][])
  add(ex.puzzle, `example:${tech}`);
}
const stored = entries.size;
console.log(`stored puzzles: ${stored}`);

const rate = (puzzle: string) => {
  const r = ratePuzzle(puzzle);
  return r && { level: r.level, score: r.score, solvable: r.solvable, techs: [...new Set(r.steps.map((s) => s.tech))] };
};
let i = 0;
for (const e of entries.values()) {
  e.sudokui = rate(e.puzzle) ?? undefined;
  if (++i % 200 === 0) console.log(`rated ${i}/${stored} stored`);
}

// the generated pool
const pool: Entry[] = [];
const t0 = Date.now();
for (let n = 0; n < GENERATE; n++) {
  const puzzle = gridToString(generatePuzzle());
  if (entries.has(puzzle) || EARLIER.has(puzzle)) continue;
  const sudokui = rate(puzzle);
  if (sudokui) pool.push({ puzzle, sources: [], sudokui });
  if ((n + 1) % 5000 === 0) console.log(`generated ${n + 1}/${GENERATE} in ${Math.round((Date.now() - t0) / 1000)} s`);
}

const shuffle = <T>(a: T[]) => {
  for (let k = a.length - 1; k > 0; k--) {
    const j = Math.floor(Math.random() * (k + 1));
    [a[k], a[j]] = [a[j], a[k]];
  }
  return a;
};
shuffle(pool);
const taken = new Set<string>();
const take = (filter: (e: Entry) => boolean, count: number, source: string) => {
  let got = 0;
  for (const e of pool) {
    if (got >= count) break;
    if (taken.has(e.puzzle) || !filter(e)) continue;
    taken.add(e.puzzle);
    entries.set(e.puzzle, { ...e, sources: [source] });
    got++;
  }
  console.log(`${source}: ${got} of ${count}`);
};
for (const level of LEVELS) take((e) => e.sudokui!.level === level, PER_LEVEL[level], `generated:${level}`);
for (const [lo, hi, count] of WINDOWS)
  take((e) => e.sudokui!.score >= lo && e.sudokui!.score <= hi, count, `generated:score ${lo}-${hi}`);
take((e) => e.sudokui!.techs.some((t) => OWN.includes(t)), OWN_COUNT, 'generated:sudokUI technique');

const list = [...entries.values()];
writeFileSync(`${OUT}.txt`, list.map((e) => e.puzzle).join('\r\n') + '\r\n');
writeFileSync(
  `${OUT}.json`,
  JSON.stringify(
    list.map((e, k) => ({ line: k + 1, ...e })),
    null,
    0
  ).replace(/\},\{"line"/g, '},\n{"line"') + '\n'
);
const byLevel: Record<string, number> = {};
for (const e of list) byLevel[e.sudokui?.level ?? 'unrated'] = (byLevel[e.sudokui?.level ?? 'unrated'] ?? 0) + 1;
console.log(`${list.length} puzzles written to ${OUT}.txt; by sudokUI level:`, byLevel);
