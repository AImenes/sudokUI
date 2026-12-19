// How often the hints' path names the same crux as HoDoKu's own path, the
// one the rating comes from (docs/hodoku-rater.md, 3.76; the owner's
// comparison of 19 December 2026). The crux is the technique of the
// priciest step, the first of them where several cost the same; a path of
// singles alone has none. Three hint paths against HoDoKu's:
//
// - full: sudokUI's whole engine (SOLVE_ORDER), as hints were before 3.76
//   and are with "All of sudokUI's techniques";
// - only: HoDoKu's techniques alone (HODOKU_TECHS, src/engine/published.ts),
//   the owner's "HoDoKu's techniques only";
// - first: HoDoKu's techniques first, then sudokUI's own where those find
//   nothing (HODOKU_FIRST_ORDER, src/engine/hintOrders.ts), the default.
//
// Two techniques count as the same where HoDoKu files one under the other
// (HODOKU_KIND: AIC and X-Cycles as Nice Loop, the four forcing chains as
// Forcing Chain); `--strict-kind` counts only AIC and the forcing chains
// so, as the owner's note words it.
//
// It also measures hints from the middle of a game: along HoDoKu's own path,
// at every position where HoDoKu takes more than a single, whether the hint
// from that position (each order) takes the technique HoDoKu takes there.
//
// The held-out batch's puzzles generated for a level (tests/fixtures/
// hodoku-batch-2026-12-18-10k.json, 'generated:<level>') go by HoDoKu's
// level and count where fit to be served for it (fitForLevel), as in the
// owner's comparison; the dailies, all 451, by themselves.
//
//   npx vite-node scripts/hint-crux-agreement.ts                 the held-out batch and the dailies, every core
//   npx vite-node scripts/hint-crux-agreement.ts --sample 200    200 puzzles of each group
//   npx vite-node scripts/hint-crux-agreement.ts --strict-kind
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { ratePuzzle } from '../src/engine/humanSolver';
import { fitForLevel } from '../src/engine/generator';
import { HODOKU_KIND, HODOKU_TECHS, publishedRating } from '../src/engine/published';
import { HODOKU_FIRST_ORDER } from '../src/engine/hintOrders';
import { rateHodoku, applyRaterStep } from '../src/rater/rate';
import { HodokuSudoku } from '../src/rater/hodokuSudoku';
import { findNextStep } from '../src/engine/humanSolver';
import { SOLVE_ORDER, TECHS, type Tech, type Level } from '../src/engine/ratings';

const args = process.argv.slice(2);
const flag = (name: string) => args.includes(name);
const value = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const STRICT = flag('--strict-kind');
const OUT = join(process.cwd(), 'node_modules/.cache/crux-agreement');

const ONLY_ORDER: Tech[] = SOLVE_ORDER.filter((t) => HODOKU_TECHS.has(t));
const ORDERS = { full: SOLVE_ORDER, only: ONLY_ORDER, first: HODOKU_FIRST_ORDER } as const;
type Path = keyof typeof ORDERS;

/** the kind HoDoKu files a technique under; with --strict-kind, only AIC and the four forcing chains */
const kind = (t: Tech | null): Tech | null => {
  if (!t) return null;
  const k = HODOKU_KIND[t];
  if (!k) return t;
  if (STRICT && (t === 'X_CYCLES' || t === 'GROUPED_X_CYCLES')) return t;
  return k;
};

/** the crux of a path of techniques: the first of the priciest, none for singles alone */
function crux(techs: Tech[]): Tech | null {
  let top = -1;
  let best: Tech | null = null;
  for (const t of techs) {
    if (TECHS[t].score > top) {
      top = TECHS[t].score;
      best = t;
    }
  }
  return best && TECHS[best].category !== 'Singles' ? best : null;
}

interface Row {
  group: string;
  fit: boolean;
  hodoku: Tech | null;
  cruxes: Record<Path, Tech | null>;
  /** mid-game: positions where HoDoKu takes more than a single, and how many of them each order's hint takes the same kind */
  mid: { positions: number } & Record<Path, number>;
}

function measure(puzzle: string, group: string | null, level: Level | null): Row | null {
  const rater = rateHodoku(puzzle);
  if (!rater) return null;
  // the batch's puzzles go by HoDoKu's level, the one the rating shows (their
  // labels are the level sudokUI's engine gave them when the batch was made)
  group ??= rater.level;
  level ??= rater.level;
  const cruxes = {} as Record<Path, Tech | null>;
  for (const [name, order] of Object.entries(ORDERS) as [Path, Tech[]][]) {
    const path = ratePuzzle(puzzle, order);
    cruxes[name] = path ? crux(path.steps.map((s) => s.tech)) : null;
  }
  const published = publishedRating(puzzle);
  const fit = !!published && (group === 'Dailies' || fitForLevel(puzzle, published));
  // the middle of a game: HoDoKu's own path walked, each order asked for a hint at each position
  const mid = { positions: 0, full: 0, only: 0, first: 0 };
  const s = HodokuSudoku.fromString(puzzle);
  for (const step of rater.steps) {
    const t = step.type as Tech;
    if (TECHS[t].category !== 'Singles') {
      // the position as HoDoKu has it: its candidates, not the digits alone (a copy: the finders only read)
      const g = { values: s.values.slice(), cands: s.cells.slice(), given: s.given.slice() };
      mid.positions++;
      for (const [name, order] of Object.entries(ORDERS) as [Path, Tech[]][]) {
        const hint = findNextStep(g, order);
        if (hint && kind(hint.tech) === kind(t)) mid[name]++;
      }
    }
    applyRaterStep(s, step);
  }
  return { group, fit, hodoku: crux(rater.steps.map((x) => x.type as Tech)), cruxes, mid };
}

const workerAt = args.indexOf('--worker');
if (workerAt >= 0) {
  const [file, from, to, out] = args.slice(workerAt + 1);
  const items: { puzzle: string; group: string | null; level: Level | null }[] = JSON.parse(readFileSync(file, 'utf8'));
  const rows: Row[] = [];
  for (const it of items.slice(Number(from), Number(to))) {
    const r = measure(it.puzzle, it.group, it.level);
    if (r) rows.push(r);
  }
  writeFileSync(out, JSON.stringify(rows));
} else {
  // the held-out batch's puzzles generated for a level, grouped by HoDoKu's
  // level (measure), and the dailies
  const sample = Number(value('--sample') ?? Infinity);
  const batch: { puzzle: string; sources: string[] }[] = JSON.parse(readFileSync('tests/fixtures/hodoku-batch-2026-12-18-10k.json', 'utf8'));
  const items: { puzzle: string; group: string | null; level: Level | null }[] = [];
  const generated = batch.filter((b) => b.sources.some((src) => /^generated:(Easy|Medium|Hard|Unfair|Extreme)$/.test(src)));
  for (const b of generated.slice(0, sample * 5)) items.push({ puzzle: b.puzzle, group: null, level: null });
  const dailies: { puzzle: string }[] = JSON.parse(readFileSync('src/content/dailies.json', 'utf8'));
  for (const d of dailies.slice(0, sample)) items.push({ puzzle: d.puzzle, group: 'Dailies', level: 'Hard' });

  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const list = join(OUT, 'items.json');
  writeFileSync(list, JSON.stringify(items));
  // the slow ones spread: every worker takes every n-th slice
  const workers = Number(value('--workers') ?? Math.max(1, cpus().length));
  const each = Math.ceil(items.length / workers);
  const viteNode = join(process.cwd(), 'node_modules/vite-node/dist/cli.mjs');
  const extra = STRICT ? ['--strict-kind'] : [];
  await Promise.all(
    Array.from({ length: workers }, (_, i) => {
      const out = join(OUT, `rows-${i}.json`);
      const child = spawn(process.execPath, [viteNode, fileURLToPath(import.meta.url), ...extra, '--worker', list, String(i * each), String((i + 1) * each), out], { stdio: 'inherit' });
      return new Promise<void>((done, fail) => child.on('exit', (code) => (code === 0 ? done() : fail(new Error(`worker ${i}: ${code}`)))));
    })
  );
  const rows: Row[] = readdirSync(OUT)
    .filter((f) => f.startsWith('rows-'))
    .flatMap((f) => JSON.parse(readFileSync(join(OUT, f), 'utf8')) as Row[]);
  const pct = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)}%` : '-');
  console.log(`\nThe crux of each hint path against HoDoKu's own${STRICT ? ' (AIC and the forcing chains alone as HoDoKu kinds)' : ''}\n`);
  console.log('| Group | Puzzles | full (now) | HoDoKu’s only | HoDoKu’s first | Mid-game hints: full | only | first |');
  console.log('| --- | --- | --- | --- | --- | --- | --- | --- |');
  for (const group of ['Hard', 'Unfair', 'Extreme', 'Dailies']) {
    const of = rows.filter((r) => r.group === group && r.fit);
    const same = (p: Path) => of.filter((r) => kind(r.cruxes[p]) === kind(r.hodoku)).length;
    const positions = of.reduce((n, r) => n + r.mid.positions, 0);
    const mid = (p: Path) => of.reduce((n, r) => n + r.mid[p], 0);
    console.log(`| ${group} | ${of.length} | ${pct(same('full'), of.length)} | ${pct(same('only'), of.length)} | ${pct(same('first'), of.length)} | ${pct(mid('full'), positions)} | ${pct(mid('only'), positions)} | ${pct(mid('first'), positions)} |`);
  }
  const unfit = rows.filter((r) => !r.fit).length;
  console.log(`\n${rows.length} puzzles rated; ${unfit} of the batch's left out as not fit for their level (fitForLevel); mid-game: positions where HoDoKu takes more than a single`);
  if (!existsSync(OUT)) console.log('(no rows)');
}
