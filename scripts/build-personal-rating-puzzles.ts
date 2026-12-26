// Writes scripts/personal-rating-puzzles.json, the puzzles that the simulated
// players of scripts/personal-rating-simulation.py solve
// (docs/sudokui-rating-app.md, section 3, "Why this rule").
//
// They are the app's own stored puzzles and nothing else: the ones New game
// keeps for its hardest levels, the S puzzles, the practice puzzles and the
// dailies. The file holds no puzzle, only what the rule needs to know of
// each: its rating and the parts of its work, from src/sudokuiRating. The
// rows are sorted by rating, so that they don't tell how hard the daily of a
// certain day will be. The doors of the Advent calendar are left out: most
// are far easier than anything else in the app.
//
//   npx vite-node scripts/build-personal-rating-puzzles.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { LOGO_COUNT, logoPuzzle } from '../src/content/logoPuzzles';
import type { Level } from '../src/engine/ratings';
import { report, VERSION } from '../src/sudokuiRating';

type Stored = { puzzle: string; level: Level };
const read = <T>(name: string): T => JSON.parse(readFileSync(`src/content/${name}.json`, 'utf8')) as T;

const LEVELS: Level[] = ['Easy', 'Medium', 'Hard', 'Unfair', 'Extreme'];
/** where a puzzle is met in the app: under a level's name, in practice, or as the daily */
const GROUPS = [...LEVELS, 'Practice', 'Daily'];

const byLevel: Stored[] = [
  ...Object.values(read<Record<string, Stored[]>>('seeds')).flat(),
  ...LEVELS.flatMap((level) => Array.from({ length: LOGO_COUNT }, (_, i) => logoPuzzle(level, i)))
];
const all: [group: string, puzzle: string][] = [
  ...byLevel.map(({ level, puzzle }): [string, string] => [level, puzzle]),
  ...Object.values(read<Record<string, Stored[]>>('practicePuzzles')).flat().map(({ puzzle }): [string, string] => ['Practice', puzzle]),
  ...read<Stored[]>('dailies').map(({ puzzle }): [string, string] => ['Daily', puzzle])
];

const seen = new Set<string>();
const rows: number[][] = [];
for (const [group, puzzle] of all) {
  const { answer, parts, fixedForm } = report(puzzle);
  // turned round or relabelled it is still the same puzzle, and one beyond the rating never counts
  if (answer.status !== 'rated' || !parts || seen.has(fixedForm!)) continue;
  seen.add(fixedForm!);
  rows.push([GROUPS.indexOf(group), answer.rating, parts.digits, parts.simple, parts.hard, parts.open, parts.simpleRounds, parts.hardRounds]);
}
rows.sort((a, b) => a.reduce((order, n, i) => order || n - b[i], 0));

const head = {
  about: 'Ratings and parts of the puzzles stored in sudokUI, for scripts/personal-rating-simulation.py. Made by scripts/build-personal-rating-puzzles.ts.',
  engine: VERSION,
  groups: GROUPS,
  columns: ['group', 'rating', 'digits', 'simple', 'hard', 'open', 'simpleRounds', 'hardRounds']
};
const lines = Object.entries(head).map(([key, value]) => ` ${JSON.stringify(key)}: ${JSON.stringify(value)},`);
writeFileSync('scripts/personal-rating-puzzles.json', ['{', ...lines, ' "puzzles": [', rows.map((row) => `  ${JSON.stringify(row)}`).join(',\n'), ' ]', '}', ''].join('\n'));
console.log(`${rows.length} puzzles of ${all.length}:`, GROUPS.map((group, i) => `${group} ${rows.filter((row) => row[0] === i).length}`).join(', '));
