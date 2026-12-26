// Project: Sudoku Explainer
// Copyright (C) 2006-2007 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
//
// Ported to TypeScript and changed for sudokUI (github.com/AImenes/sudokUI) in
// December 2026, from SukakuExplainer 1.18.1 (commit 362854e), classes
// HiddenSet, DirectHiddenSetHint and HiddenSetHint. The notice named the
// Lesser General Public License (LGPL). Section 3 of the LGPL 2.1 allows the
// GNU General Public License, version 3, in its place, and this copy is under
// that one: see LICENSE. No warranty.
//
// Hidden pairs, triplets and quads for the Explainer-compatible rater, in both
// modes: direct (the sets that at once leave a hidden single in their region)
// and indirect (all that remove something). Frozen: the module is meant to BE
// Sudoku Explainer 1.2.1, not to be improved.
import { digitsOf } from '../engine/board';
import { BLOCK, COLUMN, COUNT, LOWEST, REGION_CELLS, REGION_TYPE_NAMES, ROW, type ExplainerGrid } from './grid';
import { NO_REMOVALS, candidateId, cellsText, type HintProducer, type Removal } from './hint';
import { hashOrder } from './javaOrder';
import { permutations } from './tuples';

const SET_NAMES = ['', '', 'Pair', 'Triplet', 'Quad'];
const RATINGS = [0, 0, 3.4, 4.0, 5.4];

/**
 * HiddenSet.getHints: calls `visit` for each `degree` values that share
 * exactly as many positions of a region, in the Java's order. `values` and
 * `positions` are 9-bit masks. Stops, with true, when `visit` returns true.
 */
function walkHiddenSets(
  grid: ExplainerGrid,
  degree: number,
  isDirect: boolean,
  visit: (region: number, values: number, positions: number) => boolean
): boolean {
  for (const type of [BLOCK, COLUMN, ROW])
    for (let region = type * 9; region < type * 9 + 9; region++) {
      // the values that can take part (the Java finds this out inside the loop, value by value)
      let able = 0;
      for (let v = 0; v < 9; v++) {
        const n = COUNT[grid.positions[region * 9 + v]];
        if (n >= 2 && n <= degree) able |= 1 << v;
      }
      if (COUNT[able] < degree) continue;
      const empty = grid.emptyCount(region);
      if (!(empty > degree * 2 || (isDirect && empty > degree))) continue;
      for (const values of permutations(degree, 9)) {
        if (values & ~able) continue;
        let positions = 0;
        for (let m = values; m; m &= m - 1) positions |= grid.positions[region * 9 + LOWEST[m]];
        if (COUNT[positions] === degree && visit(region, values, positions)) return true;
      }
    }
  return false;
}

/** "Hidden Pair: Cells r1c1,r1c2: 3,4 in row" (HiddenSetHint.toString and DirectHiddenSetHint.toString) */
function hiddenSetText(name: string, region: number, values: number, positions: number): string {
  const cells = REGION_CELLS[region].filter((_, i) => positions & (1 << i));
  const type = REGION_TYPE_NAMES[Math.floor(region / 9)];
  return `${name} ${SET_NAMES[cells.length]}: ${cellsText(cells)}: ${digitsOf(values).join(',')} in ${type}`;
}

/** HiddenSet(degree, true): a pair 2.0, a triplet 2.5; the lowest other value it leaves one position */
export const directHiddenSet =
  (degree: 2 | 3): HintProducer =>
  (grid, add) =>
    walkHiddenSets(grid, degree, true, (region, values, positions) => {
      for (let value = 1; value <= 9; value++) {
        if (values & (1 << (value - 1))) continue;
        const others = grid.positionsOf(region, value);
        const left = others & ~positions;
        if (COUNT[others] < 2 || COUNT[left] !== 1) continue;
        return add({
          difficulty: degree === 2 ? 2.0 : 2.5,
          cell: REGION_CELLS[region][LOWEST[left]],
          value,
          removals: NO_REMOVALS,
          text: () => hiddenSetText('Direct Hidden', region, values, positions)
        });
      }
      return false;
    });

/** HiddenSet(degree, false): a pair 3.4, a triplet 4.0, a quad 5.4 */
export const hiddenSet =
  (degree: 2 | 3 | 4): HintProducer =>
  (grid, add) =>
    walkHiddenSets(grid, degree, false, (region, values, positions) => {
      const removals: Removal[] = [];
      REGION_CELLS[region].forEach((cell, i) => {
        if (positions & (1 << i) && grid.candidates[cell] & ~values)
          removals.push({ cell, values: grid.candidates[cell] & ~values });
      });
      if (removals.length === 0) return false;
      return add({
        difficulty: RATINGS[degree],
        cell: -1,
        value: 0,
        removals: hashOrder(removals, (r) => r.cell),
        text: () => hiddenSetText('Hidden', region, values, positions),
        ruleParents: (initial, current) => {
          let mine = 0;
          for (let m = values; m; m &= m - 1) mine |= current.positions[region * 9 + LOWEST[m]];
          return REGION_CELLS[region].flatMap((cell, i) =>
            mine & (1 << i) ? [] : digitsOf(initial.candidates[cell] & values).map((value) => candidateId(cell, value))
          );
        }
      });
    });
