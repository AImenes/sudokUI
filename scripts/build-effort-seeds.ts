// Rebuild New game's offline reserve with the local generator and both
// rating engines. Run with vite-node scripts/build-effort-seeds.ts.
// Keep one puzzle every 20 points, plus the rare ones at 3000 and above.
import { writeFileSync } from 'node:fs';
import { gridToString } from '../src/engine/board';
import { solve } from '../src/engine/bruteForce';
import { generatePuzzle } from '../src/engine/generator';
import { publishedRating } from '../src/engine/published';
import { toEntry } from '../src/engine/worker';
import { report, SHOWN_UP_TO } from '../src/sudokuiRating';

function draw(): string {
  const grid = generatePuzzle(Math.random() < 0.5 ? 'rotational' : 'none');
  const puzzle = gridToString(grid);
  if (Math.random() >= 0.15) return puzzle;
  // A few extra givens in some draws make the low end of the scale reachable.
  const solution = gridToString(solve(grid)!);
  const cells = puzzle.split('');
  let add = Math.floor(5 + Math.random() * 27);
  while (add) {
    const i = Math.floor(Math.random() * 81);
    if (cells[i] === '.') {
      cells[i] = solution[i];
      add--;
    }
  }
  return cells.join('');
}

const seeds = [];
const kept = new Set<number>();
const original = Math.random;
let seed = 333;
try {
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  // Add a second run without symmetry for the scarce 3000+ challenges.
  for (let i = 0; i < 17_000; i++) {
    if (i === 12_000) seed = 222;
    const puzzle = i < 12_000 ? draw() : gridToString(generatePuzzle('none'));
    const { answer, fixedForm } = report(puzzle);
    if (answer.status !== 'rated' || !fixedForm) continue;
    const { rating, estimate } = answer;
    if (rating < SHOWN_UP_TO && (rating < 500 || rating % 20 || kept.has(rating))) continue;
    const published = publishedRating(puzzle);
    if (!published) continue;
    const entry = toEntry({ puzzle, rating: published });
    if (!entry.fit) continue;
    seeds.push({ rating, estimate, form: fixedForm, entry });
    kept.add(rating);
  }
} finally {
  Math.random = original;
}
seeds.sort((a, b) => a.rating - b.rating);
writeFileSync('src/content/effortSeeds.json', '[\n' + seeds.map((s) => '  ' + JSON.stringify(s)).join(',\n') + '\n]\n');
