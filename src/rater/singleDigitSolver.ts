// HoDoKu's Skyscraper, 2-String Kite and Empty Rectangle, for the
// HoDoKu-compatible rater (docs/hodoku-rater.md, part 3c). Ported from
// HoDoKu 2.2's SingleDigitPatternSolver (GPLv3). Frozen. Duals are off by
// default (Options.allowDualsAndSiamese), as are Empty Rectangles with only
// two candidates in the box (allowErsWithOnlyTwoCandidates), so HoDoKu
// takes the first pattern its search meets.
import { PEERS, UNITS, bit, rowOf, colOf, boxOf } from '../engine/board';
import type { HodokuSudoku } from './hodokuSudoku';
import type { RaterStep } from './simpleSolver';

const SEES = new Uint8Array(81 * 81);
for (let a = 0; a < 81; a++) for (const b of PEERS[a]) SEES[a * 81 + b] = 1;

/** the first two cells of house `h` holding `cand`, for houses where it is twice */
function twoCells(s: HodokuSudoku, h: number, cand: number): number[] {
  const out: number[] = [];
  for (const c of UNITS[h])
    if (s.cells[c] & bit(cand)) {
      out.push(c);
      if (out.length >= 2) break;
    }
  return out;
}

/** SingleDigitPatternSolver.findSkyscraper: rows for every digit, then columns */
export function findSkyscraper(s: HodokuSudoku): RaterStep | null {
  for (const lines of [true, false]) {
    const base = lines ? 0 : 9;
    const across = lines ? colOf : rowOf;
    for (let cand = 1; cand <= 9; cand++) {
      const only2: number[][] = [];
      for (let h = base; h < base + 9; h++) if (s.free[h * 10 + cand] === 2) only2.push(twoCells(s, h, cand));
      for (let i = 0; i < only2.length; i++)
        for (let j = i + 1; j < only2.length; j++) {
          let found = false;
          let other = 1;
          if (across(only2[i][0]) === across(only2[j][0])) found = true;
          if (!found && across(only2[i][1]) === across(only2[j][1])) {
            found = true;
            other = 0;
          }
          if (!found) continue;
          if (across(only2[i][other]) === across(only2[j][other])) continue;
          const a = only2[i][other];
          const b = only2[j][other];
          const elim = PEERS[a].filter((c) => SEES[b * 81 + c] && s.cells[c] & bit(cand));
          if (elim.length) return { type: 'SKYSCRAPER', place: [], elim: elim.map((c) => [c, cand]) };
        }
    }
  }
  return null;
}

/** SingleDigitPatternSolver.findTwoStringKite (its swaps of the pairs' cells carry over, as in HoDoKu) */
export function findTwoStringKite(s: HodokuSudoku): RaterStep | null {
  for (let cand = 1; cand <= 9; cand++) {
    const only2: number[][] = [];
    let rows = 0;
    let cols = 0;
    for (let h = 0; h < 18; h++)
      if (s.free[h * 10 + cand] === 2) {
        only2.push(twoCells(s, h, cand));
        if (h < 9) rows++;
        else cols++;
      }
    for (let i = 0; i < rows; i++)
      for (let j = rows; j < rows + cols; j++) {
        const r = only2[i];
        const c = only2[j];
        if (boxOf(r[0]) === boxOf(c[0])) {
          // as they are
        } else if (boxOf(r[0]) === boxOf(c[1])) {
          [c[0], c[1]] = [c[1], c[0]];
        } else if (boxOf(r[1]) === boxOf(c[0])) {
          [r[0], r[1]] = [r[1], r[0]];
        } else if (boxOf(r[1]) === boxOf(c[1])) {
          [c[0], c[1]] = [c[1], c[0]];
          [r[0], r[1]] = [r[1], r[0]];
        } else continue;
        if (r[0] === c[0] || r[0] === c[1] || r[1] === c[0] || r[1] === c[1]) continue;
        const cross = rowOf(c[1]) * 9 + colOf(r[1]);
        if (s.cells[cross] & bit(cand)) return { type: 'TWO_STRING_KITE', place: [], elim: [[cross, cand]] };
      }
  }
  return null;
}

// the nine ways to leave four cells of a box empty, and the row and column of the cross left (static block of the solver)
const ER_OFFSETS = [
  [0, 1, 9, 10],
  [0, 2, 9, 11],
  [1, 2, 10, 11],
  [0, 1, 18, 19],
  [0, 2, 18, 20],
  [1, 2, 19, 20],
  [9, 10, 18, 19],
  [9, 11, 18, 20],
  [10, 11, 19, 20]
];
const ER_LINE_OFFSETS = [2, 2, 2, 1, 1, 1, 0, 0, 0];
const ER_COL_OFFSETS = [2, 1, 0, 2, 1, 0, 2, 1, 0];
const ER_SETS: number[][][] = [];
const ER_LINES: number[][] = [];
const ER_COLS: number[][] = [];
{
  let indexOffset = 0;
  let lineOffset = 0;
  let colOffset = 0;
  for (let i = 0; i < 9; i++) {
    ER_SETS.push(ER_OFFSETS.map((o) => o.map((x) => x + indexOffset)));
    ER_LINES.push(ER_LINE_OFFSETS.map((x) => x + lineOffset));
    ER_COLS.push(ER_COL_OFFSETS.map((x) => x + colOffset));
    indexOffset += 3;
    colOffset += 3;
    if (i % 3 === 2) {
      indexOffset += 18;
      lineOffset += 3;
      colOffset = 0;
    }
  }
}

/** SingleDigitPatternSolver.findEmptyRectanglesForCandidate and checkEmptyRectangle, digit by digit */
export function findEmptyRectangle(s: HodokuSudoku): RaterStep | null {
  for (let cand = 1; cand <= 9; cand++) {
    const has = (c: number) => (s.cells[c] & bit(cand)) !== 0;
    for (let b = 0; b < 9; b++) {
      const free = s.free[(18 + b) * 10 + cand];
      if (free < 2 || free > 5) continue;
      const blockCands = UNITS[18 + b].filter(has);
      for (let j = 0; j < 9; j++) {
        if (ER_SETS[b][j].some(has)) continue;
        const erLine = ER_LINES[b][j];
        const erCol = ER_COLS[b][j];
        let notEnough = true;
        const inRow = blockCands.filter((c) => rowOf(c) === erLine);
        if (inRow.length >= 2) notEnough = false;
        if (!inRow.some((c) => colOf(c) !== erCol)) continue;
        const inCol = blockCands.filter((c) => colOf(c) === erCol);
        if (inCol.length >= 2) notEnough = false;
        if (!inCol.some((c) => rowOf(c) !== erLine)) continue;
        if (notEnough) continue;
        const step =
          checkEmptyRectangle(s, cand, b, UNITS[erLine], false, erCol) ??
          checkEmptyRectangle(s, cand, b, UNITS[9 + erCol], true, erLine);
        if (step) return step;
      }
    }
  }
  return null;
}

function checkEmptyRectangle(
  s: HodokuSudoku,
  cand: number,
  block: number,
  indices: number[],
  reversed: boolean,
  firstCol: number
): RaterStep | null {
  const has = (c: number) => (s.cells[c] & bit(cand)) !== 0;
  // in the row case: a column through the cell holding the digit twice; reversed, a row
  const across = (c: number) => (reversed ? UNITS[rowOf(c)] : UNITS[9 + colOf(c)]);
  const along = (c: number) => (reversed ? UNITS[9 + colOf(c)] : UNITS[rowOf(c)]);
  const colIn = (c: number) => (reversed ? rowOf(c) : colOf(c));
  for (const index of indices) {
    if (s.values[index] !== 0 || boxOf(index) === block || !has(index)) continue;
    const pair = across(index).filter(has);
    if (pair.length !== 2) continue;
    const index2 = pair[0] === index ? pair[1] : pair[0];
    for (const del of along(index2).filter(has)) {
      if (boxOf(del) === block) continue;
      if (colIn(del) === firstCol) return { type: 'EMPTY_RECTANGLE', place: [], elim: [[del, cand]] };
    }
  }
  return null;
}
