// Project: Sudoku Explainer
// Copyright (C) 2006-2007 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
//
// Ported to TypeScript and changed for sudokUI (github.com/AImenes/sudokUI) in
// December 2026, from SukakuExplainer 1.18.1 (commit 362854e), classes
// NakedSet and NakedSetHint. The notice named the Lesser General Public
// License (LGPL). Section 3 of the LGPL 2.1 allows the GNU General Public
// License, version 3, in its place, and this copy is under that one: see
// LICENSE. No warranty.
//
// Naked pairs, triplets and quads for the Explainer-compatible rater. Frozen:
// the module is meant to BE Sudoku Explainer 1.2.1, not to be improved.
import { digitsOf } from '../engine/board';
import { BLOCK, COLUMN, COUNT, REGION_CELLS, REGION_TYPE_NAMES, ROW } from './grid';
import { candidateId, cellsText, type HintProducer, type Removal } from './hint';
import { hashOrder } from './javaOrder';
import { permutations } from './tuples';

const NAMES = ['', '', 'Pair', 'Triplet', 'Quad'];
const RATINGS = [0, 0, 3.0, 3.6, 5.0];

/**
 * NakedSet(degree): a pair 3.0, a triplet 3.6, a quad 5.0. Asks for at least
 * twice as many empty cells in the region (HiddenSet asks for more than
 * twice as many) and for two candidates or more in each cell.
 */
export const nakedSet =
  (degree: 2 | 3 | 4): HintProducer =>
  (grid, add) => {
    for (const type of [BLOCK, COLUMN, ROW])
      for (let region = type * 9; region < type * 9 + 9; region++) {
        const regionCells = REGION_CELLS[region];
        // the positions that can take part (the Java finds this out inside the loop, cell by cell)
        let able = 0;
        for (let i = 0; i < 9; i++) {
          const n = COUNT[grid.candidates[regionCells[i]]];
          if (n >= 2 && n <= degree) able |= 1 << i;
        }
        if (COUNT[able] < degree || grid.emptyCount(region) < degree * 2) continue;
        for (const positions of permutations(degree, 9)) {
          if (positions & ~able) continue;
          let values = 0;
          for (let i = 0; i < 9; i++) if (positions & (1 << i)) values |= grid.candidates[regionCells[i]];
          if (COUNT[values] !== degree) continue;
          const cells: number[] = [];
          const removals: Removal[] = [];
          regionCells.forEach((cell, i) => {
            if (positions & (1 << i)) cells.push(cell);
            else if (grid.candidates[cell] & values) removals.push({ cell, values: grid.candidates[cell] & values });
          });
          if (removals.length === 0) continue;
          const stop = add({
            difficulty: RATINGS[degree],
            cell: -1,
            value: 0,
            removals: hashOrder(removals, (r) => r.cell),
            text: () => {
              const name = `Naked ${NAMES[degree]}`;
              return `${name}: ${cellsText(cells)}: ${digitsOf(values).join(',')} in ${REGION_TYPE_NAMES[type]}`;
            },
            ruleParents: (initial) =>
              cells.flatMap((cell) =>
                digitsOf(initial.candidates[cell] & ~values).map((value) => candidateId(cell, value))
              )
          });
          if (stop) return true;
        }
      }
    return false;
  };
