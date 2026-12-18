/**
 * The search behind New game's "Aim for a rating" (docs/new-game.md),
 * without a browser:
 *
 * - what hits an aim (src/engine/aim.ts): a puzzle of the level asked
 *   for, or of any, fit for its level, rated within ten of the aim, or
 *   within 2% of it above 500; the scale's end asks for that rating or
 *   any above it; a player who does
 *   not use uniqueness is served by the rating without it;
 * - which of two puzzles is the closest;
 * - the worker's loop (src/engine/worker.ts, serveAim) with a generator of
 *   the test's own: the answer once, as done, everything else pooled,
 *   each nearer puzzle reported as the closest so far;
 * - the pools looked in first (src/state/pools.ts), and the search as the
 *   menu runs it (src/state/aimSearch.ts) on a clock of the test's own:
 *   stopped by the player, by itself after a minute, by the menu closing.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import type { PoolEntry, WorkerResponse } from '../src/engine/worker';
import type { Rating } from '../src/engine/humanSolver';
import type { Level } from '../src/engine/ratings';

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k)
};

const { serveAim, toEntry } = await import('../src/engine/worker');
const { aimGap, gapOf, hitsAim, nearerOf, judged, aimWithin, AIM_WITHIN, AIM_WITHIN_PER_CENT, AIM_TOP } = await import('../src/engine/aim');
const { ratePuzzle } = await import('../src/engine/humanSolver');
const { filePoolEntries, nearestPooled, dropPooled, poolSize, levelKey, plainLevelKey, techKey } = await import('../src/state/pools');
const { searchAim, AIM_SEARCH_MS } = await import('../src/state/aimSearch');
type AimSearchState = import('../src/state/aimSearch').AimSearchState;
type Deps = import('../src/state/aimSearch').AimSearchDeps;

/** a puzzle's 81 characters, 24 clues: room enough for any level's hardest step */
const puzzle = (n: number) => ('123456789123456789123456' + String(n)).padEnd(81, '.');
const entry = (n: number, level: Level, score: number, more: Partial<PoolEntry> = {}): PoolEntry => ({ puzzle: puzzle(n), score, level, techs: [], fit: true, ...more });

describe('what hits an aim', () => {
  it('a rating within ten of it, either way, up to 500', () => {
    expect(AIM_WITHIN).toBe(10);
    const aim = { level: null, rating: 400 };
    expect(aimWithin(400)).toBe(10);
    expect(aimGap(aim, 400)).toBe(0);
    expect(aimGap(aim, 390)).toBe(10);
    expect(aimGap(aim, 412)).toBe(12);
    for (const [score, hit] of [[389, false], [390, true], [400, true], [410, true], [411, false]] as [number, boolean][]) {
      expect(hitsAim(aim, entry(1, 'Medium', score)), String(score)).toBe(hit);
    }
  });

  it('above 500 within 2% of it, either way: the window grows with the aim, and is never under ten', () => {
    expect(AIM_WITHIN_PER_CENT).toBe(2);
    // the two rules meet at 500
    expect((AIM_WITHIN * 100) / AIM_WITHIN_PER_CENT).toBe(500);
    for (const [rating, within] of [[200, 10], [490, 10], [500, 10], [540, 10], [550, 11], [700, 14], [890, 17], [1000, 20], [1570, 31], [1800, 36], [3000, 60], [3990, 79], [4000, 80]]) {
      expect(aimWithin(rating), String(rating)).toBe(within);
      // a rating within 2% of the aim, to the whole point, and no further
      expect(aimWithin(rating)).toBe(Math.max(10, Math.floor(rating / 50)));
    }
    let last = 0;
    for (let rating = 200; rating <= AIM_TOP; rating += 10) {
      expect(aimWithin(rating)).toBeGreaterThanOrEqual(last);
      last = aimWithin(rating);
    }
    const aim = { level: null, rating: 700 };
    for (const [score, hit] of [[684, false], [686, true], [690, true], [700, true], [714, true], [716, false]] as [number, boolean][]) {
      expect(hitsAim(aim, entry(1, 'Hard', score)), String(score)).toBe(hit);
    }
    const far = { level: 'Extreme' as Level, rating: 3000 };
    for (const [score, hit] of [[2938, false], [2940, true], [3060, true], [3062, false]] as [number, boolean][]) {
      expect(hitsAim(far, entry(1, 'Extreme', score)), String(score)).toBe(hit);
    }
  });

  it('of the level asked for, or of any with no level', () => {
    const hard = entry(1, 'Hard', 700);
    expect(hitsAim({ level: 'Hard', rating: 700 }, hard)).toBe(true);
    expect(hitsAim({ level: 'Medium', rating: 700 }, hard)).toBe(false);
    expect(gapOf({ level: 'Medium', rating: 700 }, hard)).toBeNull();
    expect(hitsAim({ level: null, rating: 700 }, hard)).toBe(true);
    expect(hitsAim({ level: null, rating: 700 }, entry(2, 'Medium', 704))).toBe(true);
  });

  it('fit for its level, as a level game must be: with a level and with none', () => {
    const unfit = entry(1, 'Hard', 700, { fit: false });
    expect(gapOf({ level: 'Hard', rating: 700 }, unfit)).toBeNull();
    expect(hitsAim({ level: null, rating: 700 }, unfit)).toBe(false);
    // an entry from before the mark was kept is fit
    expect(hitsAim({ level: 'Hard', rating: 700 }, { puzzle: puzzle(2), score: 700, level: 'Hard', techs: [] })).toBe(true);
  });

  it('the scale’s end asks for that rating or any above it', () => {
    const top = { level: 'Extreme' as Level, rating: AIM_TOP };
    expect(aimGap(top, 4000)).toBe(0);
    expect(aimGap(top, 9000)).toBe(0);
    expect(aimGap(top, 3990)).toBe(10);
    expect(aimGap(top, 3900)).toBe(100);
    expect(hitsAim(top, entry(1, 'Extreme', 7420))).toBe(true);
    // and, as any aim, for a rating within its window under it
    expect(hitsAim(top, entry(2, 'Extreme', 3990))).toBe(true);
    expect(hitsAim(top, entry(3, 'Extreme', 3920))).toBe(true);
    expect(hitsAim(top, entry(4, 'Extreme', 3918))).toBe(false);
    // under the end a rating above it is as far as it is
    expect(aimGap({ level: null, rating: 3990 }, 9000)).toBe(5010);
  });

  it("a player who does not use uniqueness is served by the puzzle's rating, only where its level is the same without the uniqueness techniques (the owner's decision of 18 December 2026)", () => {
    // Medium at 520 HoDoKu's way; Hard at 700 without the uniqueness techniques: no level's for such a player
    const e = entry(1, 'Medium', 520, { plain: { score: 700, level: 'Hard', fit: true } });
    expect(judged(e, false)).toEqual({ score: 520, level: 'Medium', fit: true });
    expect(judged(e, true)).toEqual({ score: 520, level: 'Medium', fit: false });
    expect(hitsAim({ level: 'Medium', rating: 520 }, e, false)).toBe(true);
    expect(hitsAim({ level: 'Medium', rating: 520 }, e, true)).toBe(false);
    expect(hitsAim({ level: 'Hard', rating: 700 }, e, true)).toBe(false);
    // Hard both ways: served by its rating, 760, for the aim at 700
    const both = entry(4, 'Hard', 760, { plain: { score: 820, level: 'Hard', fit: true } });
    expect(gapOf({ level: 'Hard', rating: 700 }, both, true)).toBe(60);
    // not fit without it, or its rating without it not known: not served
    expect(gapOf({ level: null, rating: 700 }, entry(2, 'Hard', 700, { plain: { score: 700, level: 'Hard', fit: false } }), true)).toBeNull();
    expect(gapOf({ level: null, rating: 700 }, entry(3, 'Hard', 700), true)).toBeNull();
  });
});

describe('the closest', () => {
  const aim = { level: 'Hard' as Level, rating: 700 };
  it('is the smaller gap, above or below, and the first of two as near', () => {
    const a = entry(1, 'Hard', 760);
    const b = entry(2, 'Hard', 660);
    const c = entry(3, 'Hard', 740);
    expect(nearerOf(aim, a, b)).toBe(b);
    expect(nearerOf(aim, b, a)).toBe(b);
    // as near as each other: the one already shown stays
    expect(nearerOf(aim, b, c)).toBe(b);
    expect(nearerOf(aim, c, b)).toBe(c);
    expect(nearerOf(aim, null, a)).toBe(a);
    expect(nearerOf(aim, a, null)).toBe(a);
    expect(nearerOf(aim, null, null)).toBeNull();
  });

  it('is never a puzzle that could not be served for the aim', () => {
    const medium = entry(1, 'Medium', 700);
    const unfit = entry(2, 'Hard', 700, { fit: false });
    const far = entry(3, 'Hard', 1500);
    expect(nearerOf(aim, medium, far)).toBe(far);
    expect(nearerOf(aim, far, unfit)).toBe(far);
    expect(nearerOf(aim, medium, unfit)).toBeNull();
  });
});

describe('the worker’s search', () => {
  /** a rated puzzle as the generator would hand it over: fit (24 clues, no step harder than a single) */
  const made = (n: number, level: Level, score: number) => ({ puzzle: puzzle(n), rating: { score, level, steps: [], techniques: {}, solvable: true } as Rating });

  /** a search over a script of candidates, run to its answer or to the script's end */
  function run(aim: { level: Level | null; rating: number }, script: ({ puzzle: string; rating: Rating } | null)[], noUniqueness = false) {
    const out: WorkerResponse[] = [];
    const queue: (() => void)[] = [];
    let at = 0;
    serveAim(
      { id: 7, kind: 'aim', ...aim, noUniqueness },
      (m) => out.push(m),
      (next) => queue.push(next),
      () => at >= script.length,
      () => script[at++] ?? null
    );
    while (queue.length) queue.shift()!();
    return {
      out,
      attempts: at,
      candidates: out.flatMap((m) => (m.type === 'candidates' ? m.entries : [])),
      closest: out.flatMap((m) => (m.type === 'closest' ? [m.entry] : [])),
      done: out.flatMap((m) => (m.type === 'done' ? [m.entry] : []))
    };
  }

  it('reports the answer once, as done, and stops there; everything before it is pooled', () => {
    const r = run({ level: 'Hard', rating: 700 }, [made(1, 'Easy', 300), made(2, 'Hard', 900), made(3, 'Hard', 706), made(4, 'Hard', 700)]);
    expect(r.done.map((e) => e.puzzle)).toEqual([puzzle(3)]);
    expect(r.out[r.out.length - 1].type).toBe('done');
    expect(r.attempts).toBe(3);
    expect(r.candidates.map((e) => e.puzzle)).toEqual([puzzle(1), puzzle(2)]);
    // the answer is a pool entry as any other: its level, its rating, fit
    expect(r.done[0]).toMatchObject({ level: 'Hard', score: 706, fit: true });
  });

  it('reports each puzzle nearer than any before as the closest so far, of the level asked for alone', () => {
    const r = run({ level: 'Hard', rating: 700 }, [
      made(1, 'Medium', 700), // the rating, of another level: not a candidate for the aim
      made(2, 'Hard', 1200),
      made(3, 'Hard', 1300), // farther: not reported
      null, // an attempt that made nothing
      made(4, 'Hard', 640),
      made(5, 'Hard', 760), // as near as the last: the first stays
      made(6, 'Hard', 730)
    ]);
    expect(r.done).toEqual([]);
    expect(r.closest.map((e) => e.score)).toEqual([1200, 640, 730]);
    // all six rated puzzles are pooled, the closest among them
    expect(r.candidates.map((e) => e.puzzle)).toEqual([1, 2, 3, 4, 5, 6].map(puzzle));
    const progress = r.out.filter((m) => m.type === 'progress') as Extract<WorkerResponse, { type: 'progress' }>[];
    expect(progress[progress.length - 1].attempts).toBeGreaterThanOrEqual(7);
  });

  it('with no level, any level’s puzzle is the answer; one not fit for its level never is', () => {
    // 70 clues: its hardest step would come with 11 cells left, not a live board
    const endgame = { puzzle: '1'.repeat(70).padEnd(81, '.'), rating: made(0, 'Hard', 700).rating };
    const r = run({ level: null, rating: 700 }, [endgame, made(2, 'Unfair', 705)]);
    expect(r.candidates.map((e) => e.fit)).toEqual([false]);
    expect(r.closest).toEqual([]);
    expect(r.done.map((e) => e.puzzle)).toEqual([puzzle(2)]);
  });

  it('the answer is the first within the aim’s own window: ten under 500, 2% of the aim above it', () => {
    // 716 is 16 from 700, past its window of 14; 714 is in it
    const r = run({ level: 'Hard', rating: 700 }, [made(1, 'Hard', 716), made(2, 'Hard', 714)]);
    expect(r.closest.map((e) => e.score)).toEqual([716]);
    expect(r.done.map((e) => e.score)).toEqual([714]);
    // at 3000 the window is 60: a puzzle 58 off is the answer, where within ten a minute's search seldom met one
    const far = run({ level: 'Extreme', rating: 3000 }, [made(1, 'Extreme', 3062), made(2, 'Extreme', 2942)]);
    expect(far.closest.map((e) => e.score)).toEqual([3062]);
    expect(far.done.map((e) => e.score)).toEqual([2942]);
    // under 500 it is ten, as it was: 412 is past 400's window
    const low = run({ level: 'Medium', rating: 400 }, [made(1, 'Medium', 412), made(2, 'Medium', 390)]);
    expect(low.closest.map((e) => e.score)).toEqual([412]);
    expect(low.done.map((e) => e.score)).toEqual([390]);
  });

  it('at the scale’s end the answer is rated that or anything above', () => {
    const r = run({ level: 'Extreme', rating: AIM_TOP }, [made(1, 'Extreme', 2600), made(2, 'Extreme', 3700), made(3, 'Extreme', 8200)]);
    expect(r.closest.map((e) => e.score)).toEqual([2600, 3700]);
    expect(r.done.map((e) => e.score)).toEqual([8200]);
  });

  it('with the generator itself: a puzzle of the level, fit, rated within ten of the aim, as a rating of it confirms', () => {
    const out: WorkerResponse[] = [];
    const queue: (() => void)[] = [];
    serveAim({ id: 1, kind: 'aim', level: 'Easy', rating: 320 }, (m) => out.push(m), (next) => queue.push(next), () => false);
    while (queue.length) queue.shift()!();
    const done = out.filter((m) => m.type === 'done') as Extract<WorkerResponse, { type: 'done' }>[];
    expect(done).toHaveLength(1);
    const { entry: found } = done[0];
    const rating = ratePuzzle(found.puzzle)!;
    expect(rating.level).toBe('Easy');
    expect(found.level).toBe('Easy');
    expect(found.score).toBe(rating.score);
    expect(Math.abs(rating.score - 320)).toBeLessThanOrEqual(10);
    expect(found.fit).toBe(true);
    // every candidate on the way was rated in full, whatever its level
    for (const c of out.flatMap((m) => (m.type === 'candidates' ? m.entries : [])).slice(0, 5)) expect(ratePuzzle(c.puzzle)!.score).toBe(c.score);
    expect(toEntry({ puzzle: found.puzzle, rating })).toEqual(found);
  }, 30_000);
});

describe('the pools, looked in first', () => {
  beforeEach(() => store.clear());

  it('the nearest pooled puzzle that could be served for the aim, left where it is', () => {
    filePoolEntries([entry(1, 'Hard', 900), entry(2, 'Hard', 730), entry(3, 'Medium', 700), entry(4, 'Hard', 700, { fit: false, techs: ['X_WING'] })]);
    expect(nearestPooled({ level: 'Hard', rating: 700 }, false)).toEqual({ entry: entry(2, 'Hard', 730), gap: 30 });
    expect(nearestPooled({ level: null, rating: 700 }, false)).toEqual({ entry: entry(3, 'Medium', 700), gap: 0 });
    // the puzzle not fit for its level is filed for practice alone, and is not found there
    expect(poolSize(techKey('X_WING'))).toBe(1);
    expect(nearestPooled({ level: 'Unfair', rating: 700 }, false)).toBeNull();
    expect(poolSize(levelKey('Hard'))).toBe(2);
  });

  it('a pick’s pool is looked in too: a Nightmare is an Extreme puzzle', () => {
    filePoolEntries([entry(1, 'Extreme', 3400)]);
    expect(poolSize(levelKey('Nightmare'))).toBe(1);
    expect(nearestPooled({ level: 'Extreme', rating: 3400 }, false)?.gap).toBe(0);
  });

  it('for a player who does not use uniqueness, the pools of the levels both ways', () => {
    filePoolEntries([
      entry(1, 'Medium', 520, { plain: { score: 700, level: 'Hard', fit: true } }),
      entry(2, 'Hard', 700),
      entry(3, 'Hard', 760, { plain: { score: 820, level: 'Hard', fit: true } })
    ]);
    expect(poolSize(plainLevelKey('Hard'))).toBe(1);
    expect(poolSize(plainLevelKey('Medium'))).toBe(0);
    expect(nearestPooled({ level: 'Hard', rating: 700 }, true)?.entry.puzzle).toBe(puzzle(3));
    expect(nearestPooled({ level: 'Hard', rating: 700 }, false)?.entry.puzzle).toBe(puzzle(2));
  });

  it('a puzzle played leaves every pool it sits in', () => {
    filePoolEntries([entry(1, 'Easy', 300, { techs: ['HIDDEN_SINGLE'] }), entry(2, 'Easy', 420)]);
    expect(poolSize(levelKey('Easy'))).toBe(2);
    expect(poolSize(levelKey('Beginner'))).toBe(1);
    dropPooled(puzzle(1));
    expect(poolSize(levelKey('Easy'))).toBe(1);
    expect(poolSize(levelKey('Beginner'))).toBe(0);
    expect(poolSize(techKey('HIDDEN_SINGLE'))).toBe(0);
    expect(nearestPooled({ level: 'Easy', rating: 300 }, false)?.entry.puzzle).toBe(puzzle(2));
  });
});

describe('the search as the menu runs it', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  /** a worker of the test's own: what it was asked, and the means to answer as a worker would */
  function rig(pooled: { entry: PoolEntry; gap: number } | null = null) {
    const states: AimSearchState[] = [];
    const hits: PoolEntry[] = [];
    const dropped: string[] = [];
    const asked: unknown[] = [];
    let cancels = 0;
    let settle: (e: PoolEntry | null) => void = () => {};
    let opts: { onProgress?: (n: number) => void; onClosest?: (e: PoolEntry) => void } = {};
    const deps: Deps = {
      nearest: () => pooled,
      drop: (p) => void dropped.push(p),
      request: (req, o = {}) => {
        asked.push({ req, urgent: o.urgent });
        opts = o;
        return { promise: new Promise<PoolEntry | null>((resolve) => (settle = resolve)), handle: { cancel: () => void cancels++ } };
      }
    };
    const start = (aim: { level: Level | null; rating: number }, noUniqueness = false) =>
      searchAim(aim, noUniqueness, { state: (s) => states.push(s), hit: (e) => hits.push(e) }, deps);
    return { states, hits, dropped, asked, start, cancels: () => cancels, settle: (e: PoolEntry | null) => settle(e), worker: () => opts };
  }
  const last = (r: ReturnType<typeof rig>) => r.states[r.states.length - 1];

  it('a pooled puzzle that hits starts at once: it leaves the pools, and no worker is asked', () => {
    const hit = entry(1, 'Hard', 705);
    const r = rig({ entry: hit, gap: 5 });
    r.start({ level: 'Hard', rating: 700 });
    expect(r.hits).toEqual([hit]);
    expect(r.dropped).toEqual([hit.puzzle]);
    expect(r.asked).toEqual([]);
    expect(r.states).toEqual([]);
  });

  it('asks the worker for the aim, with the player’s setting, on the worker a waiting player has to themselves', () => {
    const r = rig();
    r.start({ level: 'Hard', rating: 700 });
    expect(r.asked).toEqual([{ req: { kind: 'aim', level: 'Hard', rating: 700 }, urgent: true }]);
    const plain = rig();
    plain.start({ level: null, rating: 4000 }, true);
    expect(plain.asked).toEqual([{ req: { kind: 'aim', level: null, rating: 4000, noUniqueness: true }, urgent: true }]);
  });

  it('says it is searching, how many it has tried, and the closest so far, the pools’ nearest first', () => {
    const pooled = entry(1, 'Hard', 900);
    const r = rig({ entry: pooled, gap: 200 });
    r.start({ level: 'Hard', rating: 700 });
    expect(r.states).toEqual([{ phase: 'searching', aim: { level: 'Hard', rating: 700 }, tried: 0, closest: pooled }]);
    expect(r.dropped).toEqual([]);
    r.worker().onProgress!(12);
    expect(last(r)).toMatchObject({ phase: 'searching', tried: 12, closest: pooled });
    // the worker's first closest is farther than the pools': the pools' stays
    r.worker().onClosest!(entry(2, 'Hard', 1300));
    expect(last(r).closest).toBe(pooled);
    const nearer = entry(3, 'Hard', 740);
    r.worker().onClosest!(nearer);
    expect(last(r)).toMatchObject({ phase: 'searching', tried: 12, closest: nearer });
    r.worker().onProgress!(40);
    expect(last(r)).toMatchObject({ tried: 40, closest: nearer });
  });

  it('a hit ends it: the answer is handed over, and nothing follows', async () => {
    const r = rig();
    r.start({ level: 'Hard', rating: 700 });
    const answer = entry(9, 'Hard', 700);
    r.settle(answer);
    await vi.advanceTimersByTimeAsync(0);
    expect(r.hits).toEqual([answer]);
    const told = r.states.length;
    // the minute's timer is gone with it
    await vi.advanceTimersByTimeAsync(2 * AIM_SEARCH_MS);
    r.worker().onProgress!(99);
    expect(r.states).toHaveLength(told);
    expect(last(r).phase).toBe('searching');
  });

  it('stops by itself after a minute without a hit, and offers the closest', async () => {
    expect(AIM_SEARCH_MS).toBe(60_000);
    const r = rig();
    r.start({ level: 'Extreme', rating: 3500 });
    const near = entry(1, 'Extreme', 3420);
    r.worker().onClosest!(near);
    r.worker().onProgress!(310);
    await vi.advanceTimersByTimeAsync(AIM_SEARCH_MS - 1);
    expect(last(r).phase).toBe('searching');
    expect(r.cancels()).toBe(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(last(r)).toEqual({ phase: 'timeout', aim: { level: 'Extreme', rating: 3500 }, tried: 310, closest: near });
    expect(r.cancels()).toBe(1);
    expect(r.hits).toEqual([]);
    // what the worker still sends, and the request settling as cancelled, change nothing
    r.worker().onClosest!(entry(2, 'Extreme', 3500));
    r.settle(null);
    await vi.advanceTimersByTimeAsync(0);
    expect(last(r)).toMatchObject({ phase: 'timeout', closest: near });
  });

  it('the player stops it: the closest stays on offer, and the worker is told', async () => {
    const r = rig();
    const search = r.start({ level: 'Hard', rating: 1570 });
    const near = entry(1, 'Hard', 1500);
    r.worker().onClosest!(near);
    search.stop();
    expect(last(r)).toMatchObject({ phase: 'stopped', closest: near });
    expect(r.cancels()).toBe(1);
    r.settle(null);
    await vi.advanceTimersByTimeAsync(AIM_SEARCH_MS);
    expect(last(r).phase).toBe('stopped');
    search.stop();
    expect(r.cancels()).toBe(1);
  });

  it('the menu closing cancels it without a word', async () => {
    const r = rig();
    const search = r.start({ level: null, rating: 700 });
    const told = r.states.length;
    search.cancel();
    expect(r.cancels()).toBe(1);
    r.settle(entry(1, 'Hard', 700));
    await vi.advanceTimersByTimeAsync(AIM_SEARCH_MS);
    expect(r.states).toHaveLength(told);
    expect(r.hits).toEqual([]);
  });

  it('a worker that gives up or dies ends it as failed', async () => {
    const r = rig();
    r.start({ level: null, rating: 700 });
    r.settle(null);
    await vi.advanceTimersByTimeAsync(0);
    expect(last(r)).toMatchObject({ phase: 'failed', closest: null });
  });
});
