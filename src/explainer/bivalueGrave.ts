// Project: Sudoku Explainer
// Copyright (C) 2006-2007 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
//
// Ported to TypeScript and changed for sudokUI (github.com/AImenes/sudokUI) in
// December 2026, from SukakuExplainer 1.18.1 (commit 362854e), classes
// BivalueUniversalGrave, Bug1Hint, Bug2Hint, Bug3Hint and Bug4Hint. The notice
// named the Lesser General Public License (LGPL). Section 3 of the LGPL 2.1
// allows the GNU General Public License, version 3, in its place, and this
// copy is under that one: see LICENSE. No warranty.
//
// BUG (bivalue universal grave), types 1 to 4, for the Explainer-compatible
// rater. Frozen: the module is meant to BE Sudoku Explainer 1.2.1, not to be
// improved.
import { cellName, digitsOf } from '../engine/board';
import { BLOCK, CELL_REGIONS, COLUMN, COUNT, LOWEST, REGION_CELLS, ExplainerGrid } from './grid';
import { type AddHint, type HintProducer, type Removal } from './hint';
import { commonTuple, permutations } from './tuples';
import { seenByAll } from './visible';

const names = (cells: readonly number[]) => cells.map(cellName).join(',');

/** the region of a type that all the cells share, or -1 */
function sharedRegion(cells: readonly number[], type: number): number {
  const region = CELL_REGIONS[cells[0] * 3 + type];
  return cells.every((cell) => CELL_REGIONS[cell * 3 + type] === region) ? region : -1;
}

/** what the search for the pattern found */
interface Grave {
  /** the cells with more than two candidates, in the order found */
  bugCells: number[];
  /** by bug cell, the values too many there */
  bugValues: Map<number, number>;
  /** all of these together */
  allBugValues: number;
  /** the cells that see every bug cell, in cell order */
  commonCells: number[];
}

/**
 * the first half of BivalueUniversalGrave.getHints: the pattern, or null. In
 * every region, a value with one place or more than two must have exactly
 * one of these places in a cell of three candidates or more; or two such
 * cells and more, and then another region must tell which one it is.
 */
function findGrave(grid: ExplainerGrid): Grave | null {
  const bugCells: number[] = [];
  const bugValues = new Map<number, number>();
  let allBugValues = 0;
  let commonCells: number[] = [];
  for (let region = 0; region < 27; region++)
    for (let value = 1; value <= 9; value++) {
      const positions = grid.positionsOf(region, value);
      if (COUNT[positions] === 0 || COUNT[positions] === 2) continue;
      const large = REGION_CELLS[region].filter((cell, i) => positions & (1 << i) && COUNT[grid.candidates[cell]] >= 3);
      if (large.length === 0) return null;
      if (large.length > 1) continue;
      const [cell] = large;
      if (!bugCells.includes(cell)) bugCells.push(cell);
      bugValues.set(cell, (bugValues.get(cell) ?? 0) | (1 << (value - 1)));
      allBugValues |= 1 << (value - 1);
      commonCells = seenByAll(bugCells);
      // none of the types 1, 2 and 3; nor type 4, for two cells of one region see its other cells
      if (bugCells.length > 1 && COUNT[allBugValues] > 1 && commonCells.length === 0) return null;
    }

  // without the bug values, two candidates in each cell and two places for each value
  const rest = new ExplainerGrid();
  grid.copyTo(rest);
  for (const [cell, values] of bugValues) rest.removeCandidates(cell, values);
  for (let cell = 0; cell < 81; cell++) if (rest.values[cell] === 0 && COUNT[rest.candidates[cell]] !== 2) return null;
  for (let at = 0; at < 27 * 9; at++)
    if (COUNT[rest.positions[at]] !== 0 && COUNT[rest.positions[at]] !== 2) return null;
  return { bugCells, bugValues, allBugValues, commonCells };
}

/** addBug1Hint (5.6): one bug cell, which keeps only its bug values */
function bug1(grid: ExplainerGrid, add: AddHint, { bugCells: [cell], allBugValues }: Grave): boolean {
  return add({
    difficulty: 5.6,
    cell: -1,
    value: 0,
    removals: [{ cell, values: grid.candidates[cell] & ~allBugValues }],
    text: () => `BUG type 1: ${cellName(cell)}`
  });
}

/** addBug2Hint (5.7): one bug value in several cells, which leaves the cells that see them all */
function bug2(grid: ExplainerGrid, add: AddHint, { bugCells, allBugValues, commonCells }: Grave): boolean {
  const value = LOWEST[allBugValues] + 1;
  const removals = commonCells.filter((cell) => grid.has(cell, value)).map((cell) => ({ cell, values: allBugValues }));
  if (removals.length === 0) return false;
  return add({
    difficulty: 5.7,
    cell: -1,
    value: 0,
    removals,
    text: () => `BUG type 2: ${names(bugCells)} on ${value}`
  });
}

/** addBug3Hint (5.8 for a pair, 6.0 for a quad): the bug values make a naked set with cells of a shared region */
function bug3(grid: ExplainerGrid, add: AddHint, { bugCells, allBugValues, commonCells }: Grave): boolean {
  for (let type = BLOCK; type <= COLUMN; type++) {
    const region = sharedRegion(bugCells, type);
    if (region < 0) continue;
    const regionCells = commonCells.filter((cell) => CELL_REGIONS[cell * 3 + type] === region);
    for (let degree = 2; degree <= 6 && degree <= regionCells.length; degree++)
      for (const chosen of permutations(degree - 1, regionCells.length)) {
        const masks = regionCells.filter((_, i) => chosen & (1 << i)).map((cell) => grid.candidates[cell]);
        // the other cells must hold every value of the set
        if (COUNT[masks.reduce((all, mask) => all | mask, 0)] !== degree) continue;
        const naked = commonTuple([...masks, allBugValues], degree);
        if (naked === 0) continue;
        const removals: Removal[] = regionCells
          .filter((cell, i) => !(chosen & (1 << i)) && grid.candidates[cell] & naked)
          .map((cell) => ({ cell, values: grid.candidates[cell] & naked }));
        if (removals.length === 0) continue;
        const stop = add({
          difficulty: 5.7 + (degree - 1) * 0.1,
          cell: -1,
          value: 0,
          removals,
          text: () => `BUG type 3: ${names(bugCells)} on ${digitsOf(naked).join(', ')}`
        });
        if (stop) return true;
      }
  }
  return false;
}

/** addBug4Hint (5.7): two bug cells that share a region and one value that is no bug value, which is locked in them */
function bug4(grid: ExplainerGrid, add: AddHint, { bugCells, bugValues, allBugValues }: Grave): boolean {
  const locked = grid.candidates[bugCells[0]] & grid.candidates[bugCells[1]] & ~allBugValues;
  if (COUNT[locked] !== 1) return false;
  for (let type = BLOCK; type <= COLUMN; type++) {
    if (sharedRegion(bugCells, type) < 0) continue;
    const stop = add({
      difficulty: 5.7,
      cell: -1,
      value: 0,
      removals: bugCells.map((cell) => ({ cell, values: grid.candidates[cell] & ~bugValues.get(cell)! & ~locked })),
      text: () => `BUG type 4: ${names(bugCells)} on ${LOWEST[locked] + 1}`
    });
    if (stop) return true;
  }
  return false;
}

/** BivalueUniversalGrave */
export const bivalueGrave: HintProducer = (grid, add) => {
  const grave = findGrave(grid);
  // no bug cell at all: two solutions, which is not this rule's business
  if (!grave || grave.bugCells.length === 0) return false;
  const two = grave.bugCells.length === 2;
  if (grave.bugCells.length === 1) return bug1(grid, add, grave);
  if (COUNT[grave.allBugValues] === 1) return bug2(grid, add, grave) || (two && bug4(grid, add, grave));
  if (grave.commonCells.length === 0) return false;
  return (two && bug4(grid, add, grave)) || bug3(grid, add, grave);
};
