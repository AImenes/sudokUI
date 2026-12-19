// Step 3 of the plan (docs/hodoku-rater.md): what changes if the stored
// puzzles take the HoDoKu-compatible rater's level and score
// (src/rater/rate.ts) in place of the engine's. Read-only: it rates every
// daily, advent door, seed and practice puzzle with the rater and compares
// with what is stored.
//
//   npx vite-node scripts/hodoku-rater-impact.ts -- [--today YYYY-MM-DD] [--out impact.json]
import { readFileSync, writeFileSync } from 'node:fs';
import { rateHodoku } from '../src/rater/rate';
import { pickOf, LEVELS, type Level } from '../src/engine/ratings';

const args = process.argv.slice(2).filter((a) => a !== '--');
const option = (f: string) => (args.includes(f) ? args[args.indexOf(f) + 1] : undefined);
const today = option('--today') ?? new Date().toISOString().slice(0, 10);
const outPath = option('--out');

interface Row {
  set: string;
  key: string;
  puzzle: string;
  stored: { level: Level; score: number; pick: string };
  hodoku: { level: Level; score: number; pick: string };
  ms: number;
}

const rows: Row[] = [];
function add(set: string, key: string, puzzle: string, level: Level, score: number) {
  const t = performance.now();
  const r = rateHodoku(puzzle);
  const ms = performance.now() - t;
  if (!r) throw new Error(`${set} ${key}: not rated`);
  rows.push({
    set,
    key,
    puzzle,
    stored: { level, score, pick: pickOf(level, score) },
    hodoku: { level: r.level, score: r.score, pick: pickOf(r.level, r.score) },
    ms
  });
}

const json = (f: string) => JSON.parse(readFileSync(f, 'utf8'));
for (const d of json('src/content/dailies.json'))
  add(d.date < today ? 'dailies (past)' : 'dailies (today and later)', d.date, d.puzzle, d.level, d.score);
for (const d of json('src/content/advent.json')) add('advent', `${d.date} door ${d.door}`, d.puzzle, d.level, d.score);
for (const [band, list] of Object.entries(json('src/content/seeds.json')) as [
  string,
  { puzzle: string; level: Level; score: number }[]
][])
  list.forEach((e, k) => add('seeds', `${band} #${k + 1}`, e.puzzle, e.level, e.score));
for (const [tech, list] of Object.entries(json('src/content/practicePuzzles.json')) as [
  string,
  { puzzle: string; level: Level; score: number }[]
][])
  list.forEach((e, k) => add('practice', `${tech} #${k + 1}`, e.puzzle, e.level, e.score));

const sets = [...new Set(rows.map((r) => r.set))];
const pct = (n: number, d: number) => `${n} (${d ? ((100 * n) / d).toFixed(1) : '0'}%)`;
console.log(`today: ${today}\n`);
console.log('set | puzzles | same level | other level | same pick | same score | median score change');
for (const set of sets) {
  const rs = rows.filter((r) => r.set === set);
  const diffs = rs.map((r) => r.hodoku.score - r.stored.score).sort((a, b) => a - b);
  console.log(
    [
      set,
      rs.length,
      pct(rs.filter((r) => r.hodoku.level === r.stored.level).length, rs.length),
      pct(rs.filter((r) => r.hodoku.level !== r.stored.level).length, rs.length),
      pct(rs.filter((r) => r.hodoku.pick === r.stored.pick).length, rs.length),
      pct(rs.filter((r) => r.hodoku.score === r.stored.score).length, rs.length),
      diffs[Math.floor(diffs.length / 2)]
    ].join(' | ')
  );
}
console.log('\nlevel moves (stored -> HoDoKu), all sets:');
const moves: Record<string, number> = {};
for (const r of rows)
  if (r.hodoku.level !== r.stored.level) {
    const k = `${r.stored.level} -> ${r.hodoku.level}`;
    moves[k] = (moves[k] ?? 0) + 1;
  }
for (const [k, v] of Object.entries(moves).sort(
  (a, b) => LEVELS.indexOf(a[0].split(' ')[0] as Level) - LEVELS.indexOf(b[0].split(' ')[0] as Level) || b[1] - a[1]
))
  console.log(`  ${String(v).padStart(4)}  ${k}`);
const slow = [...rows].sort((a, b) => b.ms - a.ms).slice(0, 3);
console.log(`\nslowest to rate: ${slow.map((r) => `${r.set} ${r.key} ${Math.round(r.ms)} ms`).join('; ')}`);
if (outPath) writeFileSync(outPath, JSON.stringify(rows, null, 1));
