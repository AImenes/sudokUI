// The HoDoKu-compatible rater (docs/hodoku-rater.md): a puzzle's level and
// score as HoDoKu 2.2 gives them with its default settings. It solves as
// SudokuSolver.solve does: at each step the first technique in HoDoKu's
// order that finds something, the price of that technique added to the
// score, the level the highest technique's, raised while the score is above
// that level's maximum.
//
// Not used by the app (step 3 of the plan decides that). Never used for
// hints. Frozen once it passes its gate: it is meant to be HoDoKu, not to
// be improved.
//
// The techniques ported from HoDoKu so far are in src/rater/; the others
// are still sudokUI's finders, which find the same techniques but may take
// another instance first (the parts of docs/hodoku-rater.md port them).
import { solve } from '../engine/bruteForce';
import { parseGrid, cellName } from '../engine/board';
import { findStep } from '../engine/humanSolver';
import type { Tech } from '../engine/ratings';
import { HodokuSudoku } from './hodokuSudoku';
import { HODOKU_STEPS, hodokuLevel, type HodokuLevel, HODOKU_LEVELS } from './hodokuSteps';
import {
  findNakedSubset,
  findHiddenSubset,
  findLockedCandidates,
  findBugPlus1,
  bruteForce,
  type RaterStep
} from './simpleSolver';
import { findChain } from './chainSolver';
import { findNiceLoop, findForcingChain } from './tablingSolver';
import { findWing, findWWing } from './wingSolver';
import { findSkyscraper, findTwoStringKite, findEmptyRectangle } from './singleDigitSolver';
import { findSueDeCoq } from './sueDeCoqSolver';
import { findSimpleColors, findMultiColors } from './coloringSolver';
import { findUniqueness } from './uniquenessSolver';
import { findAlsXZ, findAlsXYWing, findAlsXYChain } from './alsSolver';
import { findFish } from './fishSolver';

export type { RaterStep } from './simpleSolver';

/** HoDoKu's technique as sudokUI's finders split it (Nice Loop and AIC; HoDoKu's one Forcing Chain) */
const SUDOKUI: Record<string, Tech[]> = {
  FORCING_CHAIN: ['DIGIT_FORCING_CHAIN', 'NISHIO_FORCING_CHAIN', 'CELL_FORCING_CHAIN', 'UNIT_FORCING_CHAIN']
};

function single(s: HodokuSudoku, type: string): RaterStep | null {
  const found =
    type === 'FULL_HOUSE' ? s.findFullHouse() : type === 'NAKED_SINGLE' ? s.findNakedSingle() : s.findHiddenSingle();
  return found ? { type, place: [[found.cell, found.digit]], elim: [] } : null;
}

function fromSudokui(s: HodokuSudoku, type: string): RaterStep | null {
  for (const tech of SUDOKUI[type] ?? [type as Tech]) {
    const step = findStep(tech, s.grid);
    if (step)
      return {
        type,
        place: step.placements.map((p) => [p.cell, p.digit]),
        elim: step.eliminations.map((e) => [e.cell, e.digit])
      };
  }
  return null;
}

/** the step of HoDoKu's technique `type` that the rater takes here, or null */
export function findRaterStep(s: HodokuSudoku, type: string, solution: ArrayLike<number>): RaterStep | null {
  switch (type) {
    case 'FULL_HOUSE':
    case 'NAKED_SINGLE':
    case 'HIDDEN_SINGLE':
      return single(s, type);
    case 'LOCKED_PAIR':
      return findNakedSubset(s, 2, true);
    case 'LOCKED_TRIPLE':
      return findNakedSubset(s, 3, true);
    case 'NAKED_PAIR':
      return findNakedSubset(s, 2, false);
    case 'NAKED_TRIPLE':
      return findNakedSubset(s, 3, false);
    case 'NAKED_QUADRUPLE':
      return findNakedSubset(s, 4, false);
    case 'HIDDEN_PAIR':
      return findHiddenSubset(s, 2);
    case 'HIDDEN_TRIPLE':
      return findHiddenSubset(s, 3);
    case 'HIDDEN_QUADRUPLE':
      return findHiddenSubset(s, 4);
    case 'LOCKED_CANDIDATES_1':
    case 'LOCKED_CANDIDATES_2':
      return findLockedCandidates(s, type);
    case 'BUG_PLUS_1':
      return findBugPlus1(s);
    case 'X_CHAIN':
    case 'XY_CHAIN':
    case 'REMOTE_PAIR':
    case 'TURBOT_FISH':
      return findChain(s, type);
    case 'SKYSCRAPER':
      return findSkyscraper(s);
    case 'TWO_STRING_KITE':
      return findTwoStringKite(s);
    case 'EMPTY_RECTANGLE':
      return findEmptyRectangle(s);
    case 'UNIQUENESS_1':
    case 'UNIQUENESS_2':
    case 'UNIQUENESS_3':
    case 'UNIQUENESS_4':
    case 'UNIQUENESS_5':
    case 'UNIQUENESS_6':
    case 'HIDDEN_RECTANGLE':
    case 'AVOIDABLE_RECTANGLE_1':
    case 'AVOIDABLE_RECTANGLE_2':
      return findUniqueness(s, type);
    case 'X_WING':
    case 'SWORDFISH':
    case 'JELLYFISH':
    case 'FINNED_X_WING':
    case 'FINNED_SWORDFISH':
    case 'FINNED_JELLYFISH':
    case 'SASHIMI_X_WING':
    case 'SASHIMI_SWORDFISH':
    case 'SASHIMI_JELLYFISH':
    case 'FRANKEN_X_WING':
    case 'FRANKEN_SWORDFISH':
    case 'FINNED_FRANKEN_X_WING':
    case 'FINNED_FRANKEN_SWORDFISH':
      return findFish(s, type);
    case 'ALS_XZ':
      return findAlsXZ(s);
    case 'ALS_XY_WING':
      return findAlsXYWing(s);
    case 'ALS_XY_CHAIN':
      return findAlsXYChain(s);
    case 'SIMPLE_COLORS':
      return findSimpleColors(s);
    case 'MULTI_COLORS':
      return findMultiColors(s);
    case 'SUE_DE_COQ':
      return findSueDeCoq(s);
    case 'XY_WING':
      return findWing(s, false);
    case 'XYZ_WING':
      return findWing(s, true);
    case 'W_WING':
      return findWWing(s);
    case 'FORCING_CHAIN':
      return findForcingChain(s);
    case 'NICE_LOOP':
    case 'GROUPED_NICE_LOOP':
      return findNiceLoop(s, type);
    case 'BRUTE_FORCE':
      return bruteForce(s, solution);
    default:
      return fromSudokui(s, type);
  }
}

/** a step played as HoDoKu's doStep plays it: removals in their order, then the cells set */
export function applyRaterStep(s: HodokuSudoku, step: RaterStep): void {
  for (const [c, d] of step.elim) s.delCandidate(c, d);
  for (const [c, d] of step.place) s.setCell(c, d);
}

export interface HodokuRating {
  score: number;
  level: HodokuLevel;
  steps: RaterStep[];
}

/** the rater's level and score for a puzzle with one solution; null otherwise */
export function rateHodoku(puzzle: string): HodokuRating | null {
  const g = parseGrid(puzzle);
  const solution = g && solve(g);
  if (!solution) return null;
  const s = HodokuSudoku.fromString(puzzle);
  const steps: RaterStep[] = [];
  let score = 0;
  let level: HodokuLevel = 'Easy';
  while (!s.isSolved()) {
    let taken: RaterStep | null = null;
    for (const cfg of HODOKU_STEPS) {
      taken = findRaterStep(s, cfg.type, solution.values);
      if (!taken) continue;
      score += cfg.price;
      if (HODOKU_LEVELS.indexOf(cfg.level) > HODOKU_LEVELS.indexOf(level)) level = cfg.level;
      break;
    }
    if (!taken || steps.length > 1000) return null;
    applyRaterStep(s, taken);
    steps.push(taken);
  }
  return { score, level: hodokuLevel(level, score), steps };
}

/** a step as HoDoKu prints its effects, for comparing paths: "r1c2=3" or "r1c2<>3, …" */
export function describeRaterStep(step: RaterStep): string {
  const place = step.place.map(([c, d]) => `${cellName(c)}=${d}`);
  const elim = [...new Set(step.elim.map(([c, d]) => `${cellName(c)}<>${d}`))];
  return `${step.type}: ${[...place, ...elim].join(', ')}`;
}
