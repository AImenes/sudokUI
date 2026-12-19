// The order hints and Steps look for techniques in (docs/hodoku-rater.md,
// 3.76; the owner's decisions of 19 December 2026): the rating in the
// header and the default solving path belong to the same system, HoDoKu's
// for now. With 'hodoku', HoDoKu's techniques come first (HODOKU_TECHS,
// src/engine/published.ts), each in the solver's order, and sudokUI's own
// only after them, so they fire only where HoDoKu's find nothing. With
// 'all', the full engine's order, as before. The uniqueness setting
// combines with either.
//
// The full engine stays where it always was, whatever this says: practice,
// Scan, the why-not proofs and the credit of a move (hintOrder,
// src/engine/ratings.ts), generation, pools, stored puzzles and Learn's
// frequencies.
//
// The orders are built once: solvePath (src/state/gameStore.ts) caches a
// path per order array, so a fresh array per call would never hit it.
import { SOLVE_ORDER, NO_UNIQUENESS_ORDER, hintOrder, type Tech } from './ratings';
import { HODOKU_TECHS } from './published';

/** the techniques hints and Steps take: HoDoKu's first, or all of sudokUI's */
export type HintTechniques = 'hodoku' | 'all';

/** an order with HoDoKu's techniques first, then sudokUI's own, each in the order given */
const hodokuFirst = (order: Tech[]): Tech[] => [...order.filter((t) => HODOKU_TECHS.has(t)), ...order.filter((t) => !HODOKU_TECHS.has(t))];

export const HODOKU_FIRST_ORDER: Tech[] = hodokuFirst(SOLVE_ORDER);
export const HODOKU_FIRST_NO_UNIQUENESS_ORDER: Tech[] = hodokuFirst(NO_UNIQUENESS_ORDER);

/**
 * The order hints and Steps look for steps in, by the two settings; a
 * practice game takes the full engine whatever the setting, so its hints
 * can show the technique it practises (as Practice, the owner's rule).
 */
export function stepsOrder(techniques: HintTechniques, useUniqueness: boolean, practice = false): Tech[] {
  if (practice || techniques === 'all') return hintOrder(useUniqueness);
  return useUniqueness ? HODOKU_FIRST_ORDER : HODOKU_FIRST_NO_UNIQUENESS_ORDER;
}
