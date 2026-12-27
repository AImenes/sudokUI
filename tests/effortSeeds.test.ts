// The independent numbers New will use offline must keep matching both engines.
import { expect, it } from 'vitest';
import seeds from '../src/content/effortSeeds.json';
import dailies from '../src/content/dailies.json';
import advent from '../src/content/advent.json';
import { LOGO_COUNT, logoPuzzle } from '../src/content/logoPuzzles';
import { LEVELS } from '../src/engine/ratings';
import { gridToString, parseGrid } from '../src/engine/board';
import { solve } from '../src/engine/bruteForce';
import { publishedRating } from '../src/engine/published';
import { toEntry } from '../src/engine/worker';
import { report } from '../src/sudokuiRating';
import { fixedForm } from '../src/sudokuiRating/fixedForm';
import { creditFor, NO_HELP } from '../src/personalRating/credit';

it.each(seeds)('reserve board $rating ($entry.level $entry.score) has one solution, passes the filters and retains both ratings', ({ rating, estimate, form, entry }) => {
  const { puzzle } = entry;
  const { answer, fixedForm, parts } = report(puzzle);
  expect(answer, puzzle).toMatchObject({ status: 'rated', rating, estimate });
  expect(fixedForm, puzzle).toBe(form);
  expect(creditFor(parts!, NO_HELP), puzzle).toBe(Math.min(3000, rating));
  const published = publishedRating(puzzle)!;
  expect(toEntry({ puzzle, rating: published }), puzzle).toEqual(entry);
  expect(entry.fit, puzzle).toBe(true);
});

it('has no repeats, or copies of daily, Advent or S boards, even turned or relabelled', () => {
  const forms = new Set(seeds.map((s) => s.form));
  expect(forms.size).toBe(seeds.length);
  const collection = LEVELS.flatMap((level) => Array.from({ length: LOGO_COUNT }, (_, i) => logoPuzzle(level, i)));
  for (const { puzzle } of [...dailies, ...advent, ...collection]) {
    const solution = gridToString(solve(parseGrid(puzzle)!)!);
    expect(forms.has(fixedForm(puzzle, solution)), puzzle).toBe(false);
  }
});
