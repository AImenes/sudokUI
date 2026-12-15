// The search behind New game's "Aim for a rating" (docs/new-game.md): a
// puzzle of the level asked for, or of any, rated within ten of the aim
// (src/engine/aim.ts). First the pools of ready puzzles are looked in
// (pools.ts): a hit there starts at once, and the nearest of them is the
// closest so far. Then the generator's worker searches, every candidate
// rated in full and pooled, reporting how many it has tried and each
// puzzle nearer than any before. A hit ends the search; so does the
// player (stop), the dialog closing (cancel), or a minute without a hit,
// after which the closest found is on offer.
//
// Kept apart from React and from the worker's plumbing (`deps`), so the
// whole of it runs in a test with a clock and a worker of the test's own.
import type { PoolEntry } from '../engine/worker';
import { Aim, hitsAim, nearerOf } from '../engine/aim';
import { requestPuzzle, nearestPooled, dropPooled } from './pools';

/** how long a search runs before it stops by itself */
export const AIM_SEARCH_MS = 60_000;

export interface AimSearchState {
  /**
   * `searching`; or over without a hit: `stopped` by the player, `timeout`
   * after a minute, `failed` where no worker answered (it died, or there
   * is none)
   */
  phase: 'searching' | 'stopped' | 'timeout' | 'failed';
  aim: Aim;
  /** candidates generated and rated so far */
  tried: number;
  /** the nearest puzzle so far that could be served for the aim, from the pools or the search */
  closest: PoolEntry | null;
}

export interface AimSearch {
  /** the player stops it: the closest stays on offer */
  stop: () => void;
  /** it ends without a word: the dialog closed, or the closest is being played */
  cancel: () => void;
}

export interface AimSearchDeps {
  request: typeof requestPuzzle;
  nearest: typeof nearestPooled;
  drop: typeof dropPooled;
}

/**
 * Start a search. `onState` hears every change while it runs and how it
 * ended; `onHit` gets the answer, which has left the pools, and nothing
 * follows it. Neither is called once the search is cancelled.
 */
export function searchAim(
  aim: Aim,
  noUniqueness: boolean,
  on: { state: (state: AimSearchState) => void; hit: (entry: PoolEntry) => void },
  deps: AimSearchDeps = { request: requestPuzzle, nearest: nearestPooled, drop: dropPooled }
): AimSearch {
  const pooled = deps.nearest(aim, noUniqueness);
  if (pooled && hitsAim(aim, pooled.entry, noUniqueness)) {
    deps.drop(pooled.entry.puzzle);
    on.hit(pooled.entry);
    return { stop: () => {}, cancel: () => {} };
  }

  let over = false;
  let state: AimSearchState = { phase: 'searching', aim, tried: 0, closest: pooled?.entry ?? null };
  const tell = (change: Partial<AimSearchState>) => {
    state = { ...state, ...change };
    on.state(state);
  };
  tell({});

  const { promise, handle } = deps.request(
    { kind: 'aim', level: aim.level, rating: aim.rating, ...(noUniqueness && { noUniqueness: true }) },
    {
      urgent: true,
      onProgress: (tried) => !over && tell({ tried }),
      onClosest: (entry) => {
        if (over) return;
        const closest = nearerOf(aim, state.closest, entry, noUniqueness);
        if (closest !== state.closest) tell({ closest });
      }
    }
  );
  const end = (phase: AimSearchState['phase'] | null) => {
    if (over) return;
    over = true;
    clearTimeout(timer);
    handle.cancel();
    if (phase) tell({ phase });
  };
  const timer = setTimeout(() => end('timeout'), AIM_SEARCH_MS);
  void promise.then((entry) => {
    if (over) return;
    if (!entry) return end('failed');
    over = true;
    clearTimeout(timer);
    on.hit(entry);
  });
  return { stop: () => end('stopped'), cancel: () => end(null) };
}
