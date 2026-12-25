// Project: Sudoku Explainer
// Copyright (C) 2006-2007 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
//
// Ported to TypeScript and changed for sudokUI (github.com/AImenes/sudokUI) in
// December 2026, from SukakuExplainer 1.18.1 (commit 362854e), class Chaining:
// its constructor, getDifficulty, getHints and getAdvancedPotentials, without
// its threads. The notice named the Lesser General Public License (LGPL).
// Section 3 of the LGPL 2.1 allows the GNU General Public License, version 3,
// in its place, and this copy is under that one: see LICENSE. No warranty.
//
// The chaining rules of the Explainer-compatible rater, from cycles (6.5) to
// chains that lean on chains (11 and up). Frozen: the module is meant to BE
// Sudoku Explainer 1.2.1, not to be improved.
import type { Clock } from './clock';
import { fish } from './fish';
import { LOWEST, type ExplainerGrid } from './grid';
import { hiddenSet } from './hiddenSet';
import type { HintProducer } from './hint';
import { locking } from './locking';
import { MultipleChains } from './multipleChains';
import { nakedSet } from './nakedSet';
import type { Leaning } from './potential';
import { SingleChains } from './singleChains';

/** the hints of a rule that `source` did not have yet, as the potentials they turn off */
type LeanOn = (grid: ExplainerGrid, source: ExplainerGrid) => Leaning[];

/** Chaining(false, false, false, 0, ...): bidirectional cycles and forcing chains, 6.5 to 7.x */
export function forcingChainsAndCycles(clock: Clock): HintProducer {
  const chains = new SingleChains(clock);
  return (grid, add) => {
    const hint = chains.first(grid);
    return hint !== null && add(hint);
  };
}

/** Chaining(false, true, true, 0, ...): 7.5 and up */
export const nishioChains = (clock: Clock) =>
  producer(new MultipleChains(clock, { isMultiple: false, isDynamic: true, isNishio: true, base: 7.5, lean: null }));

/** Chaining(true, false, false, 0, ...): 8.0 and up */
export const multipleChains = (clock: Clock) => producer(staticChains(clock));

/**
 * Chaining(true, true, false, level, false, nestingLimit): dynamic forcing
 * chains, 8.5 and up at level 0, and 0.5 more for each level. Level 1 leans
 * on the rules for pairs, intersections and X-wings; 2 on single chains too;
 * 3 on cell and region chains too; 4 on dynamic chains instead, which are of
 * level `nestingLimit` themselves.
 */
export const dynamicChains = (clock: Clock, level: number, nestingLimit = 0) =>
  producer(dynamic(clock, level, nestingLimit));

/** Chaining.getHints for the solver, which takes one hint and no more */
const producer =
  (chains: MultipleChains): HintProducer =>
  (grid, add) => {
    const hint = chains.first(grid);
    return hint !== null && add(hint);
  };

const staticChains = (clock: Clock) =>
  new MultipleChains(clock, { isMultiple: true, isDynamic: false, isNishio: false, base: 8.0, lean: null });

const dynamic = (clock: Clock, level: number, nestingLimit: number) =>
  new MultipleChains(clock, {
    isMultiple: true,
    isDynamic: true,
    isNishio: false,
    base: 8.5 + 0.5 * level,
    lean: level > 0 ? advanced(clock, level, nestingLimit) : null
  });

/**
 * Chaining.getAdvancedPotentials: all that the first of the other rules with
 * anything new to say takes away. The rules are made when first needed, as in
 * the Java: a chain that leans on chains is large.
 */
export function advanced(clock: Clock, level: number, nestingLimit = 0): LeanOn {
  const makers: (() => LeanOn)[] = [locking, hiddenSet(2), nakedSet(2), fish(2)].map((rule) => () => leanOn(rule));
  const single = () => {
    const chains = new SingleChains(clock);
    return (grid: ExplainerGrid, source: ExplainerGrid) => chains.leanings(grid, source);
  };
  const multiple = (chains: MultipleChains) => (grid: ExplainerGrid, source: ExplainerGrid) =>
    chains.leanings(grid, source);
  if (level >= 4) makers.push(() => multiple(dynamic(clock, nestingLimit, 0)));
  else {
    if (level >= 2) makers.push(single);
    if (level >= 3) makers.push(() => multiple(staticChains(clock)));
  }
  const rules: LeanOn[] = [];
  return (grid, source) => {
    for (let i = 0; i < makers.length; i++) {
      rules[i] ??= makers[i]();
      const result = rules[i](grid, source);
      if (result.length > 0) return result;
    }
    return [];
  };
}

/** a rule without chains, as a chain leans on it */
const leanOn =
  (rule: HintProducer): LeanOn =>
  (grid, source) => {
    const result: Leaning[] = [];
    rule(grid, (hint) => {
      // without parents the rule applied before the chain did anything: of no use to it
      const parents = hint.ruleParents!(source, grid).map((candidate) => candidate * 2);
      if (parents.length > 0)
        for (const { cell, values } of hint.removals)
          for (let m = values; m; m &= m - 1)
            result.push({ potential: (cell * 9 + LOWEST[m]) * 2, parents, nested: null });
      return false;
    });
    return result;
  };
