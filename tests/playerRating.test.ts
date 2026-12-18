/**
 * The rating is the puzzle's, the same for every player (the owner's
 * decision of 18 December 2026, docs/hodoku-comparison-2026-12.md): the
 * uniqueness setting changes the hints and the credit of a move, not the
 * figure. A player who does not use uniqueness is given, for a level, only
 * puzzles of that level with the uniqueness techniques and without them
 * alike, so the level shown holds for hints that never use them. The
 * Washington Post puzzle of November 2026 rates Unfair 1322 with uniqueness
 * and Extreme 2222 without.
 */
import { describe, it, expect, beforeEach, afterEach, vi, onTestFinished } from 'vitest';
import { serve, WorkerResponse, PoolEntry, toEntry } from '../src/engine/worker';
import { ratePuzzle } from '../src/engine/humanSolver';
import { NO_UNIQUENESS_ORDER, inPick } from '../src/engine/ratings';
import { shownRating, withoutUniqueness, GameInfo } from '../src/state/gameStore';
import { useSettings } from '../src/state/settings';
import { filePoolEntries, takePoolEntry, poolSize, levelKey, plainLevelKey, levelPoolKey } from '../src/state/pools';

const WAPO = '.4......1...7.5...9...3.........15.6.....2..8.79......4.2....3...53..8...9..4...7';

/** run a request to the end, slices back to back */
function run(req: Parameters<typeof serve>[0]) {
  const out: WorkerResponse[] = [];
  const queue: (() => void)[] = [];
  serve(req, (m) => out.push(m), (next) => queue.push(next), () => false);
  while (queue.length) queue.shift()!();
  return out;
}
const answer = (out: WorkerResponse[]): PoolEntry => {
  const done = out.filter((m) => m.type === 'done') as Extract<WorkerResponse, { type: 'done' }>[];
  expect(done).toHaveLength(1);
  return done[0].entry;
};

const info = (extra: Partial<GameInfo> = {}): GameInfo => ({
  puzzle: WAPO,
  solution: '',
  score: 1322,
  level: 'Unfair',
  practiceTech: null,
  ...extra
});

describe('the rating a game shows', () => {
  it("is the puzzle's for every player: a daily's, a door's and a practice's too", () => {
    expect(shownRating(info())).toEqual({ score: 1322, level: 'Unfair' });
    expect(shownRating(info({ dailyKey: '2026-11-25' }))).toEqual({ score: 1322, level: 'Unfair' });
    expect(shownRating(info({ adventYear: 2026, adventDoor: 3 }))).toEqual({ score: 1322, level: 'Unfair' });
    expect(shownRating(info({ practiceTech: 'X_CHAIN' }))).toEqual({ score: 1322, level: 'Unfair' });
  });

  it('a player who does not use uniqueness is credited without it, but in a practice of a uniqueness technique', () => {
    expect(withoutUniqueness(info(), false)).toBe(true);
    expect(withoutUniqueness(info(), true)).toBe(false);
    expect(withoutUniqueness(info({ practiceTech: 'X_CHAIN' }), false)).toBe(true);
    expect(withoutUniqueness(info({ practiceTech: 'UNIQUENESS_3' }), false)).toBe(false);
  });
});

describe("an entry's rating without uniqueness", () => {
  it("gives an entry its rating without uniqueness: its own where the path takes no uniqueness step, the one worked out where it does", () => {
    const r = ratePuzzle(WAPO)!;
    expect(toEntry({ puzzle: WAPO, rating: r }).plain).toBeUndefined();
    const without = ratePuzzle(WAPO, NO_UNIQUENESS_ORDER)!;
    expect(toEntry({ puzzle: WAPO, rating: r }, without).plain).toEqual({ score: 2222, level: 'Extreme', fit: expect.any(Boolean) });
    const easy = ratePuzzle('9.5.1...84....8..7...4...2..9.14...2..23.98..1...87.5..8...4...3..9....67...2.4.3')!;
    expect(toEntry({ puzzle: '9.5.1...84....8..7...4...2..9.14...2..23.98..1...87.5..8...4...3..9....67...2.4.3', rating: easy }).plain).toEqual({
      score: easy.score,
      level: easy.level,
      fit: true
    });
  });
});

describe('a level for a player who does not use uniqueness', () => {
  it('is served from a seed only where its level is the same with uniqueness and without it', { timeout: 120_000 }, () => {
    // the Washington Post puzzle as a seed: Unfair with uniqueness, Extreme without.
    // The worker serves a seed in a random disguise (transformPuzzle), and the
    // solver's path, so the rating, can change with the disguise. Pinned to one
    // disguise (every random draw 0), which rates Unfair with uniqueness and
    // Extreme without, so the test does not depend on luck.
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    onTestFinished(() => random.mockRestore());
    const unfair = answer(run({ id: 1, kind: 'level', level: 'Unfair', urgent: true, seeds: [WAPO], maxAttempts: 0 }));
    expect(unfair.level).toBe('Unfair');
    // for a player without uniqueness it is neither: Unfair on the top bar, Extreme as their hints play it
    for (const level of ['Unfair', 'Extreme'] as const) {
      const failed = run({ id: 2, kind: 'level', level, urgent: true, seeds: [WAPO], maxAttempts: 0, noUniqueness: true });
      expect(failed.filter((m) => m.type === 'done'), level).toEqual([]);
    }
    // a seed of one level both ways is served, its two ratings carried
    const easy = '9.5.1...84....8..7...4...2..9.14...2..23.98..1...87.5..8...4...3..9....67...2.4.3';
    const level = ratePuzzle(easy)!.level;
    const entry = answer(run({ id: 3, kind: 'level', level, urgent: true, seeds: [easy], maxAttempts: 0, noUniqueness: true }));
    expect([entry.level, entry.plain!.level]).toEqual([level, level]);
    expect({ score: entry.score, level: entry.level }).toEqual((({ score, level }) => ({ score, level }))(ratePuzzle(entry.puzzle)!));
  });

  it('is generated so that the level holds both ways, the rating without uniqueness carried beside it', { timeout: 120_000 }, () => {
    for (const level of ['Hard', 'Unfair'] as const) {
      const out = run({ id: 4, kind: 'level', level, urgent: true, maxAttempts: 4000, noUniqueness: true });
      const entry = answer(out);
      const without = ratePuzzle(entry.puzzle, NO_UNIQUENESS_ORDER)!;
      expect(inPick(level, without.level, without.score), entry.puzzle).toBe(true);
      expect(inPick(level, entry.level, entry.score), entry.puzzle).toBe(true);
      expect(entry.plain).toEqual({ score: without.score, level: without.level, fit: true });
      expect(entry.score).toBe(ratePuzzle(entry.puzzle)!.score);
      // a waiting player's candidates, rated without uniqueness only, are not pooled
      expect(out.some((m) => m.type === 'candidates')).toBe(false);
    }
  });

  it('a background top-up rates every candidate both ways where its path takes a uniqueness step', { timeout: 120_000 }, () => {
    // a Nightmare is rare enough that most of the attempts are pooled as candidates.
    // The puzzles are drawn at random, and a Nightmare met in the first few
    // attempts ends the run early, so the draws are pinned to one sequence
    // (mulberry32, seed 7) and the test does not depend on luck.
    let state = 7;
    const random = vi.spyOn(Math, 'random').mockImplementation(() => {
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    });
    onTestFinished(() => random.mockRestore());
    const out = run({ id: 5, kind: 'level', level: 'Nightmare', maxAttempts: 30, noUniqueness: true });
    const entries = out.flatMap((m) => (m.type === 'candidates' ? m.entries : m.type === 'done' ? [m.entry] : []));
    expect(entries.length).toBeGreaterThan(5);
    for (const e of entries.slice(0, 40)) {
      const without = ratePuzzle(e.puzzle, NO_UNIQUENESS_ORDER)!;
      expect(e.plain, e.puzzle).toEqual({ score: without.score, level: without.level, fit: expect.any(Boolean) });
    }
  });
});

describe('the pools by the setting', () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k)
    };
  });
  afterEach(() => useSettings.getState().set({ useUniqueness: true }));

  it('file a puzzle under a level for a player without uniqueness only where its level is the same both ways, and take it out of every pool', () => {
    const p = (n: number) => WAPO.slice(0, 80) + String(n % 10);
    filePoolEntries([
      { puzzle: p(1), score: 1322, level: 'Unfair', techs: [], fit: true, plain: { score: 2222, level: 'Extreme', fit: true } },
      { puzzle: p(2), score: 1100, level: 'Hard', techs: [], fit: true },
      { puzzle: p(3), score: 900, level: 'Hard', techs: [], fit: true, plain: { score: 1000, level: 'Hard', fit: true } }
    ]);
    expect(poolSize(levelKey('Unfair'))).toBe(1);
    expect(poolSize(levelKey('Hard'))).toBe(2);
    // Unfair on the top bar but Extreme without uniqueness: no level's for such a player
    expect(poolSize(plainLevelKey('Extreme'))).toBe(0);
    expect(poolSize(plainLevelKey('Unfair'))).toBe(0);
    // with no rating without uniqueness, a puzzle is never served by level to such a player
    expect(poolSize(plainLevelKey('Hard'))).toBe(1);
    expect(levelPoolKey('Hard', false)).toBe(plainLevelKey('Hard'));
    expect(levelPoolKey('Hard', true)).toBe(levelKey('Hard'));
    expect(takePoolEntry(levelPoolKey('Hard', false))?.puzzle).toBe(p(3));
    expect(poolSize(levelKey('Hard'))).toBe(1);
  });
});
