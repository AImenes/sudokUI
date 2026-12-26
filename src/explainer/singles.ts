// Project: Sudoku Explainer
// Copyright (C) 2006-2007 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
//
// Ported to TypeScript and changed for sudokUI (github.com/AImenes/sudokUI) in
// December 2026, from SukakuExplainer 1.18.1 (commit 362854e), classes
// HiddenSingle, HiddenSingleHint, NakedSingle and NakedSingleHint. The notice
// named the Lesser General Public License (LGPL). Section 3 of the LGPL 2.1
// allows the GNU General Public License, version 3, in its place, and this
// copy is under that one: see LICENSE. No warranty.
//
// The singles of the Explainer-compatible rater. Frozen: the module is meant
// to BE Sudoku Explainer 1.2.1, not to be improved.
import { cellName } from '../engine/board';
import { BLOCK, COLUMN, COUNT, LOWEST, REGION_CELLS, REGION_TYPE_NAMES, ROW } from './grid';
import { NO_REMOVALS, type HintProducer } from './hint';

/** the order in which most of Explainer's rules take the region types */
const TYPES = [BLOCK, COLUMN, ROW];

/** the hidden singles there are, as region * 9 + value - 1, in the Java's order */
const found = new Uint8Array(27 * 9);

/**
 * HiddenSingle: first the last empty cell of a region (1.0), over the
 * blocks, columns and rows; then a value with one position left, in a block
 * (1.2), a column or a row (1.5).
 */
export const hiddenSingle: HintProducer = (grid, add) => {
  const { positions } = grid;
  let count = 0;
  for (const type of TYPES)
    for (let at = type * 81; at < type * 81 + 81; at++) if (COUNT[positions[at]] === 1) found[count++] = at;
  for (const aloneOnly of [true, false])
    for (let i = 0; i < count; i++) {
      const region = Math.floor(found[i] / 9);
      const isAlone = grid.emptyCount(region) === 1;
      if (isAlone !== aloneOnly) continue;
      const type = Math.floor(region / 9);
      const value = (found[i] % 9) + 1;
      const cell = REGION_CELLS[region][LOWEST[positions[found[i]]]];
      const stop = add({
        difficulty: isAlone ? 1.0 : type === BLOCK ? 1.2 : 1.5,
        cell,
        value,
        removals: NO_REMOVALS,
        text: () => `Hidden Single: ${cellName(cell)}: ${value} in ${REGION_TYPE_NAMES[type]}`
      });
      if (stop) return true;
    }
  return false;
};

/** NakedSingle: a cell with one candidate left (2.3), in cell order */
export const nakedSingle: HintProducer = (grid, add) => {
  for (let cell = 0; cell < 81; cell++) {
    const candidates = grid.candidates[cell];
    if (COUNT[candidates] !== 1) continue;
    const value = LOWEST[candidates] + 1;
    const stop = add({
      difficulty: 2.3,
      cell,
      value,
      removals: NO_REMOVALS,
      text: () => `Naked Single: ${cellName(cell)}: ${value}`
    });
    if (stop) return true;
  }
  return false;
};
