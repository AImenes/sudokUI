// Project: Sudoku Explainer
// Copyright (C) 2006-2007 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
//
// Ported to TypeScript and changed for sudokUI (github.com/AImenes/sudokUI) in
// December 2026, from SukakuExplainer 1.18.1 (commit 362854e), class Chaining:
// getOnToOff and getOffToOn, without the hidden parents, which only a changing
// grid gives. The notice named the Lesser General Public License (LGPL).
// Section 3 of the LGPL 2.1 allows the GNU General Public License, version 3,
// in its place, and this copy is under that one: see LICENSE. No warranty.
//
// What each candidate implies on a grid that does not change, for the single
// chains of the Explainer-compatible rater. Frozen: the module is meant to BE
// Sudoku Explainer 1.2.1, not to be improved.
import { CELL_POSITIONS, CELL_REGIONS, COUNT, LOWEST, REGION_CELLS, type ExplainerGrid } from './grid';
import { CELL_OF, HIDDEN, NAKED } from './potential';

/** the cells of region r at r * 9 + position */
export const CELL_AT = Uint8Array.from(REGION_CELLS.flat());

/**
 * the positions of a cell's region that getOnToOff adds, at cell * 3 + type:
 * the other cells of the block, and those of the row and the column that are
 * not in the block
 */
export const OTHERS = new Uint16Array(81 * 3);
for (let cell = 0; cell < 81; cell++)
  for (let type = 0; type < 3; type++) {
    const at = cell * 3 + type;
    REGION_CELLS[CELL_REGIONS[at]].forEach((other, i) => {
      if (other !== cell && (type === 0 || CELL_REGIONS[other * 3] !== CELL_REGIONS[cell * 3])) OTHERS[at] |= 1 << i;
    });
  }

/**
 * The links that single chains are made of, for one kind of chain: `isY`
 * takes in the links within a cell, `isX` the strong ones within the regions
 * (the weak ones are always there). The links of candidate c are the entries
 * from[c] to to[c] - 1, in the Java's order. Only the candidates of the grid
 * have any, the others are not to be asked.
 *
 * A weak link to a candidate that no strong link leaves is a dead end, and is
 * left out: that changes nothing in what the searches find, nor in which
 * order. Only a forcing chain that ends there needs it, see weakLink.
 */
export class ChainLinks {
  /** getOnToOff: what goes off when the candidate is on */
  readonly weakFrom = new Uint16Array(729);
  readonly weakTo = new Uint16Array(729);
  readonly weak = new Uint16Array(729 * 28);
  readonly weakCause = new Uint8Array(729 * 28);
  /** getOffToOn: what goes on when the candidate is off */
  readonly strongFrom = new Uint16Array(729);
  readonly strongTo = new Uint16Array(729);
  readonly strong = new Uint16Array(729 * 4);
  readonly strongCause = new Uint8Array(729 * 4);
  /** the values of a cell, and the positions of a value in a region, that strong links leave */
  private readonly values = new Uint16Array(81);
  private readonly positions = new Uint16Array(27 * 9);

  read(grid: ExplainerGrid, isY: boolean, isX: boolean): void {
    const { strong, strongFrom, strongTo, strongCause, weak, weakFrom, weakTo, weakCause } = this;
    this.values.fill(0);
    this.positions.fill(0);
    let end = 0;
    for (let cell = 0; cell < 81; cell++) {
      const all = grid.candidates[cell];
      for (let m = all; m; m &= m - 1) {
        const digit = LOWEST[m];
        const candidate = cell * 9 + digit;
        const start = end;
        strongFrom[candidate] = start;
        if (isY && COUNT[all] === 2) {
          strong[end] = cell * 9 + LOWEST[all & ~(1 << digit)];
          strongCause[end++] = NAKED;
        }
        const regions = end;
        for (let type = 0; isX && type < 3; type++) {
          const at = cell * 3 + type;
          const region = CELL_REGIONS[at] * 9;
          const others = grid.positions[region + digit] & ~(1 << CELL_POSITIONS[at]);
          if (COUNT[others] !== 1) continue;
          const to = CELL_AT[region + LOWEST[others]] * 9 + digit;
          // the set of the Java keeps the first of two equal potentials
          if ((end > regions && strong[regions] === to) || (end > regions + 1 && strong[regions + 1] === to)) continue;
          strong[end] = to;
          strongCause[end++] = HIDDEN + type;
        }
        strongTo[candidate] = end;
        if (end === start) continue;
        this.values[cell] |= 1 << digit;
        for (let at = cell * 3; at < cell * 3 + 3; at++)
          this.positions[CELL_REGIONS[at] * 9 + digit] |= 1 << CELL_POSITIONS[at];
      }
    }
    end = 0;
    for (let cell = 0; cell < 81; cell++)
      for (let m = grid.candidates[cell]; m; m &= m - 1) {
        const digit = LOWEST[m];
        const candidate = cell * 9 + digit;
        weakFrom[candidate] = end;
        if (isY)
          for (let v = this.values[cell] & ~(1 << digit); v; v &= v - 1) {
            weak[end] = cell * 9 + LOWEST[v];
            weakCause[end++] = NAKED;
          }
        for (let type = 0; type < 3; type++) {
          const region = CELL_REGIONS[cell * 3 + type] * 9;
          for (let p = this.positions[region + digit] & OTHERS[cell * 3 + type]; p; p &= p - 1) {
            weak[end] = CELL_AT[region + LOWEST[p]] * 9 + digit;
            weakCause[end++] = HIDDEN + type;
          }
        }
        weakTo[candidate] = end;
      }
  }
}

/** the cause of the weak link between two candidates that have one */
export function weakLink(a: number, b: number): number {
  const cell = CELL_OF[a] * 3;
  const other = CELL_OF[b] * 3;
  if (cell === other) return NAKED;
  let type = 0;
  while (CELL_REGIONS[cell + type] !== CELL_REGIONS[other + type]) type++;
  return HIDDEN + type;
}
