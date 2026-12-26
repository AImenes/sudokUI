// Project: Sudoku Explainer
// Copyright (C) 2006-2007 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
//
// Ported to TypeScript and changed for sudokUI (github.com/AImenes/sudokUI) in
// December 2026, from SukakuExplainer 1.18.1 (commit 362854e), classes
// CommonTuples and Permutations. Permutations has no such notice; it says
// 'Code adapted from "Hacker's Delight" by Henry S. Warren, ISBN
// 0-201-91465-4'. The notice named the Lesser General Public License (LGPL).
// Section 3 of the LGPL 2.1 allows the GNU General Public License, version 3,
// in its place, and this copy is under that one: see LICENSE. No warranty.
//
// The tuples that the sets and the fish of the Explainer-compatible rater are
// searched with. Frozen: the module is meant to BE Sudoku Explainer 1.2.1, not
// to be improved.
import { COUNT } from './grid';

const made = new Map<number, readonly number[]>();

/**
 * Permutations: every mask of `bits` bits with `ones` of them set, in
 * increasing order, so {0,1}, {0,2}, {1,2}, {0,3} for pairs. At most 30 bits.
 */
export function permutations(ones: number, bits: number): readonly number[] {
  const key = ones * 32 + bits;
  let all = made.get(key);
  if (!all) {
    const list: number[] = [];
    if (bits > 0 && ones === 0) list.push(0);
    else if (ones <= bits)
      for (let mask = 2 ** ones - 1; mask > 0 && mask < 2 ** bits; ) {
        list.push(mask);
        const smallest = mask & -mask;
        const ripple = mask + smallest;
        mask = ripple | (((mask ^ ripple) >>> 2) / smallest);
      }
    made.set(key, (all = list));
  }
  return all;
}

/**
 * CommonTuples.searchCommonTuple: the union of the 9-bit masks when it has
 * `degree` bits and each mask has at least two; else 0
 */
export function commonTuple(masks: readonly number[], degree: number): number {
  let union = 0;
  for (const mask of masks) {
    if (COUNT[mask] <= 1) return 0;
    union |= mask;
  }
  return COUNT[union] === degree ? union : 0;
}

/** CommonTuples.searchCommonTupleLight: the same, each mask having at least one bit */
export function commonTupleLight(masks: readonly number[], degree: number): number {
  let union = 0;
  for (const mask of masks) {
    if (mask === 0) return 0;
    union |= mask;
  }
  return COUNT[union] === degree ? union : 0;
}
