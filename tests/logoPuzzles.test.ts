import { afterEach, expect, it, vi } from 'vitest';
import { FIRST_PUZZLE } from '../src/content/firstPuzzle';
import { LOGO_COUNT, logoNumber, logoPuzzle, numberedLogoPuzzle } from '../src/content/logoPuzzles';
import puzzles from '../src/content/logoPuzzles.json';
import { parseGrid } from '../src/engine/board';
import { countSolutions } from '../src/engine/bruteForce';
import { fitForLevel } from '../src/engine/generator';
import { publishedRating } from '../src/engine/published';
import { LEVELS } from '../src/engine/ratings';
import { drawsMarked, logoDrawKey, markDraws, takeLogoPuzzle } from '../src/state/logoPuzzles';

function signature(grid: string) {
  const order = [...new Set(grid)];
  return grid.replace(/[1-9]/g, (d) => String(order.indexOf(d)));
}

it('uses the printed S throughout, without duplicates, digit relabellings or half-turns', () => {
  expect(LOGO_COUNT).toBe(50);
  expect(logoPuzzle('Easy', 0)).toEqual(FIRST_PUZZLE);
  const seen = new Set<string>();
  for (const level of LEVELS) {
    expect(puzzles[level]).toHaveLength(LOGO_COUNT);
    puzzles[level].forEach(([digits], i) => {
      expect(digits).toMatch(/^[1-9]{30}$/);
      const { puzzle } = logoPuzzle(level, i);
      expect(puzzle.replace(/[1-9]/g, '#')).toBe(FIRST_PUZZLE.puzzle.replace(/[1-9]/g, '#'));
      const key = signature(puzzle);
      expect(seen.has(key)).toBe(false);
      seen.add(key);
      seen.add(signature([...puzzle].reverse().join('')));
    });
  }
});

it.each(LEVELS)('every %s S has one solution and its advertised level and score', (level) => {
  for (let i = 0; i < LOGO_COUNT; i++) {
    const { puzzle, score } = logoPuzzle(level, i);
    expect(countSolutions(parseGrid(puzzle)!, 2), puzzle).toBe(1);
    const rating = publishedRating(puzzle);
    expect(rating, puzzle).toMatchObject({ level, score });
    expect(fitForLevel(puzzle, rating!), puzzle).toBe(true);
  }
}, 120_000);

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('draws randomly without replacement, keeps levels separate, and avoids a repeat across rounds', () => {
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k), setItem: (k: string, v: string) => store.set(k, v) });
  vi.spyOn(Math, 'random').mockReturnValue(0.9999);
  expect(takeLogoPuzzle('Easy')).toEqual(logoPuzzle('Easy', 49));
  expect(takeLogoPuzzle('Hard')).toEqual(logoPuzzle('Hard', 49));
  const rest = Array.from({ length: 49 }, () => takeLogoPuzzle('Easy').puzzle);
  expect(new Set(rest).size).toBe(49);
  expect(rest).not.toContain(logoPuzzle('Easy', 49).puzzle);
  vi.mocked(Math.random).mockReturnValue(0);
  expect(takeLogoPuzzle('Easy').puzzle).not.toBe(rest.at(-1));
  expect(new Set(Array.from({ length: 49 }, () => takeLogoPuzzle('Hard').puzzle)).size).toBe(49);
});

it('tolerates corrupt history, avoids a shared board, and deals even if storage is blocked', () => {
  vi.spyOn(Math, 'random').mockReturnValue(0);
  vi.stubGlobal('localStorage', {
    getItem: () => '[0,0,999]',
    setItem: () => { throw Error('Quota exceeded'); }
  });
  expect(takeLogoPuzzle('Medium', logoPuzzle('Medium', 0).puzzle)).toEqual(logoPuzzle('Medium', 1));
  expect(takeLogoPuzzle('Medium')).toEqual(logoPuzzle('Medium', 0));
  expect(takeLogoPuzzle('Medium')).toEqual(logoPuzzle('Medium', 2));
});

it('keeps permanent numbers in ascending order without changing the random draw indices', () => {
  expect(logoNumber('Easy', FIRST_PUZZLE.puzzle)).toBe(9);
  for (const level of LEVELS) {
    let score = 0;
    for (let number = 1; number <= LOGO_COUNT; number++) {
      const entry = numberedLogoPuzzle(level, number);
      expect(entry.score).toBeGreaterThanOrEqual(score);
      expect(logoNumber(level, entry.puzzle)).toBe(number);
      expect(logoNumber(level, entry.puzzle.split('').reverse().join(''))).toBeUndefined();
      score = entry.score;
    }
  }
});

it('marks the lists of what was dealt with a space, which stays when it deals and says nothing to a build that knows of none', () => {
  const store = new Map<string, string>([[logoDrawKey('Hard'), '[2,3,4]']]);
  const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
  vi.stubGlobal('localStorage', storage);
  expect(drawsMarked()).toBe(false);
  markDraws(storage);
  expect(drawsMarked()).toBe(true);
  expect(LEVELS.map((level) => JSON.parse(store.get(logoDrawKey(level))!))).toEqual([[], [], [2, 3, 4], [], []]);
  const was = [...store];
  markDraws(storage);
  expect([...store]).toEqual(was);
  vi.spyOn(Math, 'random').mockReturnValue(0);
  for (const level of LEVELS) takeLogoPuzzle(level);
  expect(JSON.parse(store.get(logoDrawKey('Hard'))!)).toEqual([2, 3, 4, 0]);
  expect(LEVELS.map((level) => store.get(logoDrawKey(level))!.endsWith('] '))).toEqual(LEVELS.map(() => true));
  // a build from before writes its lists without: one level's mark goes, the others stand
  store.set(logoDrawKey('Easy'), JSON.stringify([0, 1]));
  expect(drawsMarked()).toBe(true);
  for (const level of LEVELS) store.delete(logoDrawKey(level));
  store.set(logoDrawKey('Medium'), JSON.stringify([7]));
  expect(drawsMarked()).toBe(false);
});
