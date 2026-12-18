// Compares sudokUI's rating with HoDoKu's own, read from what HoDoKu
// writes (docs/hodoku-comparison-2026-12.md). Read-only: it calls the
// engine's public functions and changes nothing in it.
//
// It reads either of HoDoKu's two outputs:
// - the app's text export, one puzzle after another: a line "<Level>
//   <score>" (or "Hodoku (<Level> <score>)"), "Givens:" and the puzzle, and
//   the solve path a step a line (tests/fixtures/hodoku-paths-2026-12.txt);
// - the batch solver's file, from `hodoku.exe /bs <puzzles.txt> /vp`:
//   "<puzzle> #<n> <Level> (<score>)" and the path below it, each step
//   indented three spaces. With a manifest from
//   scripts/build-hodoku-batch.ts, each puzzle's sources come along.
//
// For every puzzle: HoDoKu's level and score; the score summed again from
// the path at HoDoKu's own prices (a check of the reading, which must
// equal HoDoKu's figure); sudokUI's level and score as the app rates; the
// same with only the techniques HoDoKu rates with by default; and where
// the two paths part. Then HoDoKu's path is replayed in sudokUI's grid, and
// at each step that is not a single the script asks whether sudokUI's
// finder for that technique fires there, and with HoDoKu's very
// eliminations.
//
//   npx vite-node scripts/compare-hodoku.ts
//   npx vite-node scripts/compare-hodoku.ts <HoDoKu output> [--manifest m.json] [--out out.json]
//       [--next] [--all] [--limit n] [--quiet]
//   --next   also ask what sudokUI's own next step would be at each of HoDoKu's steps
//   --all    also look for any sudokUI technique giving HoDoKu's eliminations (slow)
//   --limit  only the first n puzzles
//   --quiet  no line per puzzle, the summary only
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { parseGrid, cloneGrid, isSolved } from '../src/engine/board';
import { solve } from '../src/engine/bruteForce';
import { ratePuzzle, findNextStep, findStep, findAllSteps } from '../src/engine/humanSolver';
import { LEVELS } from '../src/engine/ratings';
import type { Step } from '../src/engine/steps';
import { HODOKU_ORDER, SINGLES, cls, effectsOf, sameEffects, applyHodoku, readHodokuFile, familyOf } from './hodokuOutput';

const args = process.argv.slice(2).filter((a) => a !== '--');
const flag = (f: string) => args.includes(f);
const option = (f: string) => {
  const k = args.indexOf(f);
  return k >= 0 ? args[k + 1] : undefined;
};
const positional = args.filter((a, k) => !a.startsWith('--') && !['--manifest', '--out', '--limit'].includes(args[k - 1]));
const inputPath = positional[0] ?? 'tests/fixtures/hodoku-paths-2026-12.txt';
const manifestGuess = inputPath.replace(/\.txt(\.out\.txt)?(\.gz)?$/, '.json');
const manifestPath = option('--manifest') ?? (existsSync(manifestGuess) ? manifestGuess : undefined);
const outPath = option('--out') ?? positional[1];
const limit = option('--limit') ? Number(option('--limit')) : Infinity;
const quiet = flag('--quiet');


const count = (techs: string[]) => {
  const out: Record<string, number> = {};
  for (const t of techs) out[cls(t)] = (out[cls(t)] ?? 0) + 1;
  return out;
};
const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN);
const median = (a: number[]) => {
  if (!a.length) return NaN;
  const s = [...a].sort((x, y) => x - y);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
const ranks = (a: number[]) => {
  const idx = a.map((v, k) => [v, k] as const).sort((x, y) => x[0] - y[0]);
  const r = new Array<number>(a.length);
  for (let k = 0; k < idx.length; ) {
    let j = k;
    while (j + 1 < idx.length && idx[j + 1][0] === idx[k][0]) j++;
    for (let m = k; m <= j; m++) r[idx[m][1]] = (k + j) / 2;
    k = j + 1;
  }
  return r;
};
const pearson = (a: number[], b: number[]) => {
  const ma = mean(a);
  const mb = mean(b);
  let num = 0;
  let da = 0;
  let db = 0;
  for (let k = 0; k < a.length; k++) {
    num += (a[k] - ma) * (b[k] - mb);
    da += (a[k] - ma) ** 2;
    db += (b[k] - mb) ** 2;
  }
  return num / Math.sqrt(da * db);
};
const spearman = (a: number[], b: number[]) => pearson(ranks(a), ranks(b));
const pct = (n: number, d: number) => `${n}/${d} (${d ? ((100 * n) / d).toFixed(1) : '-'}%)`;
const signed = (n: number) => `${n >= 0 ? '+' : ''}${Math.round(n)}`;

const manifest: Map<string, { line: number; sources: string[] }> = new Map();
if (manifestPath) {
  for (const e of JSON.parse(readFileSync(manifestPath, 'utf8')) as { line: number; puzzle: string; sources: string[] }[])
    manifest.set(e.puzzle, { line: e.line, sources: e.sources });
}

// a .gz output is read as it is (the batch output is kept compressed)
const puzzles = readHodokuFile(inputPath).slice(0, limit);
interface Result {
  label: string;
  givens: string;
  sources: string[];
  hodoku: { level: string; score: number; recomputed: number; marks: string[]; counts: Record<string, number> };
  sudokui: { level: string; score: number; solvable: boolean; counts: Record<string, number> } | null;
  hodokuTechniques: { level: string; score: number } | null;
  path: { hodokuSteps: number; sudokuiSteps: number; sameBeforeParting: number; hodokuAtParting: string | null; sudokuiAtParting: string | null } | null;
  replay: { hodoku: string; tech: string; fires: boolean | null; sameInstance: boolean; sudokuiNext?: string | null; exactBy?: string[] }[];
  replayError: string | null;
  unparsed: string[];
  error?: string;
}
const results: Result[] = [];
const t0 = Date.now();

for (const p of puzzles) {
  const sources = manifest.get(p.givens)?.sources ?? [];
  const recomputed = p.steps.reduce((a, s) => a + s.score, 0);
  const base: Result = {
    label: p.label,
    givens: p.givens,
    sources,
    hodoku: { level: p.level, score: p.score, recomputed, marks: p.marks, counts: count(p.steps.map((s) => s.tech)) },
    sudokui: null,
    hodokuTechniques: null,
    path: null,
    replay: [],
    replayError: null,
    unparsed: p.unparsed
  };
  const start = parseGrid(p.givens);
  const solution = start && solve(start);
  const r = start && ratePuzzle(p.givens);
  if (!start || !solution || !r) {
    results.push({ ...base, error: 'not a puzzle with one solution, or not rated' });
    continue;
  }
  const rh = ratePuzzle(p.givens, HODOKU_ORDER)!;

  // the steps that are not singles, side by side: singles run to their
  // fixpoint before any other step in both engines, so up to the first
  // difference both stand on the same grid
  const hHard = p.steps.filter((s) => !SINGLES.has(s.tech));
  const uHard = r.steps.filter((s) => !SINGLES.has(s.tech));
  let agree = 0;
  while (agree < hHard.length && agree < uHard.length && sameEffects(hHard[agree], effectsOf(uHard[agree]))) agree++;
  const parted = agree < Math.max(hHard.length, uHard.length);

  // HoDoKu's path in sudokUI's grid
  const g = cloneGrid(start);
  const replay: Result['replay'] = [];
  let replayError: string | null = null;
  for (const h of p.steps) {
    if (!SINGLES.has(h.tech) && !h.unread) {
      const family = familyOf(h.tech);
      const found = family.map((t) => findStep(t, g)).filter((s): s is Step => s != null);
      const entry: Result['replay'][number] = {
        hodoku: h.raw,
        tech: h.tech,
        fires: family.length ? found.length > 0 : null,
        sameInstance: found.some((s) => sameEffects(h, effectsOf(s)))
      };
      if (flag('--next')) entry.sudokuiNext = findNextStep(g)?.tech ?? null;
      if (flag('--all'))
        entry.exactBy = findAllSteps(g)
          .filter((s) => sameEffects(h, effectsOf(s)))
          .map((s) => s.tech);
      replay.push(entry);
    }
    replayError = applyHodoku(g, h, solution);
    if (replayError) break;
  }
  if (!replayError && !isSolved(g)) replayError = 'HoDoKu path read does not solve the puzzle';

  const res: Result = {
    ...base,
    sudokui: { level: r.level, score: r.score, solvable: r.solvable, counts: count(r.steps.map((s) => s.tech)) },
    hodokuTechniques: { level: rh.level, score: rh.score },
    path: {
      hodokuSteps: hHard.length,
      sudokuiSteps: uHard.length,
      sameBeforeParting: agree,
      hodokuAtParting: parted ? (hHard[agree]?.raw ?? '(none)') : null,
      sudokuiAtParting: parted ? (uHard[agree] ? `${uHard[agree].tech}: ${uHard[agree].description}` : '(none)') : null
    },
    replay,
    replayError
  };
  results.push(res);

  if (!quiet) {
    const flags = [
      recomputed !== p.score ? `READ: path sums to ${recomputed}` : '',
      p.unparsed.length ? `${p.unparsed.length} lines not read` : '',
      p.marks.length ? `HoDoKu marks ${p.marks.join(' ')}` : '',
      replayError ?? '',
      sources.join(', ')
    ].filter(Boolean);
    console.log(
      [
        p.label.padEnd(22),
        `HoDoKu ${p.level.padEnd(7)} ${String(p.score).padStart(5)}`,
        `sudokUI ${r.level.padEnd(7)} ${String(r.score).padStart(5)} (${signed(r.score - p.score)})`,
        `HoDoKu's techniques only ${rh.level.padEnd(7)} ${String(rh.score).padStart(5)}`,
        `same steps ${agree}/${hHard.length}`,
        ...flags
      ].join(' | ')
    );
  }
}

// ---- summary ----
const ok = results.filter((r) => r.sudokui && r.hodokuTechniques);
const readOk = ok.filter((r) => r.hodoku.recomputed === r.hodoku.score);
console.log(`\n${results.length} puzzles read from ${inputPath} in ${Math.round((Date.now() - t0) / 1000)} s`);
console.log(`  path sums to HoDoKu's score: ${pct(readOk.length, ok.length)}`);
const unread = results.filter((r) => r.unparsed.length);
if (unread.length) console.log(`  puzzles with lines not read: ${unread.length} (first: ${unread[0].label}: ${unread[0].unparsed[0]})`);
const errs = results.filter((r) => r.error);
if (errs.length) console.log(`  not rated: ${errs.length}`);
const marks: Record<string, number> = {};
for (const r of results) for (const m of r.hodoku.marks) marks[m] = (marks[m] ?? 0) + 1;
if (Object.keys(marks).length) console.log(`  HoDoKu's marks (bf guessing, td templates, gu gave up):`, marks);

const table = (rows: Result[], pick: (r: Result) => { level: string; score: number }) => {
  const d = rows.map((r) => pick(r).score - r.hodoku.score);
  const share = rows.map((r) => Math.abs(pick(r).score - r.hodoku.score) / r.hodoku.score);
  return {
    level: pct(rows.filter((r) => pick(r).level === r.hodoku.level).length, rows.length),
    exact: pct(d.filter((x) => x === 0).length, rows.length),
    within50: pct(d.filter((x) => Math.abs(x) <= 50).length, rows.length),
    meanDiff: signed(mean(d)),
    medianShare: `${(100 * median(share)).toFixed(1)}%`,
    p90Share: `${(100 * ([...share].sort((x, y) => x - y)[Math.floor(0.9 * (share.length - 1))] ?? NaN)).toFixed(1)}%`,
    spearman: spearman(
      rows.map((r) => r.hodoku.score),
      rows.map((r) => pick(r).score)
    ).toFixed(3)
  };
};
// puzzles HoDoKu could not solve without guessing are scored by its brute force (10000)
const fair = readOk.filter((r) => !r.hodoku.marks.length);
console.log(`\nAgainst HoDoKu, ${fair.length} puzzles read exactly and solved by HoDoKu without guessing:`);
console.table({
  'as the app rates': table(fair, (r) => r.sudokui!),
  "HoDoKu's techniques only": table(fair, (r) => r.hodokuTechniques!)
});

console.log('Levels, HoDoKu (rows) against sudokUI as the app rates (columns):');
const matrix: Record<string, Record<string, number>> = {};
for (const lv of LEVELS) matrix[lv] = Object.fromEntries(LEVELS.map((l) => [l, 0]));
for (const r of fair) if (matrix[r.hodoku.level]) matrix[r.hodoku.level][r.sudokui!.level]++;
console.table(matrix);

const groupOf = (r: Result) => {
  const s = r.sources[0] ?? '(no manifest)';
  return s.replace(/:.*$/, '') + (s.startsWith('generated') ? `:${s.split(':')[1]}` : '');
};
const groups = new Map<string, Result[]>();
for (const r of fair) {
  const k = groupOf(r);
  groups.set(k, [...(groups.get(k) ?? []), r]);
}
if (groups.size > 1) {
  console.log('By where the puzzles came from (as the app rates):');
  console.table(
    Object.fromEntries(
      [...groups.entries()].map(([k, rows]) => {
        const t = table(rows, (r) => r.sudokui!);
        return [k, { n: rows.length, level: t.level, exact: t.exact, meanDiff: t.meanDiff, medianShare: t.medianShare }];
      })
    )
  );
}

// HoDoKu's techniques along its paths, and which of them sudokUI has no finder for
const used: Record<string, { steps: number; puzzles: number }> = {};
for (const r of readOk) {
  for (const [t, n] of Object.entries(r.hodoku.counts)) {
    used[t] = used[t] ?? { steps: 0, puzzles: 0 };
    used[t].steps += n;
    used[t].puzzles++;
  }
}
const missing = Object.entries(used).filter(([t]) => t.startsWith('('));
console.log(
  `HoDoKu techniques sudokUI does not have, as used on HoDoKu's paths: ${
    missing.length ? missing.map(([t, u]) => `${t} ${u.steps} steps in ${u.puzzles} puzzles`).join('; ') : 'none'
  }`
);

const replays = ok.flatMap((r) => r.replay).filter((x) => x.fires !== null);
console.log(
  `HoDoKu's steps other than singles that sudokUI has a finder for, replayed: ${replays.length}; ` +
    `the finder fires at ${pct(replays.filter((x) => x.fires).length, replays.length)}, ` +
    `with HoDoKu's very eliminations at ${pct(replays.filter((x) => x.sameInstance).length, replays.length)}`
);
const silent: Record<string, number> = {};
for (const x of replays) if (!x.fires) silent[cls(x.tech)] = (silent[cls(x.tech)] ?? 0) + 1;
if (Object.keys(silent).length) console.log('  where it does not fire, by technique:', silent);
const replayErrors = ok.filter((r) => r.replayError);
if (replayErrors.length)
  console.log(`  replays stopped: ${replayErrors.length} (first: ${replayErrors[0].label}: ${replayErrors[0].replayError})`);

const off = fair.filter((r) => r.sudokui!.level !== r.hodoku.level);
if (off.length) {
  console.log(`\nLevels that differ (${off.length}):`);
  for (const r of off.slice(0, 60))
    console.log(
      `  ${r.label.padEnd(8)} ${r.givens}  HoDoKu ${r.hodoku.level} ${r.hodoku.score}, sudokUI ${r.sudokui!.level} ${r.sudokui!.score}, HoDoKu's techniques only ${r.hodokuTechniques!.level} ${r.hodokuTechniques!.score}  ${r.sources.join(', ')}`
    );
  if (off.length > 60) console.log(`  ... and ${off.length - 60} more in the JSON`);
}

if (outPath) writeFileSync(outPath, JSON.stringify(results, null, 1));
