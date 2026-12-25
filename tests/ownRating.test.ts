/**
 * How the app asks for sudokUI's own rating (src/state/ownRating.ts): only
 * the puzzle on screen is worked out, an attempt that failed is never taken
 * for an answer about the puzzle, and a rating once known is looked up
 * without solving anything.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ownRatings, type OwnRating } from '../src/state/ownRating';
import { ratingKey, retryAsked, type RatingWorker } from '../src/state/ratingRequests';
import type { OwnRatingAnswer } from '../src/state/ownRatingWorker';
import { report } from '../src/sudokuiRating';

const A = '..6.....3.5.4...7..7.2...61.3.81.6..5.......7..8.59.4.12...4.8..4...8.3.6.....1..';
const B = '.9..2.8...1....2..5..781.....86...2..2.574.3..3...26.....937..1..9....7...1.5..9.';

class FakeWorker implements RatingWorker<OwnRatingAnswer> {
  onmessage: RatingWorker<OwnRatingAnswer>['onmessage'] = null;
  onerror: RatingWorker<OwnRatingAnswer>['onerror'] = null;
  onmessageerror: RatingWorker<OwnRatingAnswer>['onmessageerror'] = null;
  asked: string[] = [];
  ended = false;
  postMessage(request: string) {
    this.asked.push(request);
  }
  terminate() {
    this.ended = true;
  }
  answers(data: OwnRatingAnswer) {
    this.onmessage?.({ data } as MessageEvent<OwnRatingAnswer>);
  }
}

let made: FakeWorker[];
let refuse: boolean;
const build = (kept?: number) =>
  ownRatings(
    () => {
      if (refuse) throw new Error('no worker here');
      made.push(new FakeWorker());
      return made[made.length - 1];
    },
    1000,
    kept
  );

beforeEach(() => {
  vi.useFakeTimers();
  made = [];
  refuse = false;
});
afterEach(() => {
  vi.useRealTimers();
});

const state = (rating: OwnRating | undefined) => rating?.state;

describe('asking for a rating', () => {
  it('starts nothing until a puzzle is wanted, then one worker with the givens alone', () => {
    const ratings = build();
    expect(ratings.peek(A)).toBeUndefined();
    expect(made).toHaveLength(0);
    ratings.want(A.replace(/\./g, '0'));
    expect(made).toHaveLength(1);
    expect(made[0].asked).toEqual([A]);
    expect(state(ratings.peek(A))).toBe('waiting');
  });

  it('gives the answer to everyone who wants the puzzle, from one attempt', () => {
    const ratings = build();
    const told = vi.fn();
    ratings.subscribe(told);
    ratings.want(A);
    ratings.want(A);
    expect(made).toHaveLength(1);
    told.mockClear();
    made[0].answers(report(A));
    expect(told).toHaveBeenCalledTimes(1);
    expect(ratings.peek(A)).toEqual({ state: 'answered', report: report(A) });
    expect(made[0].ended).toBe(true);
  });

  it('looks a known rating up instead of working it out again', () => {
    const ratings = build();
    ratings.want(A)();
    ratings.want(A);
    made[made.length - 1].answers(report(A));
    const workers = made.length;
    ratings.want(A)();
    ratings.want(A);
    expect(made).toHaveLength(workers);
    expect(state(ratings.peek(A))).toBe('answered');
  });

  it('knows a puzzle by its givens, however an open cell is written, and by the version of the formula', () => {
    expect(ratingKey('1.0', A)).toBe(`1.0:${A}`);
    expect(ratingKey('1.1', A)).not.toBe(ratingKey('1.0', A));
    const ratings = build();
    ratings.want(A);
    made[0].answers(report(A));
    ratings.want(A.replace(/\./g, '0'));
    expect(made).toHaveLength(1);
    expect(state(ratings.peek(A.replace(/\./g, '0')))).toBe('answered');
  });
});

describe('another puzzle comes on the board', () => {
  it('ends the work on the first, whose late answer changes nothing', () => {
    const ratings = build();
    const leaveA = ratings.want(A);
    const first = made[0];
    leaveA();
    ratings.want(B);
    expect(first.ended).toBe(true);
    first.answers(report(A));
    expect(ratings.peek(A)).toBeUndefined();
    expect(state(ratings.peek(B))).toBe('waiting');
    made[1].answers(report(B));
    expect(ratings.peek(B)).toEqual({ state: 'answered', report: report(B) });
  });

  it('goes on working while somebody else still wants the first', () => {
    const ratings = build();
    const header = ratings.want(A);
    ratings.want(A);
    header();
    header(); // leaving twice counts once
    expect(made[0].ended).toBe(false);
    made[0].answers(report(A));
    expect(state(ratings.peek(A))).toBe('answered');
  });

  it('starts afresh when the first comes back before its answer', () => {
    const ratings = build();
    ratings.want(A)();
    ratings.want(A);
    expect(made).toHaveLength(2);
    made[0].answers(report(B));
    expect(state(ratings.peek(A))).toBe('waiting');
    made[1].answers(report(A));
    expect(ratings.peek(A)).toEqual({ state: 'answered', report: report(A) });
  });
});

describe('an attempt that fails', () => {
  it('says that time ran out, and another attempt can succeed', () => {
    const ratings = build();
    ratings.want(A);
    vi.advanceTimersByTime(999);
    expect(state(ratings.peek(A))).toBe('waiting');
    vi.advanceTimersByTime(1);
    expect(ratings.peek(A)).toEqual({ state: 'failed', why: 'timeout' });
    expect(made[0].ended).toBe(true);
    made[0].answers(report(A));
    expect(state(ratings.peek(A))).toBe('failed');
    ratings.retry(A);
    expect(state(ratings.peek(A))).toBe('waiting');
    made[1].answers(report(A));
    vi.advanceTimersByTime(5000);
    expect(state(ratings.peek(A))).toBe('answered');
  });

  it('a page that stood frozen for an hour has used one tick of the time, not all of it', () => {
    const ratings = build();
    ratings.want(A);
    vi.setSystemTime(Date.now() + 3_600_000);
    vi.advanceTimersToNextTimer();
    expect(state(ratings.peek(A))).toBe('waiting');
    expect(made).toHaveLength(1);
    made[0].answers(report(A));
    expect(state(ratings.peek(A))).toBe('answered');
  });

  it('a second attempt that cannot load the worker, with a connection, says that a reload is what helps', () => {
    let gone = 0;
    const online = (is: boolean) => vi.stubGlobal('navigator', { onLine: is });
    const ratings = build();
    ratings.want(A);
    made[0].onerror?.({} as ErrorEvent);
    online(false);
    retryAsked(ratings, A, () => gone++);
    made[1].onerror?.({} as ErrorEvent);
    expect(gone).toBe(0);
    online(true);
    retryAsked(ratings, A, () => gone++);
    expect(gone).toBe(0);
    made[2].onerror?.({} as ErrorEvent);
    expect(gone).toBe(1);
    retryAsked(ratings, A, () => gone++);
    made[3].answers(report(A));
    expect(gone).toBe(1);
    vi.unstubAllGlobals();
  });

  it('a worker whose own time was up is no missing file: Try again asks for no reload', () => {
    vi.stubGlobal('navigator', { onLine: true });
    const ratings = build();
    let gone = 0;
    const late = (worker: FakeWorker) => worker.onmessage?.({ data: 'out of time' } as MessageEvent<'out of time'>);
    ratings.want(A);
    late(made[0]);
    expect(ratings.peek(A)).toEqual({ state: 'failed', why: 'timeout' });
    retryAsked(ratings, A, () => gone++);
    late(made[1]);
    expect([state(ratings.peek(A)), gone]).toEqual(['failed', 0]);
    vi.unstubAllGlobals();
  });

  it('is forgotten when the puzzle leaves the screen, so coming back tries again', () => {
    const ratings = build();
    const leave = ratings.want(A);
    made[0].onerror?.({} as ErrorEvent);
    expect(ratings.peek(A)).toEqual({ state: 'failed', why: 'error' });
    leave();
    expect(ratings.peek(A)).toBeUndefined();
    ratings.want(A);
    expect(made).toHaveLength(2);
  });

  it('is tried again for every puzzle still wanted when the connection returns', () => {
    const ratings = build();
    refuse = true;
    ratings.want(A);
    ratings.want(B);
    expect([state(ratings.peek(A)), state(ratings.peek(B))]).toEqual(['failed', 'failed']);
    refuse = false;
    ratings.retry();
    expect(made.map((w) => w.asked[0])).toEqual([A, B]);
    expect([state(ratings.peek(A)), state(ratings.peek(B))]).toEqual(['waiting', 'waiting']);
  });

  it('leaves an answered or a waiting puzzle alone when asked to try again', () => {
    const ratings = build();
    ratings.want(A);
    ratings.retry();
    ratings.retry(A);
    expect(made).toHaveLength(1);
    made[0].answers(report(A));
    ratings.retry();
    expect(made).toHaveLength(1);
  });
});

describe('what is kept', () => {
  it('lets the oldest answer go first, never one that is on screen', () => {
    const ratings = build(2);
    const grids = [A, B, A.replace('6', '.'), B.replace('9', '.')];
    ratings.want(grids[0]);
    made[0].answers(report(A));
    for (const grid of grids.slice(1)) {
      const leave = ratings.want(grid);
      made[made.length - 1].answers(report(A));
      leave();
    }
    expect(grids.map((grid) => state(ratings.peek(grid)))).toEqual(['answered', undefined, undefined, 'answered']);
  });
});
