// Project: Sudoku Explainer
// Copyright (C) 2006-2007 Nicolas Juillerat
// Available under the terms of the GNU General Public License, version 3
//
// Ported to TypeScript and changed for sudokUI (github.com/AImenes/sudokUI) in
// December 2026, from SukakuExplainer 1.18.1 (commit 362854e), classes
// AlignedPairExclusion, AlignedExclusion, AlignedExclusionHint and
// Twomutations: AlignedExclusion for three cells only. Twomutations has no
// such notice; it says 'Code adapted from "Hacker's Delight" by Henry S.
// Warren, ISBN 0-201-91465-4'. The notice named the Lesser General Public
// License (LGPL). Section 3 of the LGPL 2.1 allows the GNU General Public
// License, version 3, in its place, and this copy is under that one: see
// LICENSE. No warranty.
//
// Aligned pair and triplet exclusion for the Explainer-compatible rater.
// Frozen: the module is meant to BE Sudoku Explainer 1.2.1, not to be
// improved.
//
// The Java lists every combination of the base cells' values. Here the list is
// left as soon as every value was seen in an allowed one, as nothing can be
// excluded then. Sets of cells are three masks of 27 cells (SEEN_CELLS).
import { cellName } from '../engine/board';
import { COUNT, type ExplainerGrid } from './grid';
import { type ExplainerHint, type HintProducer, type Removal } from './hint';
import { SEEN_CELLS, sees } from './visible';

/** the cells the exclusion can be tried on, in cell order; none that sees a naked single */
const bases = new Uint8Array(81);
/** the same as a set */
const baseSet = new Int32Array(3);
/** the cells that a base cell sees and that have 2 to `degree` candidates, at cell * 3 */
const excluders = new Int32Array(81 * 3);
/** the candidates of the excluders that all base cells of a combination see */
const common = new Uint16Array(20);

/** fills the tables above, and returns how many base cells there are */
function readBases(grid: ExplainerGrid, degree: number): number {
  const single = [0, 0, 0];
  const few = [0, 0, 0];
  for (let cell = 0; cell < 81; cell++) {
    const n = COUNT[grid.candidates[cell]];
    const k = Math.floor(cell / 27);
    if (n === 1) single[k] |= 1 << (cell - k * 27);
    else if (n >= 2 && n <= degree) few[k] |= 1 << (cell - k * 27);
  }
  let count = 0;
  baseSet.fill(0);
  for (let cell = 0; cell < 81; cell++) {
    if (COUNT[grid.candidates[cell]] < 2) continue;
    let seesSingle = 0;
    let any = 0;
    for (let k = 0; k < 3; k++) {
      seesSingle |= SEEN_CELLS[cell * 3 + k] & single[k];
      any |= excluders[cell * 3 + k] = SEEN_CELLS[cell * 3 + k] & few[k];
    }
    if (seesSingle !== 0 || any === 0) continue;
    baseSet[Math.floor(cell / 27)] |= 1 << (cell % 27);
    bases[count++] = cell;
  }
  return count;
}

/** whether a set has fewer than two cells */
const isFew = (a: number, b: number, c: number) =>
  ((a & (a - 1)) | (b & (b - 1)) | (c & (c - 1))) === 0 &&
  (a === 0 ? 0 : 1) + (b === 0 ? 0 : 1) + (c === 0 ? 0 : 1) < 2;

/** the candidates of the cells of a set go to `common`; returns their number */
function readCommon(grid: ExplainerGrid, a: number, b: number, c: number): number {
  let n = 0;
  for (; a; a &= a - 1) common[n++] = grid.candidates[31 - Math.clz32(a & -a)];
  for (; b; b &= b - 1) common[n++] = grid.candidates[58 - Math.clz32(b & -b)];
  for (; c; c &= c - 1) common[n++] = grid.candidates[85 - Math.clz32(c & -c)];
  return n;
}

/** AlignedExclusionHint for the values of the cells that no allowed combination has */
function exclusionHint(grid: ExplainerGrid, cells: number[], allowed: number[]): ExplainerHint {
  const removals: Removal[] = [];
  cells.forEach((cell, i) => {
    const values = grid.candidates[cell] & ~allowed[i];
    if (values) removals.push({ cell, values });
  });
  return {
    difficulty: cells.length === 2 ? 6.2 : 7.5,
    cell: -1,
    value: 0,
    removals,
    text: () => `Aligned ${cells.length === 2 ? 'Pair' : 'Triplet'} Exclusion: ${cells.map(cellName).join(',')}`
  };
}

/**
 * the values `left` that the last base cell may take beside the values
 * `taken` by the others: none of the first `n` common excluders may lose its
 * last candidate
 */
function leftBy(n: number, taken: number, left: number): number {
  for (let i = 0; i < n; i++) {
    const rest = common[i] & ~taken;
    if (rest === 0) return 0;
    if ((rest & (rest - 1)) === 0) left &= ~rest;
  }
  return left;
}

/**
 * AlignedPairExclusion (6.2): pairs of base cells, aligned or not, that have
 * two bivalue cells or more in sight of both
 */
export const alignedPairExclusion: HintProducer = (grid, add) => {
  const count = readBases(grid, 2);
  for (let second = 1; second < count; second++) {
    const cell1 = bases[second];
    const values1 = grid.candidates[cell1];
    for (let first = 0; first < second; first++) {
      const cell0 = bases[first];
      const a = excluders[cell0 * 3] & SEEN_CELLS[cell1 * 3];
      const b = excluders[cell0 * 3 + 1] & SEEN_CELLS[cell1 * 3 + 1];
      const c = excluders[cell0 * 3 + 2] & SEEN_CELLS[cell1 * 3 + 2];
      if (isFew(a, b, c)) continue;
      const n = readCommon(grid, a, b, c);
      const values0 = grid.candidates[cell0];
      const twins = sees(cell0, cell1);
      let allowed0 = 0;
      let allowed1 = 0;
      for (let m = values0; m; m &= m - 1) {
        const v0 = m & -m;
        const left = leftBy(n, v0, twins ? values1 & ~v0 : values1);
        if (left) allowed0 |= v0;
        allowed1 |= left;
      }
      if (allowed0 === values0 && allowed1 === values1) continue;
      if (add(exclusionHint(grid, [cell0, cell1], [allowed0, allowed1]))) return true;
    }
  }
  return false;
};

/**
 * AlignedExclusion(3) (7.5): two base cells, and as the third each excluder
 * of the first or the second that is a base cell itself, the first's before
 * the second's. All three must see two excluders or more.
 */
export const alignedTripletExclusion: HintProducer = (grid, add) => {
  const count = readBases(grid, 3);
  for (let second = 1; second < count; second++) {
    const cell1 = bases[second];
    const values1 = grid.candidates[cell1];
    for (let first = 0; first < second; first++) {
      const cell0 = bases[first];
      const a = excluders[cell0 * 3] & SEEN_CELLS[cell1 * 3];
      const b = excluders[cell0 * 3 + 1] & SEEN_CELLS[cell1 * 3 + 1];
      const c = excluders[cell0 * 3 + 2] & SEEN_CELLS[cell1 * 3 + 2];
      // the three cannot have more in common than the two
      if (isFew(a, b, c)) continue;
      const values0 = grid.candidates[cell0];
      const twins01 = sees(cell0, cell1);
      for (let k = 0; k < 6; k++) {
        const part = k % 3;
        let tails = excluders[cell0 * 3 + part];
        if (k >= 3) tails = excluders[cell1 * 3 + part] & ~tails;
        for (tails &= baseSet[part]; tails; tails &= tails - 1) {
          const cell2 = part * 27 + 31 - Math.clz32(tails & -tails);
          if (cell2 === cell0 || cell2 === cell1) continue;
          const a2 = a & SEEN_CELLS[cell2 * 3];
          const b2 = b & SEEN_CELLS[cell2 * 3 + 1];
          const c2 = c & SEEN_CELLS[cell2 * 3 + 2];
          if (isFew(a2, b2, c2)) continue;
          const n = readCommon(grid, a2, b2, c2);
          const values2 = grid.candidates[cell2];
          const twins02 = sees(cell0, cell2);
          const twins12 = sees(cell1, cell2);
          let allowed0 = 0;
          let allowed1 = 0;
          let allowed2 = 0;
          for (let m0 = values0; m0; m0 &= m0 - 1) {
            const v0 = m0 & -m0;
            const left0 = twins02 ? values2 & ~v0 : values2;
            for (let m1 = twins01 ? values1 & ~v0 : values1; m1; m1 &= m1 - 1) {
              const v1 = m1 & -m1;
              const left = leftBy(n, v0 | v1, twins12 ? left0 & ~v1 : left0);
              if (left === 0) continue;
              allowed0 |= v0;
              allowed1 |= v1;
              allowed2 |= left;
              if (allowed1 === values1 && allowed2 === values2) break;
            }
          }
          if (allowed0 === values0 && allowed1 === values1 && allowed2 === values2) continue;
          if (add(exclusionHint(grid, [cell0, cell1, cell2], [allowed0, allowed1, allowed2]))) return true;
        }
      }
    }
  }
  return false;
};
