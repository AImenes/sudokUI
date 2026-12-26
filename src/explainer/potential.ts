// Project: Sudoku Explainer
// Copyright (C) 2006-2007 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
//
// Ported to TypeScript and changed for sudokUI (github.com/AImenes/sudokUI) in
// December 2026, from SukakuExplainer 1.18.1 (commit 362854e), classes
// Potential, FullChain and ChainingHint: of ChainingHint only
// getLengthDifficulty. The notice named the Lesser General Public License
// (LGPL). Section 3 of the LGPL 2.1 allows the GNU General Public License,
// version 3, in its place, and this copy is under that one: see LICENSE. No
// warranty.
//
// The links of a chain, for the Explainer-compatible rater. Frozen: the module
// is meant to BE Sudoku Explainer 1.2.1, not to be improved.
//
// A Potential is a candidate that is "on" (the cell holds the value) or "off"
// (it does not). The Java compares them by cell, value and state only, never
// by what they were deduced from. Here that identity is one number, 0..1457:
//   candidate = cell * 9 + value - 1     (candidateId in hint.ts)
//   potential = candidate * 2, + 1 when on
// so potential ^ 1 is the same candidate in the other state. What a potential
// was deduced from is kept beside it, by whoever builds the chain.
import { cellName } from '../engine/board';

export const POTENTIALS = 81 * 9 * 2;

/** the cell (0..80) and the digit (0..8, value - 1) of a candidate */
export const CELL_OF = new Uint8Array(729);
export const DIGIT_OF = new Uint8Array(729);
for (let candidate = 0; candidate < 729; candidate++) {
  CELL_OF[candidate] = Math.floor(candidate / 9);
  DIGIT_OF[candidate] = candidate % 9;
}

/** Potential.Cause: what a potential was deduced by. HIDDEN + type is HiddenBlock, HiddenRow, HiddenColumn. */
export const NO_CAUSE = 0;
export const NAKED = 1;
export const HIDDEN = 2;
export const ADVANCED = 5;

/** Potential.toString(), then its state: "r1c2.3 on" */
export const potentialText = (potential: number) => `${candidateText(potential >> 1)} ${potential & 1 ? 'on' : 'off'}`;

/** Potential.toString(): "r1c2.3" */
export const candidateText = (candidate: number) => `${cellName(CELL_OF[candidate])}.${DIGIT_OF[candidate] + 1}`;

const lengths: number[] = [];

/**
 * ChainingHint.getLengthDifficulty: what a chain's length adds to its
 * rating, 0.1 each time complexity - 2 goes above 4, 6, 8, 12, 16, 24, 32...
 * It is added up as the Java adds it, so that the doubles are the same.
 */
export function lengthDifficulty(complexity: number): number {
  const known = lengths[complexity];
  if (known !== undefined) return known;
  let added = 0;
  let ceil = 4;
  let isOdd = false;
  while (complexity - 2 > ceil) {
    added += 0.1;
    ceil = Math.trunc(isOdd ? (ceil * 4) / 3 : (ceil * 3) / 2);
    isOdd = !isOdd;
  }
  return (lengths[complexity] = added);
}

/**
 * A chain found while searching another one, on the candidates the outer
 * chain had left (Potential.nestedChain). It counts in the outer chain's
 * complexity, once: two are the same when their whole chains are
 * (FullChain.equals), which `key` stands for.
 */
export interface NestedChain {
  complexity: number;
  key: string;
}

/**
 * a candidate that a rule takes away while a chain is followed
 * (Chaining.getAdvancedPotentials): what goes off, and what had to be off
 * before for the rule to apply
 */
export interface Leaning {
  potential: number;
  parents: readonly number[];
  nested: NestedChain | null;
}
