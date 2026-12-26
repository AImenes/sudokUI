// Puzzles, and copies written by hand. Nothing here opens a browser.
// The solver, the rating and the text of a line are read from the source of
// this checkout; the build under test is only ever a dist folder. (Node reads
// the .ts files itself, from 22.18 on.)
import fs from 'node:fs';
import path from 'node:path';
import { registerHooks } from 'node:module';

const HERE = path.dirname(new URL(import.meta.url).pathname);
export const SOURCE = path.resolve(process.env.LAB_SOURCE || path.join(HERE, '../..'));

// the source imports './board' and means './board.ts'
registerHooks({
  resolve(spec, ctx, next) {
    if (spec.startsWith('.') && ctx.parentURL?.includes('/src/') && !/\.(ts|json)$/.test(spec)) {
      for (const end of ['.ts', '/index.ts']) {
        try {
          return next(spec + end, ctx);
        } catch {
          /* the other ending */
        }
      }
    }
    return next(spec, ctx);
  }
});
const { solutionsOf } = await import(`${SOURCE}/src/sudokuiRating/solutions.ts`);
export const { report } = await import(`${SOURCE}/src/sudokuiRating/rate.ts`);
export const { lineText, readLine } = await import(`${SOURCE}/src/personalRating/history.ts`);

const dailies = JSON.parse(fs.readFileSync(`${SOURCE}/src/content/dailies.json`, 'utf8'));
export const TODAY = '2026-12-25';
/** the number of a day's daily: 1 is 7 October 2026 */
export const numberOf = (date) => dailies.findIndex((d) => d.date === date) + 1;
export const dailyOf = (date) => dailies[numberOf(date) - 1].puzzle;

export const solve = (puzzle) => {
  const all = solutionsOf(puzzle);
  if (all.length !== 1) throw new Error(`the lab made a puzzle with ${all.length} solutions: ${puzzle}`);
  return all[0];
};
export const fixedFormOf = (puzzle) => report(puzzle).fixedForm;

/**
 * Easy grid number n: the solution of a published daily with a few cells
 * open, one in each row, column and box. Each n is another puzzle. (From the
 * 21st daily on, so that none is a copy of the full puzzles below.)
 */
const OPEN = [0, 11, 23, 28, 39, 50, 64, 69, 80];
export function easy(n, cells = 5 + (n % 5)) {
  const solution = solve(dailies[20 + n].puzzle);
  const open = OPEN.slice(0, cells);
  return [...solution].map((d, i) => (open.includes(i) ? '.' : d)).join('');
}

/** an S puzzle, one of the app's own collection: its givens stand where the opening puzzle's do */
const { FIRST_PUZZLE } = await import(`${SOURCE}/src/content/firstPuzzle.ts`);
const collection = JSON.parse(fs.readFileSync(`${SOURCE}/src/content/logoPuzzles.json`, 'utf8'));
export function sPuzzle(level, index) {
  const digits = [...collection[level][index][0]];
  return FIRST_PUZZLE.puzzle.replace(/[1-9]/g, () => digits.shift());
}

/** five full puzzles, rated 1510 to 2060: the first five dailies */
export const GRADED = dailies.slice(0, 5).map(({ puzzle }) => report(puzzle));
/** an ordinary puzzle for a board that is only to stand there */
export const WORKED = '..6.....3.5.4...7..7.2...61.3.81.6..5.......7..8.59.4.12...4.8..4...8.3.6.....1..';

/** many different puzzles in their fixed form: a graded one with some more digits given. For notes only */
export function manyForms(count, from = 0) {
  const forms = [];
  for (let n = from; n < from + count; n++) {
    const { fixedForm } = GRADED[n % 5];
    const solution = solve(fixedForm);
    const cells = [...fixedForm];
    const open = cells.flatMap((d, i) => (d === '0' ? [i] : []));
    for (let j = 0; j < 14; j++) if (Math.floor(n / 5) & (1 << j)) cells[open[j]] = solution[open[j]];
    forms.push(cells.join(''));
  }
  return forms;
}

// ---- a copy by hand, in the documented format (docs/sudokui-rating-app.md, section 5)

export const copyFile = (fields = {}) => ({
  kind: 'sudokUI history', format: 1, app: 'https://sudokui.app', made: TODAY, engine: '1.0',
  title: null, finished: [], helped: [], counts: [], bests: {}, s: {}, daily: [], doors: [], helpedDaily: [], ...fields
});
/** help on an unfinished puzzle: digits simple hard marks checks shown noCredit */
export const noteText = (form, { digits = 0, marks = 1, noCredit = 0 } = {}) => `${form} ${digits} 0 0 ${marks} 0 0 ${noCredit}`;
/** the same as the rating's save has it */
export const NOTE = { digits: 0, simple: 0, hard: 0, marks: true, checks: 0, shown: false, seen: {} };

/** the five graded puzzles as finished ones, with marks written by the app or without help */
export const gradedLines = (letter, day, help) =>
  GRADED.map(({ fixedForm: puzzle, parts }, i) =>
    lineText({
      id: `${letter}${10000000000 + i}`, puzzle, day, no: i + 1, alone: !help, parts,
      ...(help ? { help: { digits: 0, simple: 0, hard: 0, marks: true, checks: 0, shown: false } } : {})
    }));

/** five solves with everything a copy can hold beside them: a title, help, dailies, a door, an S result, daily help */
export const FIVE = copyFile({
  title: 5,
  finished: gradedLines('f', '2026-12-21', false),
  helped: [noteText(fixedFormOf(WORKED))],
  counts: ['fivesolves01 Hard.alone=5 Hard.ms=1500000 Hard.solved=5 Hard.timed=5 X_WING.hint=1 X_WING.own=5'],
  bests: { Hard: [137800, 0] },
  s: { 's1-Hard-9': 123100 },
  daily: ['2026-12-20', '2026-12-21'],
  doors: ['2026-3'],
  helpedDaily: [numberOf('2026-12-19')]
});

// ---- one puzzle, turned about

/** digits renamed, a quarter turn, a mirror, and rows, columns and bands shuffled: each says where a cell goes and what a digit becomes */
const same = { cell: (i) => i, digit: (d) => d };
const at = (r, c) => r * 9 + c;
export const TURNS = {
  unchanged: same,
  renamed: { ...same, digit: (d) => (d % 9) + 1 },
  'a quarter turn': { ...same, cell: (i) => at(i % 9, 8 - Math.floor(i / 9)) },
  mirrored: { ...same, cell: (i) => at(Math.floor(i / 9), 8 - (i % 9)) },
  shuffled: {
    ...same,
    cell: (i) => {
      const rows = [4, 3, 5, 8, 6, 7, 1, 2, 0]; // where row r goes: within its band, and the bands moved
      const columns = [2, 0, 1, 3, 5, 4, 7, 8, 6];
      return at(rows[Math.floor(i / 9)], columns[i % 9]);
    }
  }
};
export function turned(puzzle, { cell, digit }) {
  const out = Array(81).fill('.');
  [...puzzle].forEach((d, i) => (out[cell(i)] = /[1-9]/.test(d) ? String(digit(Number(d))) : '.'));
  return out.join('');
}

const HOUSES = Array.from({ length: 9 }, (_, n) => [
  Array.from({ length: 9 }, (_, k) => at(n, k)),
  Array.from({ length: 9 }, (_, k) => at(k, n)),
  Array.from({ length: 9 }, (_, k) => at(3 * Math.floor(n / 3) + Math.floor(k / 3), 3 * (n % 3) + (k % 3)))
]).flat();
/** every single there is on the board at first: "cell digit", each once */
export function singles(puzzle) {
  const value = [...puzzle].map((d) => Number(d) || 0);
  const seen = (i) => new Set(HOUSES.filter((h) => h.includes(i)).flat().map((j) => value[j]));
  const can = value.map((v, i) => (v ? [] : [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !seen(i).has(d))));
  const found = new Set();
  can.forEach((list, i) => list.length === 1 && found.add(`${i} ${list[0]}`));
  for (const house of HOUSES) for (let d = 1; d <= 9; d++) {
    const places = house.filter((i) => can[i].includes(d));
    if (places.length === 1) found.add(`${places[0]} ${d}`);
  }
  return [...found];
}
/** a puzzle whose first step is forced: there is one single on the board and no other, so every form of it gives the same hint */
export const FORCED = '.........3....12...2....34....8.67.1.......9....5.7...2..3..98.43...2.6.75.9.....';
