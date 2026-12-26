// Project: Sudoku Explainer
// Copyright (C) 2006-2007 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
//
// Project: Sudoku Explainer
// Copyright (C) 2006-2009 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
//
// Ported to TypeScript and changed for sudokUI (github.com/AImenes/sudokUI) in
// December 2026, from SukakuExplainer 1.18.1 (commit 362854e), classes Grid,
// Cell and Solver: Grid with its Region, Block, Row and Column, for a plain
// sudoku, and of Solver only rebuildPotentialValues. The first notice above is
// that of Grid and Cell, the second that of Solver. The notices named the
// Lesser General Public License (LGPL). Section 3 of the LGPL 2.1 allows the
// GNU General Public License, version 3, in its place, and this copy is under
// that one: see LICENSE. No warranty.
//
// Sudoku Explainer's grid, for the Explainer-compatible rater. Frozen: the
// module is meant to BE Sudoku Explainer 1.2.1, not to be improved.
//
// Explainer takes the first hint a rule finds, so the order in which rules
// walk the grid is part of the rating. That order is fixed here:
//   region types   0 block, 1 row, 2 column (most rules go 0, 2, 1)
//   regions        type * 9 + index, 0..26; blocks left to right, then down
//   cells          0..80, row by row
//   positions      a cell's place in its region, 0..8: across then down in a
//                  block, left to right in a row, top to bottom in a column
// Values are kept as sudokUI keeps digits: bit v-1 of a mask is value v (the
// Java's BitSet uses bit v; walking a mask upwards gives the same order).
import { ALL_CANDS, PEERS } from '../engine/board';

export const BLOCK = 0;
export const ROW = 1;
export const COLUMN = 2;

/** Region.toString(): the region type's name */
export const REGION_TYPE_NAMES = ['block', 'row', 'column'] as const;

/** Region.getCell: the cells of region type * 9 + index, by position */
export const REGION_CELLS: readonly (readonly number[])[] = Array.from({ length: 27 }, (_, region) => {
  const type = Math.floor(region / 9);
  const n = region % 9;
  return Array.from({ length: 9 }, (_, i) => {
    if (type === BLOCK) return 9 * (Math.floor(n / 3) * 3 + Math.floor(i / 3)) + (n % 3) * 3 + (i % 3);
    return type === ROW ? 9 * n + i : 9 * i + n;
  });
});

/** Grid.cellRegions: the region (0..26) of a cell, at cell * 3 + type */
export const CELL_REGIONS = new Uint8Array(81 * 3);
/** Region.indexOf: the cell's position in that region, at cell * 3 + type */
export const CELL_POSITIONS = new Uint8Array(81 * 3);
for (let region = 0; region < 27; region++)
  REGION_CELLS[region].forEach((cell, i) => {
    const at = cell * 3 + Math.floor(region / 9);
    CELL_REGIONS[at] = region;
    CELL_POSITIONS[at] = i;
  });

/**
 * the positions of region a that also lie in region b, at a * 27 + b; 0 when
 * they do not meet (Region.crosses, Region.regionCellsBitSet)
 */
export const COMMON_POSITIONS = new Uint16Array(27 * 27);
for (let a = 0; a < 27; a++)
  for (let b = 0; b < 27; b++)
    REGION_CELLS[a].forEach((cell, i) => {
      if (REGION_CELLS[b].includes(cell)) COMMON_POSITIONS[a * 27 + b] |= 1 << i;
    });

/** Grid.visibleCellIndex: the 20 cells a cell sees, in cell order */
export const VISIBLE_CELLS: readonly (readonly number[])[] = PEERS;

/** the number of bits set in a 9-bit mask (BitSet.cardinality) */
export const COUNT = new Uint8Array(512);
/** the lowest bit set in a 9-bit mask, 0..8 (BitSet.nextSetBit(0)); 0 for an empty mask */
export const LOWEST = new Uint8Array(512);
for (let mask = 1; mask < 512; mask++) {
  COUNT[mask] = COUNT[mask >> 1] + (mask & 1);
  LOWEST[mask] = mask & 1 ? 0 : LOWEST[mask >> 1] + 1;
}

export class ExplainerGrid {
  /** Grid.cellValues: 1..9, 0 when empty. Read only outside this class. */
  readonly values = new Uint8Array(81);
  /** Grid.cellPotentialValues: a 9-bit mask per cell, 0 for a filled cell. Read only outside this class. */
  readonly candidates = new Uint16Array(81);
  /**
   * Region.getPotentialPositions: the positions that still hold a value, at
   * region * 9 + value - 1. The Java builds this set at every call; here it
   * is kept up to date with the candidates. Read only outside this class.
   */
  readonly positions = new Uint16Array(27 * 9);

  /**
   * a puzzle as Explainer loads it: Grid.fromString, then
   * Solver.rebuildPotentialValues. Anything but 1..9 is an empty cell.
   */
  static fromString(puzzle: string): ExplainerGrid {
    const grid = new ExplainerGrid();
    for (let i = 0; i < 81; i++) {
      const value = puzzle.charCodeAt(i) - 48;
      if (value >= 1 && value <= 9) grid.values[i] = value;
    }
    for (let i = 0; i < 81; i++) {
      if (grid.values[i] !== 0) continue;
      let mask = ALL_CANDS;
      for (const peer of VISIBLE_CELLS[i]) if (grid.values[peer] !== 0) mask &= ~(1 << (grid.values[peer] - 1));
      grid.candidates[i] = mask;
    }
    for (let region = 0; region < 27; region++)
      REGION_CELLS[region].forEach((cell, i) => {
        for (let m = grid.candidates[cell]; m; m &= m - 1) grid.positions[region * 9 + LOWEST[m]] |= 1 << i;
      });
    return grid;
  }

  /** Grid.hasCellPotentialValue */
  has(cell: number, value: number): boolean {
    return (this.candidates[cell] & (1 << (value - 1))) !== 0;
  }

  /** Region.getPotentialPositions */
  positionsOf(region: number, value: number): number {
    return this.positions[region * 9 + value - 1];
  }

  /** Region.getEmptyCellCount */
  emptyCount(region: number): number {
    const cells = REGION_CELLS[region];
    let n = 0;
    for (let i = 0; i < 9; i++) if (this.values[cells[i]] === 0) n++;
    return n;
  }

  /** Grid.getCountOccurancesOfValue: how many cells are filled with the value */
  countValue(value: number): number {
    let n = 0;
    for (let i = 0; i < 81; i++) if (this.values[i] === value) n++;
    return n;
  }

  /** Grid.removeCellPotentialValues: the values in the mask leave the cell */
  removeCandidates(cell: number, mask: number): void {
    const gone = this.candidates[cell] & mask;
    if (gone === 0) return;
    this.candidates[cell] ^= gone;
    for (let at = cell * 3; at < cell * 3 + 3; at++) {
      const row = CELL_REGIONS[at] * 9;
      const keep = ~(1 << CELL_POSITIONS[at]);
      for (let m = gone; m; m &= m - 1) this.positions[row + LOWEST[m]] &= keep;
    }
  }

  /** Grid.removeCellPotentialValue */
  removeCandidate(cell: number, value: number): void {
    this.removeCandidates(cell, 1 << (value - 1));
  }

  /** Cell.setValueAndCancel: fill a cell, and take the value from the cells it sees */
  setValue(cell: number, value: number): void {
    this.values[cell] = value;
    this.removeCandidates(cell, ALL_CANDS);
    for (const peer of VISIBLE_CELLS[cell]) this.removeCandidate(peer, value);
  }

  /** Grid.isSolved: every cell filled */
  isSolved(): boolean {
    for (let i = 0; i < 81; i++) if (this.values[i] === 0) return false;
    return true;
  }

  /** Grid.copyTo */
  copyTo(other: ExplainerGrid): void {
    other.values.set(this.values);
    other.candidates.set(this.candidates);
    other.positions.set(this.positions);
  }

  /** Grid.equals: the same values and candidates */
  equals(other: ExplainerGrid): boolean {
    for (let i = 0; i < 81; i++)
      if (this.values[i] !== other.values[i] || this.candidates[i] !== other.candidates[i]) return false;
    return true;
  }
}
