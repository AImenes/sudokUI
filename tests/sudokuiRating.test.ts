/**
 * The sudokUI rating engine (src/sudokuiRating/) against its definition
 * (docs/sudokui-rating-definition.md): every puzzle printed there, a file of
 * puzzles with every intermediate figure, the answers for grids that get no
 * number, and the promises the definition makes.
 *
 * tests/fixtures/sudokui-rating-1.0.json was made by the program the
 * definition was written with, not by this engine, so the two check each
 * other. Never make it again from src/sudokuiRating/.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { answer, report, pointsFor, roundPoints, VERSION } from '../src/sudokuiRating';
import { fixedForm, inFixedForm } from '../src/sudokuiRating/fixedForm';
import { luck } from '../src/sudokuiRating/solvers';
import { solutionsOf } from '../src/sudokuiRating/solutions';

const WORKED = '..6.....3.5.4...7..7.2...61.3.81.6..5.......7..8.59.4.12...4.8..4...8.3.6.....1..';
const ESCARGOT = '1....7.9..3..2...8..96..5....53..9...1..8...26....4...3......1..4......7..7...3..';

interface Row {
  puzzle: string;
  fixedForm: string;
  rating: number;
  work: number;
  digits: number;
  rounds: number;
  wall: number;
  numberOfRounds: number;
  highestRung: number | 'none';
  estimate: boolean;
  parts: Record<string, number>;
}
const file: { version: string; puzzles: (Row & { status?: string })[] } = JSON.parse(
  readFileSync('tests/fixtures/sudokui-rating-1.0.json', 'utf8')
);
/** its rated puzzles: a row with a status has no figures */
const fixture: { version: string; puzzles: Row[] } = { ...file, puzzles: file.puzzles.filter((p) => !p.status) };

/** a repeatable stream of numbers from 0 up to 1 */
function numbers(seed: number) {
  let s = seed;
  return () => {
    s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff;
    return s / 0x80000000;
  };
}

function shuffled<T>(list: T[], next: () => number): T[] {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** another version of the same puzzle: turned perhaps, lines swapped, digits renamed */
function disguised(puzzle: string, next: () => number): string {
  const lines = () => shuffled([0, 1, 2], next).flatMap((band) => shuffled([0, 1, 2], next).map((i) => 3 * band + i));
  const rows = lines();
  const columns = lines();
  const names = shuffled([...'123456789'], next);
  const turned = next() < 0.5;
  return rows
    .flatMap((r) => columns.map((c) => puzzle[turned ? c * 9 + r : r * 9 + c]))
    .map((sign) => (sign === '.' || sign === '0' ? '.' : names[Number(sign) - 1]))
    .join('');
}

describe('the puzzles printed in the definition', () => {
  const text = readFileSync('docs/sudokui-rating-definition.md', 'utf8');
  const rows = text
    .slice(text.indexOf('## 12.'))
    .split('\n')
    .map((line) => ({ grid: line.match(/^\|.*`([0-9.]{81})`/)?.[1], cells: line.split('|').slice(1, -1).map((c) => c.trim()) }))
    .filter((row): row is { grid: string; cells: string[] } => !!row.grid);

  it('are all here', () => {
    expect(rows.length).toBe(28);
  });

  it('get exactly the figures printed beside them', () => {
    const got = rows.map(({ grid, cells }) => {
      const a = answer(grid);
      if (a.status !== 'rated') return [cells[0], a.status === 'beyond' ? 'beyond this rating' : `\`${a.status}\``];
      const rating = a.rating.toLocaleString('en-GB');
      if (cells.length === 8) {
        return [cells[0], a.digits, a.rounds, a.wall, a.numberOfRounds, a.highestRung, a.work, rating].map(String);
      }
      return [cells[0], cells[1], rating];
    });
    expect(got).toEqual(rows.map(({ cells }) => cells.filter((cell) => cell !== '')));
  });
});

describe('the conformance file', () => {
  it('holds puzzles for every rung, and one beyond the rating, in this version', () => {
    expect(fixture.version).toBe(VERSION);
    expect(new Set(fixture.puzzles.map((p) => p.highestRung))).toEqual(new Set(['none', 0, 1, 2, 3, 4]));
    const unrated = file.puzzles.filter((p) => p.status);
    expect(unrated.map((p) => p.status)).toEqual(['beyond']);
    for (const { puzzle, status } of unrated) expect(answer(puzzle)).toEqual({ version: '1.0', status });
    expect(fixture.puzzles.length).toBeGreaterThan(100);
  });

  it('gets the same figures from the engine, every one of them', () => {
    for (const { puzzle, fixedForm, parts, ...figures } of fixture.puzzles) {
      expect(report(puzzle)).toEqual({ answer: { version: '1.0', status: 'rated', ...figures }, fixedForm, parts });
    }
  });
});

describe('the answer', () => {
  const status = (text: string) => answer(text).status;

  it('says invalid for anything but 81 signs from 0 to 9 and the dot, and trims nothing', () => {
    expect(status('')).toBe('invalid');
    expect(status(WORKED.slice(1))).toBe('invalid');
    expect(status(WORKED + '.')).toBe('invalid');
    expect(status(WORKED + '\n')).toBe('invalid');
    expect(status(' ' + WORKED.slice(1))).toBe('invalid');
    expect(status(WORKED.replace('6', '٦'))).toBe('invalid');
    expect(status(WORKED.replace('.', 'x'))).toBe('invalid');
  });

  it('says invalid when a digit stands twice in a row, column or box, in a full grid too', () => {
    const full = solutionsOf(WORKED)[0];
    expect(status('11' + '.'.repeat(79))).toBe('invalid');
    expect(status('1........1' + '.'.repeat(71))).toBe('invalid');
    expect(status('1.........1' + '.'.repeat(70))).toBe('invalid');
    expect(status(full)).toBe('solved');
    expect(status(full[1] + full.slice(1))).toBe('invalid');
  });

  it('tells no solution from several, and gives neither a number', () => {
    expect(answer('.'.repeat(81))).toEqual({ version: '1.0', status: 'several-solutions' });
    // the digit 9 has no place left in the first row
    expect(answer('12345678.' + '........9' + '.'.repeat(63))).toEqual({ version: '1.0', status: 'no-solution' });
  });

  it('reads a zero as an open cell', () => {
    expect(answer(WORKED.replace(/\./g, '0'))).toEqual(answer(WORKED));
  });

  it('gives a puzzle beyond this version no number, but its fixed form', () => {
    const beyond = report('57....9..........8.1.........168..4......28.9..2.9416.....2.....6.9.82.4...41.6..');
    expect(beyond.answer).toEqual({ version: '1.0', status: 'beyond' });
    expect(beyond.parts).toBeNull();
    expect(beyond.fixedForm).toMatch(/^[0-9]{81}$/);
  });
});

describe('the estimate', () => {
  it('stands for any trial, and for any rating from 2700', () => {
    for (const p of fixture.puzzles) {
      const trial = p.highestRung === 3 || p.highestRung === 4;
      expect(p.estimate).toBe(trial || p.rating >= 2700);
    }
    const below = fixture.puzzles.filter((p) => p.highestRung === 3 && p.rating < 2700);
    expect(below.length).toBeGreaterThan(0);
    // two puzzles that need no trial, one on each side of the limit
    const over = answer('..1....8..7...4..164......5.94.6.3.........5...2.3....52......8.....3.2....5.79..');
    const under = answer(fixture.puzzles.filter((p) => p.highestRung === 2 && p.rating < 2700)[0].puzzle);
    expect(over).toMatchObject({ rating: 2710, highestRung: 2, estimate: true });
    expect(under).toMatchObject({ highestRung: 2, estimate: false });
  });
});

describe('what the definition promises', () => {
  it('a turned, reordered or relabelled puzzle has the same answer in every figure', () => {
    const next = numbers(20261224);
    const some = [WORKED, ESCARGOT, ...fixture.puzzles.filter((_, i) => i % 12 === 0).map((p) => p.puzzle)];
    for (const puzzle of some) {
      const first = report(puzzle);
      for (let k = 0; k < 2; k++) expect(report(disguised(puzzle, next))).toEqual(first);
    }
  });

  it('the way to a puzzle’s fixed form is told: every given stands where it says, under the digit it says', () => {
    const next = numbers(3);
    // (the last one is itself again after a half turn with its digits renamed: it has more than one way)
    const halfTurn = '.......8.4...89..3..91..45....56..91..7...2..89..34....45..89..6..91...5.1.......';
    expect([...halfTurn].reverse().map((sign) => ('.9'.includes(sign) ? sign : `${9 - Number(sign)}`)).join('')).toBe(halfTurn);
    for (const { puzzle } of [...fixture.puzzles.filter((p, i) => i % 12 === 0 && p.fixedForm), { puzzle: WORKED }, { puzzle: halfTurn }]) {
      for (const shape of [puzzle, disguised(puzzle, next)]) {
        const solution = solutionsOf(shape)[0];
        const { form, cell, digit } = inFixedForm(shape, solution);
        expect(form).toBe(fixedForm(shape, solution));
        const cells = Array.from({ length: 81 }, (_, c) => c);
        expect(new Set(cells.map(cell)).size).toBe(81);
        expect(new Set([1, 2, 3, 4, 5, 6, 7, 8, 9].map(digit)).size).toBe(9);
        for (const c of cells) expect(form[cell(c)]).toBe(shape[c] === '.' ? '0' : `${digit(Number(shape[c]))}`);
        // two cells that see each other do so there too
        const house = (c: number) => [Math.floor(c / 9), c % 9, Math.floor(c / 27) * 3 + Math.floor((c % 9) / 3)];
        const see = (a: number, b: number) => house(a).some((h, i) => h === house(b)[i]);
        for (const a of cells) for (const b of [0, 13, 40, 77]) expect(see(cell(a), cell(b))).toBe(see(a, b));
      }
    }
  });

  it('one more correct given never raises a puzzle that only needs digits placed', () => {
    const next = numbers(7);
    const digitsOnly = fixture.puzzles.filter((p) => p.highestRung === 'none').slice(0, 12);
    expect(digitsOnly.length).toBe(12);
    for (const { puzzle, rating, digits } of digitsOnly) {
      const solution = solutionsOf(puzzle)[0];
      const open = shuffled([...puzzle].flatMap((sign, cell) => (sign === '.' ? [cell] : [])), next);
      let grid = puzzle;
      let before = { rating, digits };
      for (const cell of open.slice(0, 6)) {
        grid = grid.slice(0, cell) + solution[cell] + grid.slice(cell + 1);
        const after = answer(grid);
        if (after.status !== 'rated') throw new Error(after.status);
        expect(after.digits).toBeLessThanOrEqual(before.digits);
        expect(after.rating).toBeLessThanOrEqual(before.rating);
        before = after;
      }
    }
  });

  it('the parts add up to the work, and the work gives the rating', () => {
    for (const { puzzle } of fixture.puzzles) {
      const { answer: a, parts } = report(puzzle);
      if (a.status !== 'rated' || !parts) throw new Error(a.status);
      expect(parts.simple + parts.hard).toBe(a.rounds + a.wall);
      expect(parts.simpleRounds + parts.hardRounds).toBe(a.numberOfRounds);
      expect(Math.floor((a.digits + a.rounds + a.wall + 500) / 1000)).toBe(a.work);
      expect(roundPoints(pointsFor(a.work))).toBe(a.rating);
    }
  });

  it('the luck table is the one in section 5', () => {
    expect([luck[100], luck[99], luck[50], luck[1], luck[0]]).toEqual([29702, 59702, 2094198, 12591800, 15591800]);
    expect(luck.reduce((sum, looks) => sum + looks, 0)).toBe(302997922);
  });
});

describe('the engine stands on its own', () => {
  const files = readdirSync('src/sudokuiRating').filter((f) => f.endsWith('.ts'));

  it('imports nothing from outside its folder', () => {
    for (const file of files) {
      const code = readFileSync(join('src/sudokuiRating', file), 'utf8');
      for (const [, from] of code.matchAll(/from '([^']+)'/g)) expect(`${file}: ${from}`).toMatch(/: \.\/[a-zA-Z]+$/);
      expect(code).not.toMatch(/Math\.random|Date\b|performance|fetch\(|localStorage/);
    }
  });
});
