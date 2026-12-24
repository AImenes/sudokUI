// sudokUI's own rating of the puzzles on screen (docs/sudokui-rating-app.md,
// section 2). HoDoKu's level and score stay in GameInfo, where records,
// links, shares and the counts read them (gameStore.ts, shownRating). This
// one is only ever shown, so it is kept apart: worked out from the givens
// when something on screen wants it, in a worker of its own, and forgotten
// with the page.
//
// - Nothing is loaded or worked out until somebody wants a rating.
// - A puzzle nobody wants any more, because another came on the board, stops
//   being worked out: its worker is ended, so its answer cannot come late.
// - An attempt that failed (no answer in time, a worker that died or could
//   not be loaded offline) says something about the attempt and nothing
//   about the puzzle. It is never kept, and never becomes one of the
//   engine's own answers, "beyond" least of all.
// - Answers are kept by the version of the formula and the givens, so
//   looking one up needs no solving.
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { VERSION } from '../sudokuiRating/parameters';
import type { OwnRatingAnswer, OwnRatingRequest } from './ownRatingWorker';

export type OwnRating =
  | { state: 'waiting' }
  | { state: 'answered'; report: OwnRatingAnswer }
  | { state: 'failed'; why: 'timeout' | 'error' };

/** how long a puzzle may take. The hardest puzzles known take a third of a second on a server; a slow phone is given room for fifty times that */
export const OWN_RATING_MS = 20_000;
/** how many answers are kept; the one asked for longest ago goes first */
export const OWN_RATINGS_KEPT = 64;

/** the part of a Worker this uses, so the tests can stand in for it */
export interface RatingWorker {
  onmessage: ((event: MessageEvent<OwnRatingAnswer>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  onmessageerror: ((event: MessageEvent) => void) | null;
  postMessage: (request: OwnRatingRequest) => void;
  terminate: () => void;
}

const WAITING: OwnRating = { state: 'waiting' };

export const ownRatingKey = (puzzle: string): string => `${VERSION}:${puzzle.replace(/[^1-9]/g, '.')}`;

export function ownRatings(makeWorker: () => RatingWorker, limit = OWN_RATING_MS, kept = OWN_RATINGS_KEPT) {
  const ratings = new Map<string, OwnRating>();
  const wanted = new Map<string, number>();
  const running = new Map<string, () => void>();
  const listeners = new Set<() => void>();

  const settle = (key: string, rating: OwnRating) => {
    ratings.delete(key);
    ratings.set(key, rating);
    for (const old of ratings.keys()) {
      if (ratings.size <= kept) break;
      if (!wanted.has(old)) ratings.delete(old);
    }
    for (const tell of [...listeners]) tell();
  };

  const start = (key: string) => {
    let worker: RatingWorker | undefined;
    const end = () => {
      clearTimeout(timer);
      running.delete(key);
      worker?.terminate();
    };
    const finish = (rating: OwnRating) => {
      // an answer to an attempt that has ended counts for nothing
      if (running.get(key) !== end) return;
      end();
      settle(key, rating);
    };
    const timer = setTimeout(() => finish({ state: 'failed', why: 'timeout' }), limit);
    running.set(key, end);
    settle(key, WAITING);
    try {
      worker = makeWorker();
      worker.onmessage = ({ data }) => finish({ state: 'answered', report: data });
      worker.onerror = worker.onmessageerror = () => finish({ state: 'failed', why: 'error' });
      worker.postMessage(key.slice(VERSION.length + 1));
    } catch {
      finish({ state: 'failed', why: 'error' });
    }
  };

  /** the rating of a puzzle as it stands now, without asking for it */
  const peek = (puzzle: string): OwnRating | undefined => ratings.get(ownRatingKey(puzzle));

  /** works the rating out unless it is known or on its way; call the answer once the puzzle has left the screen */
  const want = (puzzle: string): (() => void) => {
    const key = ownRatingKey(puzzle);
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
      if (puzzle !== undefined && key !== ownRatingKey(puzzle)) continue;
      if (ratings.get(key)?.state === 'failed') start(key);
    }
  };

  const subscribe = (tell: () => void) => {
    listeners.add(tell);
    return () => {
      listeners.delete(tell);
    };
  };

  return { peek, want, retry, subscribe };
}

const shared = ownRatings(
  () => new Worker(new URL('./ownRatingWorker.ts', import.meta.url), { type: 'module' }) as unknown as RatingWorker
);

// a page that could not load the worker while offline tries again when the connection returns
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('online', () => shared.retry());
}

export const retryOwnRating = (puzzle: string) => shared.retry(puzzle);

/**
 * sudokUI's own rating of a puzzle, worked out while the caller is on
 * screen. Undefined asks for nothing and answers undefined: pass it while
 * the rating is not shown, or must not be told.
 */
export function useOwnRating(puzzle: string | undefined): OwnRating | undefined {
  const now = useCallback(() => (puzzle ? shared.peek(puzzle) : undefined), [puzzle]);
  // (the third is for the tests, which draw components without a browser)
  const rating = useSyncExternalStore(shared.subscribe, now, now);
  useEffect(() => (puzzle ? shared.want(puzzle) : undefined), [puzzle]);
  return puzzle ? rating ?? WAITING : undefined;
}
