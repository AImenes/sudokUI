// The HoDoKu-compatible rater (src/rater/rate.ts) against HoDoKu's own
// ratings: the gate of docs/hodoku-rater.md (HoDoKu's level for 99% of the
// puzzles, its exact score for 95%), and, for the puzzles it misses, where
// the rater's path first parts from HoDoKu's: another technique, or the
// same technique with other removals.
//
//   npx vite-node scripts/hodoku-rater-compare.ts -- <HoDoKu output> [--workers 4] [--out results.json] [--limit n]
import { writeFileSync, readFileSync, rmSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { rateHodoku, describeRaterStep } from '../src/rater/rate';
import { readHodokuFile, type HStep } from './hodokuOutput';

const args = process.argv.slice(2).filter((a) => a !== '--');
const option = (f: string) => (args.includes(f) ? args[args.indexOf(f) + 1] : undefined);
const input =
  args.find((a, k) => !a.startsWith('--') && !args[k - 1]?.startsWith('--')) ??
  'tests/fixtures/hodoku-batch-2026-12.txt.out.txt.gz';
const workers = Number(option('--workers') ?? 4);
const limit = Number(option('--limit') ?? Infinity);
const outPath = option('--out');
const shard = option('--shard');

interface Row {
  label: string;
  hodoku: { level: string; score: number };
  rater: { level: string; score: number } | null;
  /** the first step where the paths part: the rater's and HoDoKu's */
  parting: { step: number; rater: string; hodoku: string; sameTechnique: boolean } | null;
}

/** HoDoKu's step name, read by scripts/hodokuOutput.ts, as the rater's type */
const raterType = (h: HStep) =>
  ({ AIC: 'NICE_LOOP', AIC_GROUPED: 'GROUPED_NICE_LOOP', '(Forcing Chain)': 'FORCING_CHAIN' })[h.tech] ?? h.tech;
const effects = (h: HStep) => [...h.place, ...[...new Set(h.elim)].sort()].join(', ');
const raterEffects = (d: string) => {
  const [, rest] = d.split(': ');
  const parts = rest.split(', ');
  return [
    ...parts.filter((p) => p.includes('=') && !p.includes('<>')),
    ...parts.filter((p) => p.includes('<>')).sort()
  ].join(', ');
};

function run(k: number, n: number): Row[] {
  const rows: Row[] = [];
  readHodokuFile(input)
    .slice(0, limit)
    .forEach((p, j) => {
      if (j % n !== k) return;
      const r = rateHodoku(p.givens);
      let parting: Row['parting'] = null;
      if (r) {
        const len = Math.max(r.steps.length, p.steps.length);
        for (let i = 0; i < len; i++) {
          const ours = r.steps[i] ? describeRaterStep(r.steps[i]) : '(none)';
          const h = p.steps[i];
          const sameTechnique = !!(r.steps[i] && h && r.steps[i].type === raterType(h));
          if (sameTechnique && raterEffects(ours) === effects(h)) continue;
          parting = { step: i + 1, rater: ours, hodoku: h?.raw ?? '(none)', sameTechnique };
          break;
        }
      }
      rows.push({
        label: p.label,
        hodoku: { level: p.level, score: p.score },
        rater: r && { level: r.level, score: r.score },
        parting
      });
    });
  return rows;
}

function summary(rows: Row[]) {
  const pct = (x: number) => `${x} of ${rows.length} (${((100 * x) / rows.length).toFixed(1)}%)`;
  const rated = rows.filter((r) => r.rater);
  const level = rated.filter((r) => r.rater!.level === r.hodoku.level).length;
  const exact = rated.filter((r) => r.rater!.score === r.hodoku.score).length;
  const within50 = rated.filter((r) => Math.abs(r.rater!.score - r.hodoku.score) <= 50).length;
  const samePath = rows.filter((r) => r.rater && !r.parting).length;
  console.log(input);
  console.log(`  not rated:     ${rows.length - rated.length}`);
  console.log(`  level:         ${pct(level)}   (gate 99%)`);
  console.log(`  exact score:   ${pct(exact)}   (gate 95%)`);
  console.log(`  within 50:     ${pct(within50)}`);
  console.log(`  same path, step for step: ${pct(samePath)}`);
  const firstTech: Record<string, number> = {};
  const firstInstance: Record<string, number> = {};
  for (const r of rows) {
    if (!r.parting) continue;
    const h = r.parting.hodoku.split(':')[0];
    const u = r.parting.rater.split(':')[0];
    if (r.parting.sameTechnique) firstInstance[u] = (firstInstance[u] ?? 0) + 1;
    else firstTech[`${h} -> ${u}`] = (firstTech[`${h} -> ${u}`] ?? 0) + 1;
  }
  const top = (o: Record<string, number>) =>
    Object.entries(o)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 25);
  console.log('\n  where the paths first part, same technique, other removals:');
  for (const [k, v] of top(firstInstance)) console.log(`    ${String(v).padStart(6)}  ${k}`);
  console.log("\n  where the paths first part, another technique (HoDoKu's -> the rater's):");
  for (const [k, v] of top(firstTech)) console.log(`    ${String(v).padStart(6)}  ${k}`);
}

if (shard) {
  const [k, n] = shard.split('/').map(Number);
  writeFileSync(outPath!, JSON.stringify(run(k, n)));
} else {
  const t0 = Date.now();
  const base = outPath ?? 'hodoku-rater-compare.json';
  const parts = Array.from({ length: workers }, (_, k) => `${base}.${k}.part`);
  await Promise.all(
    parts.map(
      (part, k) =>
        new Promise<void>((done, fail) =>
          spawn(
            'npx',
            [
              'vite-node',
              'scripts/hodoku-rater-compare.ts',
              '--',
              input,
              '--shard',
              `${k}/${workers}`,
              '--out',
              part
            ].concat(Number.isFinite(limit) ? ['--limit', String(limit)] : []),
            { stdio: 'inherit' }
          ).on('exit', (code) => (code === 0 ? done() : fail(new Error(`worker ${k} exited ${code}`))))
        )
    )
  );
  const rows = parts.flatMap((part) => JSON.parse(readFileSync(part, 'utf8')) as Row[]);
  for (const part of parts) rmSync(part);
  if (outPath) writeFileSync(outPath, JSON.stringify(rows));
  summary(rows);
  console.log(`\n  ${Math.round((Date.now() - t0) / 1000)} s`);
}
