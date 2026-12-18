// Every Finned Franken fish step of HoDoKu's batch output, with its position
// as HoDoKu's own path reached it: tests/fixtures/hodoku-finned-franken-2026-12.json,
// which tests/finnedFranken.test.ts holds sudokUI's finder to
// (docs/hodoku-comparison-2026-12.md).
//
//   npx vite-node scripts/hodoku-finned-franken.ts
import { writeFileSync } from 'node:fs';
import { parseGrid, cloneGrid } from '../src/engine/board';
import { solve } from '../src/engine/bruteForce';
import { applyHodoku, readHodokuFile } from './hodokuOutput';

const OUT = 'tests/fixtures/hodoku-finned-franken-2026-12.json';
const found: unknown[] = [];
for (const p of readHodokuFile('tests/fixtures/hodoku-batch-2026-12.txt.out.txt.gz')) {
  const start = parseGrid(p.givens);
  const solution = start && solve(start);
  if (!start || !solution) continue;
  const g = cloneGrid(start);
  for (const [stepIndex, h] of p.steps.entries()) {
    if (h.tech === 'FINNED_FRANKEN_X_WING' || h.tech === 'FINNED_FRANKEN_SWORDFISH')
      found.push({ line: p.line, puzzle: p.givens, stepIndex, tech: h.tech, hodoku: h.raw, elim: h.elim, values: Array.from(g.values).join(''), cands: Array.from(g.cands) });
    if (applyHodoku(g, h, solution)) break;
  }
}
writeFileSync(OUT, '[\n' + found.map((f) => JSON.stringify(f)).join(',\n') + '\n]\n');
console.log(`${found.length} steps written to ${OUT}`);
