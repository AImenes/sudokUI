// The figures of puzzles the background worker has rated, kept for the
// page's life, so a puzzle is rated once however it comes back: the Import
// dialog's preview and its Load, a link, a typed grid, a Learn example
// (docs/import.md). Rating a hard puzzle the HoDoKu way takes a second or
// two (AI Escargot about 1.5 s), which on the main thread froze the page.
import { previewOff } from './pools';
import type { Previewed } from '../engine/worker';

/**
 * What the worker answered for a puzzle: its figure, or null where the
 * worker refused it (a fault in the puzzle, or no rating); undefined where
 * no worker answered (there is none, or it died: the next ask has a fresh
 * one), which is never kept.
 */
export type Rated = Previewed | null;

/**
 * The puzzle as the cache knows it: its givens, a dot for every empty
 * cell, whichever character the text had there (a 0, a dot, a dash), as
 * the game stores a puzzle (startGame).
 */
export const givensKey = (puzzle: string): string => puzzle.replace(/[^1-9]/g, '.');

/** how many puzzles' answers are kept: the oldest goes first */
export const KEPT = 64;

export interface FigureCache {
  /** the worker's answer for a puzzle: kept, joined while asked, or asked at once */
  rate: (puzzle: string) => Promise<Rated | undefined>;
  /** what is kept for a puzzle (for the tests): its answer, 'asked' while one is awaited, or undefined */
  peek: (puzzle: string) => Rated | 'asked' | undefined;
}

/**
 * A cache of the worker's answers by the puzzle's givens (givensKey):
 * an answer that came is kept and given again without asking; a puzzle
 * asked for while its answer is awaited joins that one request; a worker
 * that could not answer (undefined) leaves nothing behind, so the next ask
 * asks again. It holds figures only, never whether one was shown: the
 * callers show or count a rating by the player's setting, as before.
 */
export function figureCache(ask: (puzzle: string) => Promise<Rated | undefined>, kept = KEPT): FigureCache {
  const known = new Map<string, Rated | Promise<Rated | undefined>>();
  const keep = (key: string, value: Rated | Promise<Rated | undefined>) => {
    known.delete(key);
    known.set(key, value);
    while (known.size > kept) known.delete(known.keys().next().value!);
  };
  return {
    rate: (puzzle) => {
      const key = givensKey(puzzle);
      const had = known.get(key);
      if (had instanceof Promise) return had;
      if (had !== undefined) {
        keep(key, had);
        return Promise.resolve(had);
      }
      const asked: Promise<Rated | undefined> = ask(key).then(
        (answer) => {
          // a later ask for the same puzzle may have replaced this one
          if (known.get(key) === asked) {
            if (answer === undefined) known.delete(key);
            else keep(key, answer);
          }
          return answer;
        },
        () => {
          if (known.get(key) === asked) known.delete(key);
          return undefined;
        }
      );
      keep(key, asked);
      return asked;
    },
    peek: (puzzle) => {
      const had = known.get(givensKey(puzzle));
      return had instanceof Promise ? 'asked' : had;
    }
  };
}

/** the page's one cache, asking the worker a waiting player's requests have to themselves (pools.ts, previewOff) */
const shared = figureCache((puzzle) => previewOff(puzzle, true));

/** the worker's answer for a puzzle, through the page's cache */
export const rateOff = (puzzle: string): Promise<Rated | undefined> => shared.rate(puzzle);
