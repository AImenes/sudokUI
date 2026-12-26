// Ratings worked out in the background for what is on screen: sudokUI's own
// (ownRating.ts) and the SE rating beside it (seRating.ts). Both are only
// ever shown. HoDoKu's level and score stay in GameInfo, where records,
// links, shares and the counts read them (gameStore.ts, shownRating).
//
// - No rating is worked out and no worker is started until somebody wants one.
// - A puzzle nobody wants any more, because another came on the board, stops
//   being worked out: its worker is ended, so its answer cannot come late.
// - An attempt that failed (no answer in time, a worker that died or could
//   not be loaded offline) says something about the attempt and nothing
//   about the puzzle. It is never kept, and never becomes an answer.
// - Answers are kept for the visit by the version of the rating and the
//   givens, so looking one up needs no solving.
import { useCallback, useEffect, useSyncExternalStore } from 'react';

export type Rating<Answer> =
  | { state: 'waiting' }
  | { state: 'answered'; report: Answer }
  | { state: 'failed'; why: 'timeout' | 'error' };

/** the givens of a puzzle: 81 characters, a dot for an open cell */
export type RatingRequest = string;

/** what a worker says when its own time was up before it had anything to tell */
export type OutOfTime = 'out of time';

/** how many answers are kept; the one asked for longest ago goes first */
export const RATINGS_KEPT = 64;

/** the part of a Worker this uses, so the tests can stand in for it */
export interface RatingWorker<Answer> {
  onmessage: ((event: MessageEvent<Answer | OutOfTime>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  onmessageerror: ((event: MessageEvent) => void) | null;
  postMessage: (request: RatingRequest) => void;
  terminate: () => void;
}

const WAITING = { state: 'waiting' } as const;

/** what an attempt's time is counted in */
const TICKS = 20;

export const ratingKey = (version: string, puzzle: string): string => `${version}:${puzzle.replace(/[^1-9]/g, '.')}`;

export function ratingRequests<Answer>(makeWorker: () => RatingWorker<Answer>, version: string, limit: number, kept = RATINGS_KEPT) {
  type Rated = Rating<Answer>;
  const keyOf = (puzzle: string): string => ratingKey(version, puzzle);
  const ratings = new Map<string, Rated>();
  const wanted = new Map<string, number>();
  const running = new Map<string, () => void>();
  const listeners = new Set<(now?: Rated) => void>();

  const settle = (key: string, rating: Rated) => {
    ratings.delete(key);
    ratings.set(key, rating);
    for (const old of ratings.keys()) {
      if (ratings.size <= kept) break;
      if (!wanted.has(old)) ratings.delete(old);
    }
    for (const tell of [...listeners]) tell(rating);
  };

  const start = (key: string) => {
    let worker: RatingWorker<Answer> | undefined;
    const end = () => {
      clearInterval(timer);
      running.delete(key);
      worker?.terminate();
    };
    const finish = (rating: Rated) => {
      // an answer to an attempt that has ended counts for nothing
      if (running.get(key) !== end) return;
      end();
      settle(key, rating);
    };
    // counted in ticks, so that a phone that froze the page for an hour has taken one of them, not all the time there was
    let ticks = TICKS;
    const timer = setInterval(() => {
      if (!--ticks) finish({ state: 'failed', why: 'timeout' });
    }, limit / TICKS);
    running.set(key, end);
    settle(key, WAITING);
    try {
      worker = makeWorker();
      worker.onmessage = ({ data }) => finish(data === 'out of time' ? { state: 'failed', why: 'timeout' } : { state: 'answered', report: data as Answer });
      worker.onerror = worker.onmessageerror = () => finish({ state: 'failed', why: 'error' });
      worker.postMessage(key.slice(version.length + 1));
    } catch {
      finish({ state: 'failed', why: 'error' });
    }
  };

  /** the rating of a puzzle as it stands now, without asking for it */
  const peek = (puzzle: string): Rated | undefined => ratings.get(keyOf(puzzle));

  /** works the rating out unless it is known or on its way; call the answer once the puzzle has left the screen */
  const want = (puzzle: string): (() => void) => {
    const key = keyOf(puzzle);
    wanted.set(key, (wanted.get(key) ?? 0) + 1);
    const had = ratings.get(key)?.state;
    if (had !== 'answered' && had !== 'waiting') start(key);
    let still = true;
    return () => {
      if (!still) return;
      still = false;
      const others = wanted.get(key)! - 1;
      if (others) {
        wanted.set(key, others);
        return;
      }
      wanted.delete(key);
      running.get(key)?.();
      if (ratings.get(key)?.state !== 'answered') ratings.delete(key);
    };
  };

  /** another attempt at every rating that is wanted and failed: the one given, or all */
  const retry = (puzzle?: string) => {
    for (const key of [...wanted.keys()]) {
      if (puzzle !== undefined && key !== keyOf(puzzle)) continue;
      if (ratings.get(key)?.state === 'failed') start(key);
    }
  };

  /** told at every change, with what a puzzle's rating has come to */
  const subscribe = (tell: (now?: Rated) => void) => {
    listeners.add(tell);
    return () => {
      listeners.delete(tell);
    };
  };

  return { peek, want, retry, subscribe };
}

export type RatingRequests<Answer> = ReturnType<typeof ratingRequests<Answer>>;

/**
 * Another attempt, asked for by the player. Where the worker cannot be
 * loaded though there is a connection, a new version of the app has taken
 * its file away: `gone` is then told, once, since only a reload helps.
 */
export function retryAsked<Answer>(requests: RatingRequests<Answer>, puzzle: string, gone: () => void): void {
  requests.retry(puzzle);
  const look = () => {
    const now = requests.peek(puzzle);
    if (now?.state === 'waiting') return;
    stop();
    if (now?.state === 'failed' && now.why === 'error' && navigator.onLine) gone();
  };
  const stop = requests.subscribe(look);
  look(); // it may have failed at once
}

/** a page that could not load the worker while offline tries again when the connection returns */
export function retryOnline<Answer>(requests: RatingRequests<Answer>): void {
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('online', () => requests.retry());
  }
}

/**
 * The rating of a puzzle, worked out while the caller is on screen.
 * Undefined asks for nothing and answers undefined: pass it while the rating
 * is not shown, or must not be told.
 */
export function useRating<Answer>(requests: RatingRequests<Answer>, puzzle: string | undefined): Rating<Answer> | undefined {
  const now = useCallback(() => (puzzle ? requests.peek(puzzle) : undefined), [requests, puzzle]);
  // (the third is for the tests, which draw components without a browser)
  const rating = useSyncExternalStore(requests.subscribe, now, now);
  useEffect(() => (puzzle ? requests.want(puzzle) : undefined), [requests, puzzle]);
  return puzzle ? rating ?? WAITING : undefined;
}

