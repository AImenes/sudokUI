// Project: Sudoku Explainer
// Copyright (C) 2006-2007 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
//
// Ported to TypeScript and changed for sudokUI (github.com/AImenes/sudokUI) in
// December 2026, from SukakuExplainer 1.18.1 (commit 362854e), classes Locking
// and DirectLockingHint. The notice named the Lesser General Public License
// (LGPL). Section 3 of the LGPL 2.1 allows the GNU General Public License,
// version 3, in its place, and this copy is under that one: see LICENSE. No
// warranty.
//
// Pointing and claiming for the Explainer-compatible rater, in both modes:
// direct (the intersections that at once leave a hidden single) and indirect
// (all that remove something). The indirect hint is in lockingHint.ts. Frozen:
// the module is meant to BE Sudoku Explainer 1.2.1, not to be improved.
import {
  BLOCK,
  COLUMN,
  COMMON_POSITIONS,
  COUNT,
  LOWEST,
  REGION_CELLS,
  REGION_TYPE_NAMES,
  ROW,
  type ExplainerGrid
} from './grid';
import { NO_REMOVALS, cellsText, type HintProducer, type Removal } from './hint';
import { hashOrder } from './javaOrder';
import { lockingHint } from './lockingHint';

/** Locking.getHints(grid, accu): the pairs of region types, in order */
const TYPE_PAIRS = [
  [BLOCK, COLUMN],
  [BLOCK, ROW],
  [COLUMN, BLOCK],
  [ROW, BLOCK]
];

/** the regions of a type that cross a region, at region * 3 + type */
const CROSSING: readonly (readonly number[])[] = Array.from({ length: 27 * 3 }, (_, at) =>
  Array.from({ length: 9 }, (_, i) => (at % 3) * 9 + i).filter(
    (other) => COMMON_POSITIONS[Math.floor(at / 3) * 27 + other] !== 0
  )
);

/**
 * Locking.getHints(grid, type1, type2, accu), for all its type pairs: calls
 * `visit` for each value whose two or more positions in region1 all lie in
 * region2, in the Java's order. Stops, with true, when `visit` returns true.
 */
function walkLocked(
  grid: ExplainerGrid,
  visit: (region1: number, region2: number, value: number) => boolean
): boolean {
  for (const [type1, type2] of TYPE_PAIRS)
    for (let value = 1; value <= 9; value++)
      for (let region1 = type1 * 9; region1 < type1 * 9 + 9; region1++) {
        const positions = grid.positionsOf(region1, value);
        // two regions share three cells, so more than three positions cannot all lie in region2
        if (COUNT[positions] < 2 || COUNT[positions] > 3) continue;
        for (const region2 of CROSSING[region1 * 3 + type2]) {
          if (positions & ~COMMON_POSITIONS[region1 * 27 + region2]) continue;
          if (visit(region1, region2, value)) return true;
        }
      }
  return false;
}

/**
 * the `cells` of Locking.createLockingHint: the cells of region2 that lie in
 * region1 and hold the value, by their position in region2
 */
function lockedCells(grid: ExplainerGrid, region1: number, region2: number, value: number): number[] {
  const both = grid.positionsOf(region2, value) & COMMON_POSITIONS[region2 * 27 + region1];
  return REGION_CELLS[region2].filter((_, i) => both & (1 << i));
}

/**
 * Locking in direct mode (Locking.lookForFollowingHiddenSingles): 1.7 from a
 * block, 1.9 from a line. In a sound position the 1.9 never comes first: the
 * block beside the line then holds a hidden single or a direct pointing.
 */
export const directLocking: HintProducer = (grid, add) =>
  walkLocked(grid, (region1, region2, value) => {
    const type1 = Math.floor(region1 / 9);
    for (let region3 = type1 * 9; region3 < type1 * 9 + 9; region3++) {
      const common = COMMON_POSITIONS[region3 * 27 + region2];
      if (region3 === region1 || common === 0) continue;
      const positions = grid.positionsOf(region3, value);
      if (COUNT[positions] < 2) continue;
      const left = positions & ~common;
      if (COUNT[left] !== 1) continue;
      const cells = lockedCells(grid, region1, region2, value);
      const stop = add({
        difficulty: type1 === BLOCK ? 1.7 : 1.9,
        cell: REGION_CELLS[region3][LOWEST[left]],
        value,
        removals: NO_REMOVALS,
        text: () =>
          `Direct ${type1 === BLOCK ? 'Pointing' : 'Claiming'}: ${cellsText(cells)}: ${value}` +
          ` of ${REGION_TYPE_NAMES[type1]} in ${REGION_TYPE_NAMES[Math.floor(region2 / 9)]}`
      });
      if (stop) return true;
    }
    return false;
  });

/**
 * Locking in indirect mode: pointing 2.6, claiming 2.8. The value leaves the
 * cells of region2 outside region1.
 */
export const locking: HintProducer = (grid, add) =>
  walkLocked(grid, (region1, region2, value) => {
    const others = grid.positionsOf(region2, value) & ~COMMON_POSITIONS[region2 * 27 + region1];
    if (others === 0) return false;
    const removals: Removal[] = [];
    for (let m = others; m; m &= m - 1)
      removals.push({ cell: REGION_CELLS[region2][LOWEST[m]], values: 1 << (value - 1) });
    const cells = lockedCells(grid, region1, region2, value);
    return add(
      lockingHint(
        [region1],
        [region2],
        value,
        cells,
        hashOrder(removals, (r) => r.cell)
      )
    );
  });
