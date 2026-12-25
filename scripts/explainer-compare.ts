// The Explainer-compatible rater (src/explainer/rate.ts), solving on its
// own, against Sudoku Explainer's own paths (scripts/explainerKey.ts): the
// ratings that agree, the paths that agree line by line, and where the
// others first part, grouped by the rule Explainer used there; then the time
// for a puzzle, by its ER.
//
//   npx vite-node scripts/explainer-compare.ts -- <key files> [--shard i/n] [--cap ms] [--max-er x] [--min-er x]
//                                                 [--puzzles n] [--show n]
//
// --shard 1/4  every fourth puzzle, from the first; 2/4 from the second, and so on
// --cap        the time for one puzzle in milliseconds (10000)
// --max-er, --min-er   only the puzzles Explainer rates so
// --puzzles    at most this many, after the choices above
// --show       examples printed for each rule (1)
import { rateExplainer } from '../src/explainer/rate';
import { formatTenths } from '../src/explainer/hint';
import { keyRule, readKeyFile } from './explainerKey';

const OPTIONS = ['--shard', '--cap', '--max-er', '--min-er', '--puzzles', '--show'];
const files: string[] = [];
const options = new Map<string, string>();
const args = process.argv.slice(2).filter((a) => a !== '--');
for (let i = 0; i < args.length; i++) {
  if (OPTIONS.includes(args[i])) options.set(args[i], args[++i]);
  else if (args[i].startsWith('--')) throw new Error(`unknown option ${args[i]}`);
  else files.push(args[i]);
}
const number = (name: string, usual: number) => Number(options.get(name) ?? usual);
const [shard, shards] = (options.get('--shard') ?? '1/1').split('/').map(Number);
const cap = number('--cap', 10000);
const show = number('--show', 1);

const puzzles = files
  .flatMap(readKeyFile)
  .filter((_, i) => i % shards === shard - 1)
  .filter((p) => Number(p.er) <= number('--max-er', Infinity) && Number(p.er) >= number('--min-er', 0))
  .slice(0, number('--puzzles', Infinity));

const agree = { ER: 0, EP: 0, ED: 0, 'all three': 0, path: 0 };
const capped: string[] = [];
let same = 0;
let steps = 0;
const refused: string[] = [];
const wrongBounds: string[] = [];
const partings = new Map<string, string[]>();
const times: { ms: number; er: number; label: string }[] = [];
/** a rating in tenths, however it is given */
const show10 = (rating: number) => formatTenths(Math.round(rating * 10));

for (const key of puzzles) {
  const start = performance.now();
  const ours = rateExplainer(key.puzzle, { budgetMs: cap });
  times.push({ ms: performance.now() - start, er: Number(key.er), label: key.label });
  if (!ours) {
    refused.push(`${key.label} ${key.puzzle}`);
    continue;
  }
  const path = ours.steps.map((s) => `${formatTenths(s.tenths)}|${s.text}`);
  let at = 0;
  while (at < path.length && at < key.steps.length && path[at] === key.steps[at]) at++;
  steps += at;
  if (ours.atLeast) {
    capped.push(`${key.label} ${key.puzzle} ER ${key.er}`);
    if (Number(key.er) < ours.er) wrongBounds.push(`${key.label}: at least ${ours.er}, Explainer ${key.er}`);
  } else {
    const er = show10(ours.er) === key.er;
    const ep = show10(ours.ep) === key.ep;
    const ed = show10(ours.ed) === key.ed;
    if (er) agree.ER++;
    if (ep) agree.EP++;
    if (ed) agree.ED++;
    if (er && ep && ed) agree['all three']++;
  }
  if (at === key.steps.length && at === path.length) {
    if (!ours.atLeast) agree.path++;
    continue;
  }
  // a path cut short by the time cap has not parted from Explainer's
  if (ours.atLeast && at === path.length) {
    same++;
    continue;
  }
  const rule = at < key.steps.length ? keyRule(key.steps[at]) : '(end of the path)';
  const list = partings.get(rule) ?? [];
  list.push(
    `${key.label} step ${at + 1}\n      ${key.puzzle}\n` +
      `      Explainer: ${key.steps[at] ?? '(none)'}\n      ours:      ${path[at] ?? '(none)'}`
  );
  partings.set(rule, list);
}

const share = (n: number) => `${n} of ${puzzles.length}`;
console.log(`${puzzles.length} puzzles from ${files.length} files, shard ${shard}/${shards}, ${cap} ms each`);
for (const [what, n] of Object.entries(agree)) console.log(`  same ${what}: ${share(n)}`);
console.log(`  steps the same up to the first that differs: ${steps}`);
console.log(`  out of time: ${share(capped.length)}, ${same} of them the same as far as they went`);
for (const puzzle of capped) console.log(`    ${puzzle}`);
if (wrongBounds.length) console.log(`  WRONG "at least": ${wrongBounds.length}\n    ${wrongBounds.join('\n    ')}`);
if (refused.length) console.log(`  not one solution: ${refused.length}\n    ${refused.join('\n    ')}`);
console.log('  time in ms       puzzles    median      95%    worst     mean');
const bands = [2, 4.5, 6.5, 7.5, 8.5, Infinity];
const timeRow = (name: string, list: typeof times) => {
  if (list.length === 0) return;
  const sorted = [...list].sort((a, b) => a.ms - b.ms);
  const at = (part: number) => sorted[Math.min(sorted.length - 1, Math.floor(part * sorted.length))].ms;
  const mean = sorted.reduce((sum, t) => sum + t.ms, 0) / sorted.length;
  const row = [at(0.5), at(0.95), at(1), mean].map((ms) => ms.toFixed(1).padStart(8)).join(' ');
  console.log(`    ${name.padEnd(12)} ${String(list.length).padStart(8)}  ${row}   ${sorted[sorted.length - 1].label}`);
};
bands.forEach((to, i) => {
  const above = bands[i - 1] ?? 0;
  const name = i === 0 ? `ER to ${to}` : to === Infinity ? `above ${above}` : `${above} to ${to}`;
  timeRow(
    name,
    times.filter(({ er }) => er > above && er <= to)
  );
});
timeRow('all', times);
if (partings.size) console.log("first step that differs, by Explainer's rule there:");
for (const [rule, list] of [...partings].sort((a, b) => b[1].length - a[1].length)) {
  console.log(`  ${String(list.length).padStart(5)}  ${rule}`);
  for (const example of list.slice(0, show)) console.log(`    ${example}`);
}
