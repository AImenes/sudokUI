// Project: Sudoku Explainer
// Copyright (C) 2006-2007 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
//
// Project: Sudoku Explainer
// Copyright (C) 2006-2009 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
// this entry point by gsf @ www.sudoku.com/boards (The Player's Forum)
//
// Ported to TypeScript and changed for sudokUI (github.com/AImenes/sudokUI) in
// December 2026, from SukakuExplainer 1.18.1 (commit 362854e), classes Hint,
// DirectHint, IndirectHint, Rule, HintsAccumulator, HintProducer,
// HasParentPotentialHint, Cell and serate: of Cell only toFullString, and of
// serate only ratingToString. The first notice above is that of Hint,
// DirectHint, IndirectHint, Rule, HintsAccumulator, HintProducer,
// HasParentPotentialHint and Cell, the second that of serate. The notices
// named the Lesser General Public License (LGPL). Section 3 of the LGPL 2.1
// allows the GNU General Public License, version 3, in its place, and this
// copy is under that one: see LICENSE. No warranty.
//
// What a rule of the Explainer-compatible rater finds, and how it is played.
// Frozen: the module is meant to BE Sudoku Explainer 1.2.1, not to be
// improved.
import { cellName } from '../engine/board';
import type { ExplainerGrid } from './grid';

/** an entry of a hint's Map<Cell, BitSet>: the values (9-bit mask) that leave the cell */
export interface Removal {
  cell: number;
  values: number;
}

export interface ExplainerHint {
  /**
   * Rule.getDifficulty, as the very double the Java computes (7.0 + 0.1 + 0.1,
   * not 7.2): the chains are sorted by it, and the highest is kept, by
   * comparing doubles. tenthsOf turns it into what Explainer prints.
   */
  readonly difficulty: number;
  /** Hint.getCell: the cell the hint fills, -1 when it fills none */
  readonly cell: number;
  /** Hint.getValue: the value it is filled with, 0 when it fills none */
  readonly value: number;
  /**
   * IndirectHint.getRemovablePotentials, in the order the Java walks the map
   * (hashOrder where that is a HashMap). An entry may have an empty mask, as
   * in the Java's map. No hint but the direct ones comes without an entry
   * (IndirectHint.isWorth).
   */
  readonly removals: readonly Removal[];
  /**
   * Hint.toString(), character for character: paths are compared by it. It is
   * asked for after the hint is played, so it must not read the grid.
   */
  text(): string;
  /**
   * HasParentPotentialHint.getRuleParents, for the rules that chains lean on:
   * the candidates that `initial` has and `current` lost and that let the
   * rule apply, as candidateId numbers in the Java's order
   */
  ruleParents?(initial: ExplainerGrid, current: ExplainerGrid): number[];
}

/** a candidate as one number, 0..728 */
export const candidateId = (cell: number, value: number) => cell * 9 + value - 1;

/** for the hints that remove nothing (every DirectHint, and the direct modes of Locking and HiddenSet) */
export const NO_REMOVALS: readonly Removal[] = [];

/**
 * HintsAccumulator.add. True asks the rule to stop at once (the Java throws
 * InterruptedException): the solver does so at the first hint, a chain that
 * leans on other rules never does and gets every hint.
 */
export type AddHint = (hint: ExplainerHint) => boolean;

/**
 * HintProducer.getHints: every hint of the rule goes to `add`, in the Java's
 * order. Returns true when `add` asked to stop, so a rule passes it on:
 * `if (add(hint)) return true;`. The grid is left as it was.
 */
export type HintProducer = (grid: ExplainerGrid, add: AddHint) => boolean;

/** IndirectHint.apply and DirectHint.apply: the removals, then the cell filled */
export function applyHint(grid: ExplainerGrid, hint: ExplainerHint): void {
  for (const { cell, values } of hint.removals) grid.removeCandidates(cell, values);
  if (hint.cell >= 0) grid.setValue(hint.cell, hint.value);
}

/** Formatter.ratingToString, as a whole number of tenths: 72 for 7.2 */
export const tenthsOf = (difficulty: number) => Math.trunc((difficulty + 0.05) * 10);

/** a rating as Explainer prints it: "7.2" */
export const formatTenths = (tenths: number) => `${Math.trunc(tenths / 10)}.${tenths % 10}`;

/** Cell.toFullString(cells): "Cell r1c2", "Cells r1c2,r1c3" */
export const cellsText = (cells: readonly number[]) =>
  `${cells.length <= 1 ? 'Cell' : 'Cells'} ${cells.map(cellName).join(',')}`;
