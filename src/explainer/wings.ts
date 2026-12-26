// Project: Sudoku Explainer
// Copyright (C) 2006-2007 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
//
// Ported to TypeScript and changed for sudokUI (github.com/AImenes/sudokUI) in
// December 2026, from SukakuExplainer 1.18.1 (commit 362854e), classes XYWing
// and XYWingHint. The notice named the Lesser General Public License (LGPL).
// Section 3 of the LGPL 2.1 allows the GNU General Public License, version 3,
// in its place, and this copy is under that one: see LICENSE. No warranty.
//
// XY-Wing and XYZ-Wing for the Explainer-compatible rater. Frozen: the module
// is meant to BE Sudoku Explainer 1.2.1, not to be improved.
import { COUNT, LOWEST, VISIBLE_CELLS } from './grid';
import { cellsText, type HintProducer, type Removal } from './hint';
import { seenByAll } from './visible';

/**
 * XYWing(isXYZ): XY-Wing 4.2, XYZ-Wing 4.4. Each wing comes twice, its two
 * arms the other way round the second time.
 *
 * The Java's hint can also name its getRuleParents, for chains that lean on
 * wings; they do so only with the option FCPlus, which 1.2.1 does not have.
 */
export const xyWing =
  (isXYZ: boolean): HintProducer =>
  (grid, add) => {
    const size = isXYZ ? 3 : 2;
    for (let xy = 0; xy < 81; xy++) {
      const xyValues = grid.candidates[xy];
      if (COUNT[xyValues] !== size) continue;
      for (const xz of VISIBLE_CELLS[xy]) {
        const xzValues = grid.candidates[xz];
        if (COUNT[xzValues] !== 2 || COUNT[xyValues & ~xzValues] !== 1) continue;
        for (const yz of VISIBLE_CELLS[xy]) {
          const yzValues = grid.candidates[yz];
          if (COUNT[yzValues] !== 2) continue;
          // isXYWing and isXYZWing: three values in all, and only an XYZ-Wing has one common to all three cells
          if (COUNT[xyValues | xzValues | yzValues] !== 3) continue;
          if (COUNT[xyValues & xzValues & yzValues] !== (isXYZ ? 1 : 0)) continue;
          const z = LOWEST[xzValues & yzValues] + 1;
          const removals: Removal[] = seenByAll(isXYZ ? [xz, yz, xy] : [xz, yz])
            .filter((cell) => cell !== xy && grid.has(cell, z))
            .map((cell) => ({ cell, values: 1 << (z - 1) }));
          if (removals.length === 0) continue;
          const stop = add({
            difficulty: isXYZ ? 4.4 : 4.2,
            cell: -1,
            value: 0,
            removals,
            text: () => `${isXYZ ? 'XYZ-Wing' : 'XY-Wing'}: ${cellsText([xy, xz, yz])} on value ${z}`
          });
          if (stop) return true;
        }
      }
    }
    return false;
  };
