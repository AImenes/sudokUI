// Project: Sudoku Explainer
// Copyright (C) 2006-2007 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
//
// Ported to TypeScript and changed for sudokUI (github.com/AImenes/sudokUI) in
// December 2026, from SukakuExplainer 1.18.1 (commit 362854e), classes Cell
// and CellSet: of Cell getVisibleCells and canSeeCell. CellSet has no such
// notice; its author is given as Mladen Dobrichev, 2019. The notice named the
// Lesser General Public License (LGPL). Section 3 of the LGPL 2.1 allows the
// GNU General Public License, version 3, in its place, and this copy is under
// that one: see LICENSE. No warranty.
//
// Which cells see each other, for the Explainer-compatible rater. The cells of
// a CellSet are always walked in cell order. Frozen: the module is meant to BE
// Sudoku Explainer 1.2.1, not to be improved.
import { VISIBLE_CELLS } from './grid';

const SEEN = new Uint8Array(81 * 81);
for (let cell = 0; cell < 81; cell++) for (const other of VISIBLE_CELLS[cell]) SEEN[cell * 81 + other] = 1;

/** the cells a cell sees, as three masks of 27 cells at cell * 3: bit i of mask k is cell 27 * k + i */
export const SEEN_CELLS = new Int32Array(81 * 3);
for (let cell = 0; cell < 81; cell++)
  for (const other of VISIBLE_CELLS[cell]) SEEN_CELLS[cell * 3 + Math.floor(other / 27)] |= 1 << (other % 27);

/** Cell.canSeeCell: the two cells share a region; a cell does not see itself */
export const sees = (a: number, b: number) => SEEN[a * 81 + b] === 1;

/** the cells that all the given cells see (so never one of them), in cell order */
export const seenByAll = (cells: readonly number[]) =>
  VISIBLE_CELLS[cells[0]].filter((cell) => cells.every((other) => sees(other, cell)));
