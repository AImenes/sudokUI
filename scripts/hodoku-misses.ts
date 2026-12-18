// Every step of HoDoKu's that sudokUI's finder for the same technique does
// not find (docs/hodoku-comparison-2026-12.md, "Where sudokUI's finders miss
// what HoDoKu finds"). Replays HoDoKu's paths in sudokUI's grid. At each
// step that is not a single, it asks sudokUI's finder for that technique
// (the Nice Loop and the AIC together). Where the finder finds nothing, it
// keeps the position: the grid's values and candidates, HoDoKu's step and
// what it removes or places.
//
//   npx vite-node scripts/hodoku-misses.ts                       the batch, summary by technique
//   npx vite-node scripts/hodoku-misses.ts --tech SUE_DE_COQ      one technique's misses, step by step
//   npx vite-node scripts/hodoku-misses.ts --write                also writes tests/fixtures/hodoku-misses-2026-12.json
//
// The positions written are what tests/hodokuMisses.test.ts holds the
// finders to.
import { writeFileSync } from 'node:fs';
import { parseGrid, cloneGrid } from '../src/engine/board';
import { solve } from '../src/engine/bruteForce';
import { findStep } from '../src/engine/humanSolver';
import { SINGLES, cls, effectsOf, sameEffects, applyHodoku, readHodokuFile, familyOf } from './hodokuOutput';

const args = process.argv.slice(2).filter((a) => a !== '--');
const option = (f: string) => {
  const k = args.indexOf(f);
  return k >= 0 ? args[k + 1] : undefined;
};
const input = args.find((a, k) => !a.startsWith('--') && args[k - 1] !== '--tech') ?? 'tests/fixtures/hodoku-batch-2026-12.txt.out.txt.gz';
const only = option('--tech');
const OUT = 'tests/fixtures/hodoku-misses-2026-12.json';

export interface Miss {
  /** HoDoKu's number for the puzzle in its batch output */
  line?: number;
  puzzle: string;
  /** the step's place in HoDoKu's path, counted from 0 */
  stepIndex: number;
  /** sudokUI's technique, or HoDoKu's name in parentheses */
  tech: string;
  hodoku: string;
  place: string[];
  elim: string[];
  /** the position: 81 digits, 0 for an empty cell, and each cell's candidates as a bit mask */
  values: string;
  cands: number[];
  /** what sudokUI's finder found here with another technique of the family, if anything */
  found?: string | null;
}

const misses: Miss[] = [];
let positions = 0;
for (const p of readHodokuFile(input)) {
  const start = parseGrid(p.givens);
  const solution = start && solve(start);
  if (!start || !solution) continue;
  const g = cloneGrid(start);
  p.steps.forEach((h, stepIndex) => {
    if (g === null) return;
    if (!SINGLES.has(h.tech) && !h.unread) {
      const family = familyOf(h.tech);
      if (family.length) {
        positions++;
        const found = family.map((t) => findStep(t, g)).filter((s) => s != null);
        if (!found.length)
          misses.push({
            line: p.line,
            puzzle: p.givens,
            stepIndex,
            tech: cls(h.tech),
            hodoku: h.raw,
            place: h.place,
            elim: h.elim,
            values: Array.from(g.values).join(''),
            cands: Array.from(g.cands)
          });
      }
    }
    if (applyHodoku(g, h, solution)) p.steps.length = stepIndex + 1; // stop replaying this puzzle
  });
}

const byTech = new Map<string, Miss[]>();
for (const m of misses) byTech.set(m.tech, [...(byTech.get(m.tech) ?? []), m]);
console.log(`${positions} of HoDoKu's steps replayed; sudokUI's finder finds nothing at ${misses.length}`);
for (const [t, ms] of [...byTech.entries()].sort((a, b) => b[1].length - a[1].length)) console.log(`  ${t.padEnd(24)} ${ms.length}`);
if (only) {
  for (const m of byTech.get(only) ?? []) console.log(`\n#${m.line} step ${m.stepIndex}: ${m.hodoku}\n  ${m.puzzle}`);
}
if (args.includes('--write')) {
  writeFileSync(OUT, '[\n' + misses.map((m) => JSON.stringify(m)).join(',\n') + '\n]\n');
  console.log(`written: ${OUT}`);
}
