// Measures afresh how often each technique is needed and REPLACES the
// figures in src/content/frequency.json ("Needed in 1 in N puzzles" on the
// Learn pages, and the "rare" label in the practice list). Use it after a
// change to the solve order or the prices, when the stored counts describe
// a filing that is gone; scripts/measure-frequency.ts adds to the stored
// counts, which is right only while the filing stays the same.
//
// The sample is the one measure-frequency.ts counts: the generator's raw
// output (70% rotational, 30% without symmetry), every level in the
// proportions it comes out in, each puzzle rated in full with the default
// solve order, and a puzzle counts once for every technique in its solve
// path. Every core generates and rates puzzles for the given minutes; the
// main process sums what they counted, writes frequency.json, and prints
// the old and new figures side by side with a 95% interval, the level mix,
// and the techniques that crossed the 1-in-100 line by their counts (the
// line the practice list marks as rare: src/content/practiceList.ts,
// isRare, which goes by the figure as a row shows it, two digits).
//
//   npx vite-node scripts/refresh-frequency.ts              all cores, 25 minutes
//   npx vite-node scripts/refresh-frequency.ts 10           all cores, 10 minutes
//   npx vite-node scripts/refresh-frequency.ts 10 2         2 workers, 10 minutes
//   npx vite-node scripts/refresh-frequency.ts 10 2 --dry   the same, writing nothing
//   npx vite-node scripts/refresh-frequency.ts --merge      no new run: sums the last run's shards
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, rmSync, renameSync } from 'node:fs';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { generatePuzzle } from '../src/engine/generator';
import { gridToString } from '../src/engine/board';
import { ratePuzzle } from '../src/engine/humanSolver';
import { SOLVE_ORDER, PRACTICE_TECHS, LEVELS, Level, Tech } from '../src/engine/ratings';

interface Shard {
  sample: number;
  counts: Partial<Record<Tech, number>>;
  levels: Partial<Record<Level, number>>;
}

/** the practice list's line (src/content/practiceList.ts): below it a technique is marked rare */
const LINE = 0.01;
/** the normal quantile of a two-sided 95% interval */
const Z = 1.96;

const FREQUENCY = join(process.cwd(), 'src/content/frequency.json');
const SHARDS = join(process.cwd(), 'node_modules/.cache/frequency-refresh');

const load = (file: string): Shard =>
  existsSync(file) ? { levels: {}, ...JSON.parse(readFileSync(file, 'utf8')) } : { sample: 0, counts: {}, levels: {} };

/**
 * Wilson's score interval for a share of `count` in `n`: honest near 0,
 * where the plain interval would go below it
 */
function wilson(count: number, n: number, z = Z): [number, number] {
  if (n === 0) return [0, 1];
  const p = count / n;
  const z2 = z * z;
  const centre = (p + z2 / (2 * n)) / (1 + z2 / n);
  const half = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / (1 + z2 / n);
  return [Math.max(0, centre - half), Math.min(1, centre + half)];
}

/** "1 in 96", "every", "none" */
const oneIn = (share: number) =>
  share <= 0 ? 'none' : share >= 0.995 ? 'every' : `1 in ${(1 / share).toFixed(1 / share < 10 ? 1 : 0)}`;

const args = process.argv.slice(2);
const workerAt = args.indexOf('--worker');

if (workerAt >= 0) {
  // one worker: count for `minutes`, flushing to `file` once a minute
  const minutes = Number(args[workerAt + 1]);
  const file = args[workerAt + 2];
  const deadline = Date.now() + minutes * 60_000;
  const f: Shard = { sample: 0, counts: {}, levels: {} };
  let lastSave = Date.now();
  // written whole, then renamed into place: the main process reads the
  // shards once a minute, and a shard half written stopped it (18 December 2026)
  const save = () => {
    writeFileSync(`${file}.part`, JSON.stringify(f));
    renameSync(`${file}.part`, file);
  };
  while (Date.now() < deadline) {
    const puzzle = gridToString(generatePuzzle(Math.random() < 0.7 ? 'rotational' : 'none'));
    const rating = ratePuzzle(puzzle);
    if (!rating || !rating.solvable) continue;
    f.sample++;
    f.levels[rating.level] = (f.levels[rating.level] ?? 0) + 1;
    for (const tech of Object.keys(rating.techniques) as Tech[]) f.counts[tech] = (f.counts[tech] ?? 0) + 1;
    if (Date.now() - lastSave > 60_000) {
      save();
      lastSave = Date.now();
    }
  }
  save();
} else {
  const positional = args.filter((a) => !a.startsWith('--'));
  const dry = args.includes('--dry');
  const merge = args.includes('--merge');
  const minutes = Number(positional[0] ?? 25);
  const workers = merge ? readdirSync(SHARDS).filter((f) => f.endsWith('.json')).length : Number(positional[1] ?? cpus().length);
  const shards = () => readdirSync(SHARDS).filter((f) => f.endsWith('.json'));
  const started = Date.now();
  if (!merge) {
    rmSync(SHARDS, { recursive: true, force: true });
    mkdirSync(SHARDS, { recursive: true });
    console.log(`${workers} workers × ${minutes} minutes${dry ? ' (dry run: frequency.json is left alone)' : ''}`);
    const viteNode = join(process.cwd(), 'node_modules/vite-node/dist/cli.mjs');
    const children = Array.from({ length: workers }, (_, i) => {
      const file = join(SHARDS, `${i}.json`);
      const child = spawn(process.execPath, [viteNode, fileURLToPath(import.meta.url), '--worker', String(minutes), file], {
        stdio: 'inherit'
      });
      return new Promise<void>((resolve, reject) =>
        child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`a worker stopped with exit code ${code}`))))
      );
    });
    const progress = setInterval(() => {
      const sample = shards().reduce((n, name) => n + load(join(SHARDS, name)).sample, 0);
      console.log(`${new Date().toLocaleTimeString()}  ${sample} puzzles so far`);
    }, 60_000);
    await Promise.all(children);
    clearInterval(progress);
  }

  const fresh: Shard = { sample: 0, counts: {}, levels: {} };
  for (const name of shards()) {
    const shard = load(join(SHARDS, name));
    fresh.sample += shard.sample;
    for (const [tech, n] of Object.entries(shard.counts) as [Tech, number][]) fresh.counts[tech] = (fresh.counts[tech] ?? 0) + n;
    for (const [level, n] of Object.entries(shard.levels) as [Level, number][]) fresh.levels[level] = (fresh.levels[level] ?? 0) + n;
  }
  const old = load(FREQUENCY);
  const n = fresh.sample;
  const mins = ((Date.now() - started) / 60_000).toFixed(1);
  console.log(`\n${n} puzzles rated in ${mins} minutes on ${workers} workers (the stored figures: ${old.sample} puzzles)`);
  console.log(
    'level mix: ' + LEVELS.map((l) => `${l} ${(((fresh.levels[l] ?? 0) / n) * 100).toFixed(1)}%`).join(', ')
  );

  // the old and new figures, with the new one's 95% interval
  console.log('\ntechnique                  old          new          95% interval              practisable');
  for (const tech of SOLVE_ORDER) {
    const was = old.sample ? (old.counts[tech] ?? 0) / old.sample : 0;
    const count = fresh.counts[tech] ?? 0;
    const [lo, hi] = wilson(count, n);
    console.log(
      `${tech.padEnd(26)} ${oneIn(was).padEnd(12)} ${oneIn(count / n).padEnd(12)} ${`${oneIn(hi)} to ${count ? oneIn(lo) : `< ${oneIn(hi)}`}`.padEnd(25)} ${PRACTICE_TECHS.includes(tech) ? 'yes' : ''}`
    );
  }

  // the line the practice list draws: who crossed it, either way
  const crossed = SOLVE_ORDER.filter((tech) => {
    const was = old.sample ? (old.counts[tech] ?? 0) / old.sample : 0;
    return was >= LINE !== (fresh.counts[tech] ?? 0) / n >= LINE;
  });
  console.log(`\ncrossed the 1-in-100 line: ${crossed.length ? '' : 'none'}`);
  for (const tech of crossed) {
    const was = (old.counts[tech] ?? 0) / old.sample;
    const now = (fresh.counts[tech] ?? 0) / n;
    const [lo, hi] = wilson(fresh.counts[tech] ?? 0, n);
    const sure = lo >= LINE || hi < LINE ? 'outside the noise' : 'within the noise: the 95% interval spans the line';
    console.log(`  ${tech}: ${oneIn(was)} → ${oneIn(now)} (${now >= LINE ? 'up to' : 'down below'} the line; ${sure}; ${oneIn(hi)} to ${oneIn(lo)})`);
  }
  // and who sits so near it that this sample cannot tell
  const near = SOLVE_ORDER.filter((tech) => {
    const [lo, hi] = wilson(fresh.counts[tech] ?? 0, n);
    return lo < LINE && hi >= LINE;
  });
  console.log(`within the noise of the line (its 95% interval spans 1 in 100): ${near.join(', ') || 'none'}`);
  const [lo, hi] = wilson(Math.round(n * LINE), n);
  console.log(`a technique needed in exactly 1 puzzle in 100 would measure ${oneIn(hi)} to ${oneIn(lo)} on this sample`);

  if (!dry) {
    const counts: Partial<Record<Tech, number>> = {};
    for (const tech of SOLVE_ORDER) counts[tech] = fresh.counts[tech] ?? 0;
    writeFileSync(FREQUENCY, JSON.stringify({ sample: n, counts }, null, 1) + '\n');
    console.log(`\nwrote ${FREQUENCY}`);
  }
}
