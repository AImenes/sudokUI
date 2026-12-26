// Project: Sudoku Explainer
// Copyright (C) 2006-2009 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
//
// Project: Sudoku Explainer
// Copyright (C) 2006-2007 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
//
// Ported to TypeScript and changed for sudokUI (github.com/AImenes/sudokUI) in
// December 2026, from SukakuExplainer 1.18.1 (commit 362854e), classes Solver,
// SingleHintAccumulator and SolvingTechnique: the list of rules in Solver's
// constructor, and its getSingleHint and getDifficulty, for a plain sudoku.
// The first notice above is that of Solver, the second that of
// SingleHintAccumulator and SolvingTechnique. The notices named the Lesser
// General Public License (LGPL). Section 3 of the LGPL 2.1 allows the GNU
// General Public License, version 3, in its place, and this copy is under that
// one: see LICENSE. No warranty.
//
// The Explainer-compatible rater: a puzzle's ER, EP and ED as Sudoku Explainer
// 1.2.1 gives them. The original 1.2.1 was not run: the port was checked
// against SukakuExplainer 1.18.1, set to the rules and ratings of 1.2.1
// (README.md says how). The last three rules, NestedForcingChain 4.1 to 4.3,
// may be the later program's own: an older form of them, rated 11.0 and up, is
// commented out in its source. No puzzle measured so far comes to them.
//
// At each step the first hint of the first rule that finds one is played,
// and the hint's rating is what the step costs:
//   ER  the highest rating on the path
//   EP  the highest up to and including the first cell filled ("pearl")
//   ED  the rating of the first step ("diamond")
//
// The app reaches this module through one file only,
// src/state/seRatingWorker.ts. It is never used for hints. Frozen: the module
// is meant to BE Sudoku Explainer 1.2.1, not to be improved. Nothing of
// sudokUI's engine is used but the tables and names of src/engine/board.ts, so
// a change to the engine's finders cannot change this rating.
import { Clock, OutOfTime } from './clock';
import { ExplainerGrid } from './grid';
import { applyHint, tenthsOf, type ExplainerHint, type HintProducer, type Removal } from './hint';
import { hiddenSingle, nakedSingle } from './singles';
import { directLocking, locking } from './locking';
import { directHiddenSet, hiddenSet } from './hiddenSet';
import { nakedSet } from './nakedSet';
import { countSolutions } from './solutions';
import { fish } from './fish';
import { xyWing } from './wings';
import { uniqueLoops } from './uniqueLoops';
import { bivalueGrave } from './bivalueGrave';
import { dynamicChains, forcingChainsAndCycles, multipleChains, nishioChains } from './chaining';
import { alignedPairExclusion, alignedTripletExclusion } from './alignedExclusion';

export interface ExplainerRule {
  /** the Java's SolvingTechnique; NestedForcingChain is there six times, told apart by level and nesting limit */
  technique: string;
  /** the lowest rating a hint of this rule can have, in tenths; it never falls along the list */
  floor: number;
  /** the rule for one puzzle: the Java makes its rules anew for each, and the chains keep state between steps */
  make: (clock: Clock) => HintProducer;
}

/** Solver's constructor with revisedRating 0: the rules in the order they are asked */
export const EXPLAINER_RULES: readonly ExplainerRule[] = [
  { technique: 'HiddenSingle', floor: 10, make: () => hiddenSingle },
  { technique: 'DirectPointing', floor: 17, make: () => directLocking },
  { technique: 'DirectHiddenPair', floor: 20, make: () => directHiddenSet(2) },
  { technique: 'NakedSingle', floor: 23, make: () => nakedSingle },
  { technique: 'DirectHiddenTriplet', floor: 25, make: () => directHiddenSet(3) },
  { technique: 'PointingClaiming', floor: 26, make: () => locking },
  { technique: 'NakedPair', floor: 30, make: () => nakedSet(2) },
  { technique: 'XWing', floor: 32, make: () => fish(2) },
  { technique: 'HiddenPair', floor: 34, make: () => hiddenSet(2) },
  { technique: 'NakedTriplet', floor: 36, make: () => nakedSet(3) },
  { technique: 'Swordfish', floor: 38, make: () => fish(3) },
  { technique: 'HiddenTriplet', floor: 40, make: () => hiddenSet(3) },
  { technique: 'XYWing', floor: 42, make: () => xyWing(false) },
  { technique: 'XYZWing', floor: 44, make: () => xyWing(true) },
  { technique: 'UniqueLoop', floor: 45, make: () => uniqueLoops },
  { technique: 'NakedQuad', floor: 50, make: () => nakedSet(4) },
  { technique: 'Jellyfish', floor: 52, make: () => fish(4) },
  { technique: 'HiddenQuad', floor: 54, make: () => hiddenSet(4) },
  { technique: 'BivalueUniversalGrave', floor: 56, make: () => bivalueGrave },
  { technique: 'AlignedPairExclusion', floor: 62, make: () => alignedPairExclusion },
  { technique: 'ForcingChainCycle', floor: 65, make: forcingChainsAndCycles },
  { technique: 'AlignedTripletExclusion', floor: 75, make: () => alignedTripletExclusion }, // AlignedExclusion(3)
  { technique: 'NishioForcingChain', floor: 75, make: nishioChains },
  { technique: 'MultipleForcingChain', floor: 80, make: multipleChains },
  { technique: 'DynamicForcingChain', floor: 85, make: (clock) => dynamicChains(clock, 0) },
  { technique: 'DynamicForcingChainPlus', floor: 90, make: (clock) => dynamicChains(clock, 1) },
  { technique: 'NestedForcingChain 2', floor: 95, make: (clock) => dynamicChains(clock, 2) },
  { technique: 'NestedForcingChain 3', floor: 100, make: (clock) => dynamicChains(clock, 3) },
  { technique: 'NestedForcingChain 4', floor: 105, make: (clock) => dynamicChains(clock, 4) },
  { technique: 'NestedForcingChain 4.1', floor: 105, make: (clock) => dynamicChains(clock, 4, 1) },
  { technique: 'NestedForcingChain 4.2', floor: 105, make: (clock) => dynamicChains(clock, 4, 2) },
  { technique: 'NestedForcingChain 4.3', floor: 105, make: (clock) => dynamicChains(clock, 4, 3) }
];

/** "Beyond solver": the rating when no rule finds anything */
const BEYOND = 200;

export interface ExplainerStep {
  /** the rule's technique, as in EXPLAINER_RULES */
  technique: string;
  /** the step's rating in tenths: 72 for 7.2 */
  tenths: number;
  /** what Explainer calls the step: "Naked Pair: Cells r1c1,r1c2: 3,4 in row" */
  text: string;
  /** the cell filled, or -1 */
  cell: number;
  /** the value it is filled with, or 0 */
  value: number;
  removals: readonly Removal[];
}

export interface ExplainerRating {
  /** the rating as Explainer prints it: 7.2; 20 when Explainer's rules do not solve the puzzle; 0 for a grid that is full already */
  er: number;
  /** 0 when no cell was filled before the end */
  ep: number;
  /** 0 when there was no step */
  ed: number;
  steps: ExplainerStep[];
  /**
   * true when the limit or the time budget stopped the rating: `er` is then
   * only a lower bound, `ep` and `ed` are final if not 0, `steps` the path so
   * far. When there are no steps either, the budget may have run out before
   * the puzzle was known to have one solution.
   */
  atLeast: boolean;
}

export interface ExplainerOptions {
  /** stop as soon as ER is known to be above this rating (7.2, say) */
  limit?: number;
  /** stop after about this many milliseconds, the check for one solution included */
  budgetMs?: number;
}

/**
 * The cells of a puzzle's text, by position: 81 digits and dots with anything
 * between them (nine lines, say); or else, as Explainer reads a line, the
 * first 81 characters, where whatever is not 1 to 9 is an empty cell. null
 * when there are fewer.
 */
function cellsOf(puzzle: string): string | null {
  const plain = puzzle.replace(/[^0-9.]/g, '');
  const cells = plain.length === 81 ? plain : puzzle.replace(/[\r\n]/g, '');
  return cells.length < 81 ? null : cells;
}

/**
 * Explainer's rating for a puzzle, or null when the text has fewer than 81
 * cells or the puzzle does not have exactly one solution. A rating with
 * `atLeast` false is the same with any limit and any budget.
 */
export function rateExplainer(puzzle: string, options: ExplainerOptions = {}): ExplainerRating | null {
  const clock = new Clock(options.budgetMs);
  const cells = cellsOf(puzzle);
  if (cells === null) return null;
  const grid = ExplainerGrid.fromString(cells);
  const limit = options.limit === undefined ? Infinity : Math.round(options.limit * 10);
  const rules = EXPLAINER_RULES.map((rule) => ({ ...rule, produce: rule.make(clock) }));
  const steps: ExplainerStep[] = [];
  // the Java's doubles, compared as it compares them
  let difficulty = 0;
  let pearl = 0;
  let diamond = 0;
  const result = (er: number, atLeast: boolean): ExplainerRating => ({
    er: er / 10,
    ep: tenthsOf(pearl) / 10,
    ed: tenthsOf(diamond) / 10,
    steps,
    atLeast
  });

  try {
    if (countSolutions(grid, 2, clock) !== 1) return null;
  } catch (error) {
    if (error instanceof OutOfTime) return result(EXPLAINER_RULES[0].floor, true);
    throw error;
  }
  while (!grid.isSolved()) {
    let hint: ExplainerHint | null = null;
    let technique = '';
    for (const rule of rules) {
      // no rule from here on can find anything cheaper, so ER is at least this
      const bound = Math.max(tenthsOf(difficulty), rule.floor);
      if (bound > limit) return result(bound, true);
      try {
        clock.checkNow();
        rule.produce(grid, (found) => {
          hint = found;
          return true;
        });
      } catch (error) {
        if (error instanceof OutOfTime) return result(bound, true);
        throw error;
      }
      technique = rule.technique;
      if (hint) break;
    }
    if (!hint) return result(BEYOND, false);
    // the callback above sets it, which the compiler does not see
    const taken: ExplainerHint = hint;
    if (taken.difficulty > difficulty) difficulty = taken.difficulty;
    applyHint(grid, taken);
    steps.push({
      technique,
      tenths: tenthsOf(taken.difficulty),
      text: taken.text(),
      cell: taken.cell,
      value: taken.value,
      removals: taken.removals
    });
    if (pearl === 0) {
      if (diamond === 0) diamond = difficulty;
      if (taken.cell >= 0) pearl = difficulty;
    }
  }
  return result(tenthsOf(difficulty), false);
}
