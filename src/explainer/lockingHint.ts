// Project: Sudoku Explainer
// Copyright (C) 2006-2007 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
//
// Ported to TypeScript and changed for sudokUI (github.com/AImenes/sudokUI) in
// December 2026, from SukakuExplainer 1.18.1 (commit 362854e), class
// LockingHint. The notice named the Lesser General Public License (LGPL).
// Section 3 of the LGPL 2.1 allows the GNU General Public License, version 3,
// in its place, and this copy is under that one: see LICENSE. No warranty.
//
// The hint of pointing, claiming and the fish, for the Explainer-compatible
// rater. Frozen: the module is meant to BE Sudoku Explainer 1.2.1, not to be
// improved.
import { REGION_CELLS, REGION_TYPE_NAMES, ROW } from './grid';
import { candidateId, cellsText, type ExplainerHint, type Removal } from './hint';

const FISH_NAMES = ['', '', 'X-Wing', 'Swordfish', 'Jellyfish'];
const FISH_RATINGS = [0, 0, 3.2, 3.8, 5.2];

const typeName = (region: number) => REGION_TYPE_NAMES[Math.floor(region / 9)];

/**
 * LockingHint: the value of each region of `from` lies only in the regions
 * of `into` (as many of them), so it leaves the rest of these. One of each
 * is pointing (2.6, into a line) or claiming (2.8, into a block); two and
 * more are a fish. `cells` are the ones the hint names.
 */
export function lockingHint(
  from: readonly number[],
  into: readonly number[],
  value: number,
  cells: readonly number[],
  removals: readonly Removal[]
): ExplainerHint {
  const degree = from.length;
  const points = into[0] >= ROW * 9;
  const name = degree > 1 ? FISH_NAMES[degree] : points ? 'Pointing' : 'Claiming';
  return {
    difficulty: degree > 1 ? FISH_RATINGS[degree] : points ? 2.6 : 2.8,
    cell: -1,
    value: 0,
    removals,
    text: () => {
      const regions =
        degree > 1
          ? `${degree} ${typeName(from[0])}s and ${degree} ${typeName(into[0])}s`
          : `${typeName(from[0])} and ${typeName(into[0])}`;
      return `${name}: ${cellsText(cells)}: ${value} in ${regions}`;
    },
    ruleParents: (initial, current) => {
      const isGone = (cell: number) => initial.has(cell, value) && !current.has(cell, value);
      const isCovered = (cell: number) => into.some((region) => REGION_CELLS[region].includes(cell));
      return from
        .flatMap((region) => REGION_CELLS[region].filter((cell) => isGone(cell) && !isCovered(cell)))
        .map((cell) => candidateId(cell, value));
    }
  };
}
