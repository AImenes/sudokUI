// Measures where each level's ratings lie (src/content/ratingSpread.json,
// docs/new-game.md): puzzles generated as the app's generator makes them,
// each rated in full as the app rates it (HoDoKu's level and score from the
// rater, sudokUI's path for the filters: src/engine/published.ts, from 19
// December 2026), and for each of the five levels the
// spread of the ratings of the puzzles fit to be served for it
// (fitForLevel): how many, a histogram, the lowest and the highest, and the
// percentiles. New game's "Aim for a rating" reads the file: a level's
// allowed stretch is its 0.5th to its 99.5th percentile, and the chart
// behind the ⓘ draws the histograms.
//
// On every CPU core at once; the file is replaced, never added to, so the
// figures are one sample's.
//
//   npx vite-node scripts/measure-ratings.ts              60,000 puzzles, every core
//   npx vite-node scripts/measure-ratings.ts 100000       100,000 puzzles
//   npx vite-node scripts/measure-ratings.ts 100000 3     on 3 workers
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, appendFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { generatePuzzle, fitForLevel } from '../src/engine/generator';
import { gridToString } from '../src/engine/board';
import { publishedRating } from '../src/engine/published';
import { LEVELS, Level } from '../src/engine/ratings';
import { SPREAD_BIN, SPREAD_PERCENTILES, percentileOf } from '../src/content/ratingSpread';
import type { RatingSpread, LevelSpread } from '../src/content/ratingSpread';

const OUT = join(process.cwd(), 'src/content/ratingSpread.json');
const SHARDS = join(process.cwd(), 'node_modules/.cache/rating-shards');

const args = process.argv.slice(2);
const workerAt = args.indexOf('--worker');

if (workerAt >= 0) {
  // one worker: `count` puzzles, a line each: the level's index, the
  // rating, 1 where the puzzle is fit for its level; "x" for a puzzle the
  // catalogue does not solve
  const count = Number(args[workerAt + 1]);
  const file = args[workerAt + 2];
  let lines: string[] = [];
  for (let i = 0; i < count; i++) {
    const puzzle = gridToString(generatePuzzle(Math.random() < 0.7 ? 'rotational' : 'none'));
    const rating = publishedRating(puzzle);
    lines.push(rating && rating.solvable ? `${LEVELS.indexOf(rating.level)} ${rating.score} ${fitForLevel(puzzle, rating) ? 1 : 0}` : 'x');
    if (lines.length === 200 || i === count - 1) {
      appendFileSync(file, lines.join('\n') + '\n');
      lines = [];
    }
  }
} else {
  const puzzles = Number(args[0] ?? 60000);
  const workers = Number(args[1] ?? Math.max(1, cpus().length));
  rmSync(SHARDS, { recursive: true, force: true });
  mkdirSync(SHARDS, { recursive: true });
  console.log(`${puzzles} puzzles on ${workers} workers`);
  const viteNode = join(process.cwd(), 'node_modules/vite-node/dist/cli.mjs');
  const each = Math.ceil(puzzles / workers);
  const linesOf = (file: string) => (existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean) : []);
  const children = Array.from({ length: workers }, (_, i) => {
    const child = spawn(process.execPath, [viteNode, fileURLToPath(import.meta.url), '--worker', String(each), join(SHARDS, `${i}.txt`)], {
      stdio: 'inherit'
    });
    return new Promise<void>((resolve, reject) => child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`a worker stopped with exit code ${code}`)))));
  });
  const progress = setInterval(() => {
    const done = readdirSync(SHARDS).reduce((n, name) => n + linesOf(join(SHARDS, name)).length, 0);
    console.log(`${new Date().toLocaleTimeString()}  ${done} puzzles so far`);
  }, 30_000);
  await Promise.all(children);
  clearInterval(progress);

  const scores: Record<Level, number[]> = { Easy: [], Medium: [], Hard: [], Unfair: [], Extreme: [] };
  const unfit: Record<Level, number> = { Easy: 0, Medium: 0, Hard: 0, Unfair: 0, Extreme: 0 };
  let sample = 0;
  let unsolved = 0;
  for (const name of readdirSync(SHARDS)) {
    for (const line of linesOf(join(SHARDS, name))) {
      sample++;
      if (line === 'x') {
        unsolved++;
        continue;
      }
      const [at, score, fit] = line.split(' ').map(Number);
      if (fit) scores[LEVELS[at]].push(score);
      else unfit[LEVELS[at]]++;
    }
  }

  const levels = {} as Record<Level, LevelSpread>;
  for (const level of LEVELS) {
    const sorted = scores[level].sort((a, b) => a - b);
    if (!sorted.length) throw new Error(`no ${level} puzzle in the sample`);
    const from = Math.floor(sorted[0] / SPREAD_BIN) * SPREAD_BIN;
    const counts = new Array<number>(Math.floor((sorted[sorted.length - 1] - from) / SPREAD_BIN) + 1).fill(0);
    for (const s of sorted) counts[Math.floor((s - from) / SPREAD_BIN)]++;
    const percentiles = {} as LevelSpread['percentiles'];
    for (const p of SPREAD_PERCENTILES) percentiles[p] = percentileOf(sorted, Number(p));
    levels[level] = { count: sorted.length, unfit: unfit[level], min: sorted[0], max: sorted[sorted.length - 1], percentiles, from, counts };
  }
  const spread: RatingSpread = { sample, unsolved, measured: new Date().toISOString().slice(0, 10), bin: SPREAD_BIN, levels };
  // a list of numbers on one line, everything else a line each
  const json = JSON.stringify(spread, (_k, v) => (Array.isArray(v) ? `[${v.join(',')}]` : v), 1).replace(/"\[([\d,]*)\]"/g, '[$1]');
  writeFileSync(OUT, json + '\n');

  console.log(`\n${sample} puzzles rated, ${unsolved} the catalogue does not solve\n`);
  console.log('| Level | Puzzles | Share | Not fit | Lowest | 0.5% | 10% | Median | 90% | 99.5% | Highest |');
  console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const level of LEVELS) {
    const l = levels[level];
    const p = l.percentiles;
    console.log(
      `| ${level} | ${l.count} | ${((100 * l.count) / sample).toFixed(1)}% | ${l.unfit} | ${l.min} | ${p['0.5']} | ${p['10']} | ${p['50']} | ${p['90']} | ${p['99.5']} | ${l.max} |`
    );
  }
}
