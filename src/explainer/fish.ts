// Project: Sudoku Explainer
// Copyright (C) 2006-2007 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
//
// Ported to TypeScript and changed for sudokUI (github.com/AImenes/sudokUI) in
// December 2026, from SukakuExplainer 1.18.1 (commit 362854e), class
// Fisherman. The notice named the Lesser General Public License (LGPL).
// Section 3 of the LGPL 2.1 allows the GNU General Public License, version 3,
// in its place, and this copy is under that one: see LICENSE. No warranty.
//
// X-Wing, Swordfish and Jellyfish for the Explainer-compatible rater. Frozen:
// the module is meant to BE Sudoku Explainer 1.2.1, not to be improved.
import { COLUMN, COUNT, REGION_CELLS, ROW, type ExplainerGrid } from './grid';
import { type HintProducer, type Removal } from './hint';
import { hashOrder } from './javaOrder';
import { lockingHint } from './lockingHint';
import { permutations } from './tuples';

/** the lines of a type picked by a 9-bit mask, as regions */
const linesOf = (type: number, mask: number) => {
  const lines: number[] = [];
  for (let i = 0; i < 9; i++) if (mask & (1 << i)) lines.push(type * 9 + i);
  return lines;
};

/** Fisherman.createFishHint; null when it is not worth it */
function fishHint(grid: ExplainerGrid, from: number, lines: number, into: number, positions: number, value: number) {
  const removals: Removal[] = [];
  const cells: number[] = [];
  const cover = linesOf(into, positions);
  // a position in a line that crosses the lines of `from` is the index of the line it crosses
  for (const region of cover)
    for (let i = 0; i < 9; i++) {
      if (!(grid.positionsOf(region, value) & (1 << i))) continue;
      const cell = REGION_CELLS[region][i];
      if (lines & (1 << i)) cells.push(cell);
      else removals.push({ cell, values: 1 << (value - 1) });
    }
  if (removals.length === 0) return null;
  return lockingHint(
    linesOf(from, lines),
    cover,
    value,
    cells,
    hashOrder(removals, (r) => r.cell)
  );
}

/**
 * Fisherman(degree): X-Wing 3.2, Swordfish 3.8, Jellyfish 5.2; columns
 * first. Every line of the fish needs the value in two places at least.
 */
export const fish =
  (degree: 2 | 3 | 4): HintProducer =>
  (grid, add) => {
    // the values with degree * 2 places left to fill, or more
    const values = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((value) => grid.countValue(value) + degree * 2 <= 9);
    for (const [from, into] of [
      [COLUMN, ROW],
      [ROW, COLUMN]
    ]) {
      // by value, the lines that can take part (the Java finds this out inside the loop, line by line)
      const able = values.map((value) => {
        let lines = 0;
        for (let i = 0; i < 9; i++) {
          const n = COUNT[grid.positionsOf(from * 9 + i, value)];
          if (n >= 2 && n <= degree) lines |= 1 << i;
        }
        return lines;
      });
      if (!able.some((lines) => COUNT[lines] >= degree)) continue;
      for (const lines of permutations(degree, 9))
        for (let v = 0; v < values.length; v++) {
          if (lines & ~able[v]) continue;
          let positions = 0;
          for (let i = 0; i < 9; i++) if (lines & (1 << i)) positions |= grid.positionsOf(from * 9 + i, values[v]);
          if (COUNT[positions] !== degree) continue;
          const hint = fishHint(grid, from, lines, into, positions, values[v]);
          if (hint && add(hint)) return true;
        }
    }
    return false;
  };
