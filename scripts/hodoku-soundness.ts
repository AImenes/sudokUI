// Holds sudokUI's finders to the truth at every position of HoDoKu's own
// solve paths (docs/hodoku-comparison-2026-12.md). Replays each path of
// HoDoKu's batch output in sudokUI's grid. Before each step that is not a
// single, it runs the named finders there and checks what each removes or
// places against the puzzle's one solution. HoDoKu's paths reach positions
// the app's own solver never stands in, so this tries a finder where it was
// never tried.
//
//   npx vite-node scripts/hodoku-soundness.ts SUE_DE_COQ
//   npx vite-node scripts/hodoku-soundness.ts SUE_DE_COQ,MULTI_COLORS [batch output]
//   npx vite-node scripts/hodoku-soundness.ts all
//
// Prints, per technique, how many positions it fired at, and every step
// that removes a true candidate or places a wrong digit (none, or the
// finder is wrong). Exits 1 if there was one.
import { parseGrid, cloneGrid } from '../src/engine/board';
import { solve } from '../src/engine/bruteForce';
import { findStep } from '../src/engine/humanSolver';
import { SOLVE_ORDER, Tech } from '../src/engine/ratings';
import { SINGLES, applyHodoku, readHodokuFile } from './hodokuOutput';

const args = process.argv.slice(2).filter((a) => a !== '--');
const techs: Tech[] = !args[0] || args[0] === 'all' ? SOLVE_ORDER.filter((t) => !SINGLES.has(t)) : (args[0].split(',') as Tech[]);
const input = args[1] ?? 'tests/fixtures/hodoku-batch-2026-12.txt.out.txt.gz';

const fired: Record<string, number> = {};
const wrong: string[] = [];
let positions = 0;
for (const p of readHodokuFile(input)) {
  const start = parseGrid(p.givens);
  const solution = start && solve(start);
  if (!start || !solution) continue;
  const g = cloneGrid(start);
  for (const h of p.steps) {
    if (!SINGLES.has(h.tech)) {
      positions++;
      for (const t of techs) {
        const s = findStep(t, g);
        if (!s) continue;
        fired[t] = (fired[t] ?? 0) + 1;
        const bad = [
          ...s.eliminations.filter((e) => solution.values[e.cell] === e.digit).map((e) => `removes ${e.digit} from r${Math.floor(e.cell / 9) + 1}c${(e.cell % 9) + 1}`),
          ...s.placements.filter((e) => solution.values[e.cell] !== e.digit).map((e) => `places ${e.digit} in r${Math.floor(e.cell / 9) + 1}c${(e.cell % 9) + 1}`)
        ];
        if (bad.length) wrong.push(`${t} in #${p.line ?? p.label} before "${h.raw}": ${bad.join(', ')}\n  ${s.description}`);
      }
    }
    if (applyHodoku(g, h, solution)) break;
  }
}
console.log(`${positions} positions from HoDoKu's paths`);
for (const t of techs) console.log(`  ${t.padEnd(26)} fired at ${fired[t] ?? 0}`);
console.log(wrong.length ? `\nWRONG (${wrong.length}):\n${wrong.slice(0, 30).join('\n')}` : '\nNo finder removed a true candidate or placed a wrong digit.');
process.exit(wrong.length ? 1 : 0);
