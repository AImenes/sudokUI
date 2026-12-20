/**
 * The human-style solver: tries every enabled technique in SOLVE_ORDER
 * (cheapest first) to find the next step, applies steps, and rates whole
 * puzzles by summing per-technique scores along the solve path — the same
 * model HoDoKu uses. This is the single integration point for technique
 * finders; see `ratings.ts` for the catalogue and `techniques/` for finders.
 */
import { Grid, cloneGrid, setValue, bit, isSolved, isBroken, cellName, parseGrid } from './board';
import { solve } from './bruteForce';
import { Step, withHouses, type AcceptEliminations } from './steps';
import { tr } from './text';
import { Tech, TECHS, Level, LEVELS, LEVEL_MAX_SCORE, SOLVE_ORDER, maxLevel } from './ratings';
import { findFullHouse, findNakedSingle, findHiddenSingle } from './techniques/singles';
import { findLockedCandidates1, findLockedCandidates2 } from './techniques/intersections';
import { findNakedSubset, findHiddenSubset } from './techniques/subsets';
import { findBasicFish, findFinnedFish } from './techniques/fish';
import { findTurbotFamily, findEmptyRectangle } from './techniques/singleDigit';
import { findXYWing, findXYZWing, findWWing } from './techniques/wings';
import { findRemotePair, findXChain, findXYChain } from './techniques/chains';
import { findSimpleColors, findMultiColors } from './techniques/coloring';
import {
  findUniqueness,
  findBugPlus1,
  findHiddenRectangle,
  findAvoidableRectangle
} from './techniques/uniqueness';
import {
  findAlsXz,
  findWxyzWing,
  findDeathBlossom,
  findAlsXyWing,
  findAlsXyChain
} from './techniques/als';
import { findFrankenFish } from './techniques/complexFish';
import { findFinnedFrankenFish } from './techniques/finnedFranken';
import { findAlignedPairExclusion } from './techniques/ape';
import { findPatternOverlay } from './techniques/templates';
import { findExocet, findDoubleExocet } from './techniques/exocet';
import { findNishio, findCellForcing, findUnitForcing, findDigitForcing, findForcingNet } from './techniques/forcing';
import { findSueDeCoq } from './techniques/sueDeCoq';
import { findMedusa3d } from './techniques/medusa';
import { findChuteRemotePair } from './techniques/chuteRemotePair';
import { findExtendedRectangle } from './techniques/extendedRectangle';
import { findXCycles } from './techniques/xCycles';
import { findAic, findNiceLoop } from './techniques/aic';
import { findGroupedXCycles } from './techniques/groupedXCycles';
import { findGroupedAic, findAlsAic, findGroupedNiceLoop } from './techniques/groupedAic';
import { findFireworks } from './techniques/fireworks';
import { findTridagon } from './techniques/tridagon';

type Finder = (g: Grid, accept?: AcceptEliminations) => Step | null;

const FINDERS: Partial<Record<Tech, Finder>> = {
  FULL_HOUSE: findFullHouse,
  NAKED_SINGLE: findNakedSingle,
  HIDDEN_SINGLE: findHiddenSingle,
  LOCKED_PAIR: (g, accept) => findNakedSubset(g, 2, true, accept),
  LOCKED_TRIPLE: (g, accept) => findNakedSubset(g, 3, true, accept),
  LOCKED_CANDIDATES_1: findLockedCandidates1,
  LOCKED_CANDIDATES_2: findLockedCandidates2,
  NAKED_PAIR: (g, accept) => findNakedSubset(g, 2, false, accept),
  NAKED_TRIPLE: (g, accept) => findNakedSubset(g, 3, false, accept),
  HIDDEN_PAIR: (g, accept) => findHiddenSubset(g, 2, accept),
  HIDDEN_TRIPLE: (g, accept) => findHiddenSubset(g, 3, accept),
  NAKED_QUADRUPLE: (g, accept) => findNakedSubset(g, 4, false, accept),
  HIDDEN_QUADRUPLE: (g, accept) => findHiddenSubset(g, 4, accept),
  X_WING: (g, accept) => findBasicFish(g, 2, accept),
  SWORDFISH: (g, accept) => findBasicFish(g, 3, accept),
  JELLYFISH: (g, accept) => findBasicFish(g, 4, accept),
  SQUIRMBAG: (g, accept) => findBasicFish(g, 5, accept),
  WHALE: (g, accept) => findBasicFish(g, 6, accept),
  LEVIATHAN: (g, accept) => findBasicFish(g, 7, accept),
  REMOTE_PAIR: findRemotePair,
  CHUTE_REMOTE_PAIR: findChuteRemotePair,
  BUG_PLUS_1: findBugPlus1,
  SKYSCRAPER: (g, accept) => findTurbotFamily(g, 'SKYSCRAPER', accept),
  TWO_STRING_KITE: (g, accept) => findTurbotFamily(g, 'TWO_STRING_KITE', accept),
  TURBOT_FISH: (g, accept) => findTurbotFamily(g, 'TURBOT_FISH', accept),
  EMPTY_RECTANGLE: findEmptyRectangle,
  W_WING: findWWing,
  XY_WING: findXYWing,
  XYZ_WING: findXYZWing,
  WXYZ_WING: findWxyzWing,
  UNIQUENESS_1: (g) => findUniqueness(g, 1),
  UNIQUENESS_2: (g) => findUniqueness(g, 2),
  UNIQUENESS_3: (g) => findUniqueness(g, 3),
  UNIQUENESS_4: (g) => findUniqueness(g, 4),
  UNIQUENESS_5: (g) => findUniqueness(g, 5),
  UNIQUENESS_6: (g) => findUniqueness(g, 6),
  HIDDEN_RECTANGLE: findHiddenRectangle,
  AVOIDABLE_RECTANGLE_1: (g) => findAvoidableRectangle(g, 1),
  AVOIDABLE_RECTANGLE_2: (g) => findAvoidableRectangle(g, 2),
  FINNED_X_WING: (g, accept) => findFinnedFish(g, 2, false, accept),
  SASHIMI_X_WING: (g, accept) => findFinnedFish(g, 2, true, accept),
  FINNED_SWORDFISH: (g, accept) => findFinnedFish(g, 3, false, accept),
  SASHIMI_SWORDFISH: (g, accept) => findFinnedFish(g, 3, true, accept),
  FINNED_JELLYFISH: (g, accept) => findFinnedFish(g, 4, false, accept),
  SASHIMI_JELLYFISH: (g, accept) => findFinnedFish(g, 4, true, accept),
  EXTENDED_RECTANGLE: findExtendedRectangle,
  SUE_DE_COQ: findSueDeCoq,
  SIMPLE_COLORS: findSimpleColors,
  MULTI_COLORS: findMultiColors,
  MEDUSA_3D: findMedusa3d,
  X_CHAIN: (g) => findXChain(g),
  X_CYCLES: (g) => findXCycles(g),
  GROUPED_X_CYCLES: (g) => findGroupedXCycles(g),
  NICE_LOOP: (g) => findNiceLoop(g),
  GROUPED_NICE_LOOP: (g) => findGroupedNiceLoop(g),
  // one engine, two places: groups only right after the Grouped Nice Loop,
  // at its price; with almost locked sets after the ALS techniques
  AIC_GROUPED: (g) => findGroupedAic(g),
  AIC_ALS: (g) => findAlsAic(g),
  FIREWORKS: findFireworks,
  TRIDAGON: findTridagon,
  XY_CHAIN: (g) => findXYChain(g),
  ALS_XZ: findAlsXz,
  ALS_XY_WING: findAlsXyWing,
  ALS_XY_CHAIN: findAlsXyChain,
  AIC: (g) => findAic(g),
  DEATH_BLOSSOM: findDeathBlossom,
  FRANKEN_X_WING: (g) => findFrankenFish(g, 2),
  FRANKEN_SWORDFISH: (g) => findFrankenFish(g, 3),
  FINNED_FRANKEN_X_WING: (g) => findFinnedFrankenFish(g, 2),
  FINNED_FRANKEN_SWORDFISH: (g) => findFinnedFrankenFish(g, 3),
  ALIGNED_PAIR_EXCLUSION: findAlignedPairExclusion,
  EXOCET: findExocet,
  DOUBLE_EXOCET: findDoubleExocet, // disabled by default: line elims are a naked quad
  FORCING_NET: findForcingNet,
  PATTERN_OVERLAY: (g) => findPatternOverlay(g),
  DIGIT_FORCING_CHAIN: findDigitForcing,
  NISHIO_FORCING_CHAIN: findNishio,
  CELL_FORCING_CHAIN: findCellForcing,
  UNIT_FORCING_CHAIN: findUnitForcing
};

/** The finders Scan can run. Brute Force is a solve-path fallback only. */
export const SCAN_TECHS = SOLVE_ORDER.filter((tech) => FINDERS[tech]);

/** Find the next step in HoDoKu order. Never returns BRUTE_FORCE. */
export function findNextStep(g: Grid, order: Tech[] = SOLVE_ORDER): Step | null {
  for (const tech of order) {
    const finder = FINDERS[tech];
    if (!finder) continue;
    const step = withHouses(finder(g), g);
    if (step) return step;
  }
  return null;
}

/**
 * The step the solver's finder for one technique returns in this position
 * (its first instance), or null. For practice, finders that can
 * cheaply check more instances can skip unrelated eliminations.
 * Always check the result too, including for single-result finders.
 */
export function findStep(tech: Tech, g: Grid, accept?: AcceptEliminations): Step | null {
  const step = FINDERS[tech]?.(g, accept);
  return step && (!accept || accept(step.eliminations)) ? withHouses(step, g) : null;
}

/**
 * Every technique that fires in this exact position, cheapest first — one
 * step per technique. The solve path always takes the cheapest, but a human
 * may prefer the pattern they are better at spotting; this shows the whole
 * menu. Runs every enabled finder once, so expect ~100–400 ms on hard
 * positions.
 */
export function findAllSteps(g: Grid, order: Tech[] = SOLVE_ORDER): Step[] {
  const out: Step[] = [];
  for (const tech of order) {
    const finder = FINDERS[tech];
    if (!finder) continue;
    const step = withHouses(finder(g), g);
    if (step) out.push(step);
  }
  return out;
}

/** Apply a step to the grid: eliminations strip candidate bits, placements
 *  set values (which also strips the digit from all peers). */
export function applyStep(g: Grid, step: Step): void {
  for (const { cell, digit } of step.eliminations) g.cands[cell] &= ~bit(digit);
  for (const { cell, digit } of step.placements) setValue(g, cell, digit);
}

export interface Rating {
  score: number;
  level: Level;
  steps: Step[];
  /** technique -> occurrence count */
  techniques: Partial<Record<Tech, number>>;
  solvable: boolean; // solvable with implemented techniques (no brute force)
}

/**
 * Where a rating may stop early. A puzzle's level only ever rises along the
 * solve path, so once it is past the level a caller wants there is nothing
 * left to learn; likewise a practice puzzle is lost the moment a step
 * harder than the target technique comes before the target (it could no
 * longer need the technique cleanly, see `cleanTechniques`). The generator
 * uses this: most of the time rating a puzzle goes to puzzles nobody asked
 * for, and the hardest ones cost the most to rate.
 */
export interface RatingLimit {
  /** stop as soon as the level exceeds this one */
  maxLevel?: Level;
  /** stop at the first step harder than this technique before the technique itself */
  cleanTech?: Tech;
}

/**
 * The level of a path so far, as HoDoKu's SudokuSolver.solve sets it: the
 * highest level of the techniques used, raised a level at a time while the
 * score is above that level's maximum. Monotone in both inputs, which is
 * what lets a rating stop early.
 */
export function levelOf(techLevel: Level, score: number): Level {
  let li = LEVELS.indexOf(techLevel);
  while (li < LEVELS.length - 1 && score > LEVEL_MAX_SCORE[LEVELS[li]]) li++;
  return LEVELS[li];
}

/**
 * Rate a puzzle HoDoKu-style: solve with the cheapest applicable technique
 * each step, sum the scores, and derive the difficulty level. With a
 * `limit`, returns null as soon as the puzzle is past it.
 */
export function ratePuzzle(
  input: Grid | string,
  order: Tech[] = SOLVE_ORDER,
  limit?: RatingLimit
): Rating | null {
  const start = typeof input === 'string' ? parseGrid(input) : cloneGrid(input);
  if (!start) return null;
  const solution = solve(start);
  if (!solution) return null;

  const g = start;
  const steps: Step[] = [];
  const techniques: Partial<Record<Tech, number>> = {};
  let score = 0;
  // HoDoKu starts every puzzle at Easy
  let level: Level = 'Easy';
  let solvable = true;
  const maxLevelIndex = limit?.maxLevel ? LEVELS.indexOf(limit.maxLevel) : -1;
  const cleanIndex = limit?.cleanTech ? TECHS[limit.cleanTech].index : -1;
  let cleanSeen = false;

  while (!isSolved(g)) {
    if (isBroken(g)) return null;
    let step = findNextStep(g, order);
    if (!step) {
      // brute-force fallback: place one digit from the real solution
      solvable = false;
      let cell = -1;
      for (let c = 0; c < 81; c++) {
        if (g.values[c] === 0) {
          cell = c;
          break;
        }
      }
      step = {
        tech: 'BRUTE_FORCE',
        placements: [{ cell, digit: solution.values[cell] }],
        eliminations: [],
        description: tr`Brute force: set ${cellName(cell)} to ${solution.values[cell]}.`
      };
    }
    applyStep(g, step);
    steps.push(step);
    techniques[step.tech] = (techniques[step.tech] ?? 0) + 1;
    const info = TECHS[step.tech];
    score += info.score;
    level = maxLevel(level, info.level);
    if (steps.length > 400) return null; // safety
    if (maxLevelIndex >= 0 && LEVELS.indexOf(levelOf(level, score)) > maxLevelIndex) {
      return null;
    }
    if (cleanIndex >= 0 && !cleanSeen) {
      if (info.index === cleanIndex) cleanSeen = true;
      else if (info.index > cleanIndex) return null;
    }
  }

  return { score, level: levelOf(level, score), steps, techniques, solvable };
}
