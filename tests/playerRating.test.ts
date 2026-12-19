/**
 * The rating is the puzzle's, the same for every player (the owner's
 * decisions of 18 and 19 December 2026, docs/hodoku-rater.md): the
 * uniqueness setting changes the hints and the credit of a move, not the
 * figure, nor which puzzles a player is given. The Washington Post puzzle of
 * November 2026 rates Unfair 1322.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { serve, WorkerResponse, PoolEntry, toEntry } from '../src/engine/worker';
import { publishedRating, hodokuFigure } from '../src/engine/published';
import { pickOf } from '../src/engine/ratings';
import { shownRating, withoutUniqueness, GameInfo } from '../src/state/gameStore';
import { filePoolEntries, takePoolEntry, poolSize, levelKey } from '../src/state/pools';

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

describe('the same puzzles for every player', () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k)
    };
  });

  it('an entry carries one rating, and a level request has no setting to pass', () => {
    const r = publishedRating(WAPO)!;
    expect(Object.keys(toEntry({ puzzle: WAPO, rating: r })).sort()).toEqual(['fit', 'level', 'puzzle', 'score', 'techs']);
    const pick = pickOf(r.level, r.score);
    // served as an isomorph, rated afresh: HoDoKu's path, and so its score,
    // can change under an isomorphism (this one's isomorphs rate 1946 to
    // 3386, a Nightmare in about half of them); the pick holds or the next
    // seed is tried
    const entry = answer(run({ id: 1, kind: 'level', level: pick, urgent: true, seeds: Array(16).fill(WAPO), maxAttempts: 0 }));
    expect(hodokuFigure(entry.puzzle)).toEqual({ level: entry.level, score: entry.score });
    expect(pickOf(entry.level, entry.score)).toBe(pick);
  }, 120_000);

  it('a level has one pool, which a puzzle leaves once played', () => {
    const p = (n: number) => WAPO.slice(0, 80) + String(n % 10);
    filePoolEntries([
      { puzzle: p(1), score: 1322, level: 'Unfair', techs: [], fit: true },
      { puzzle: p(3), score: 900, level: 'Hard', techs: [], fit: true }
    ]);
    expect(poolSize(levelKey('Hard'))).toBe(1);
    expect(poolSize(levelKey('Unfair'))).toBe(1);
    expect(takePoolEntry(levelKey('Hard'))?.puzzle).toBe(p(3));
    expect(poolSize(levelKey('Hard'))).toBe(0);
  });
});
