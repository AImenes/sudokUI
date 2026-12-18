// HoDoKu's XY-Wing, XYZ-Wing and W-Wing, for the HoDoKu-compatible rater
// (docs/hodoku-rater.md, part 3c). Ported from HoDoKu 2.2's WingSolver
// (GPLv3). Frozen. HoDoKu takes the first wing its search meets, so the
// order of the search is the rule.
import { PEERS, UNITS, bit, popcount } from '../engine/board';
import type { HodokuSudoku } from './hodokuSudoku';
import type { RaterStep } from './simpleSolver';

const SEES = new Uint8Array(81 * 81);
for (let a = 0; a < 81; a++) for (const b of PEERS[a]) SEES[a * 81 + b] = 1;
const digitsOf = (mask: number) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => mask & bit(d));

/** WingSolver.getWing: XY-Wing (pivot and pincers bivalue) or XYZ-Wing (pivot of three) */
export function findWing(s: HodokuSudoku, xyz: boolean): RaterStep | null {
  const bi: number[] = [];
  const tri: number[] = [];
  for (let i = 0; i < 81; i++) {
    const n = popcount(s.cells[i]);
    if (n === 2) bi.push(i);
    if (xyz && n === 3) tri.push(i);
  }
  const biTri = xyz ? tri : bi;
  for (let i = 0; i < biTri.length; i++)
    for (let j = xyz ? 0 : i + 1; j < bi.length; j++) {
      if (popcount(s.cells[biTri[i]] | s.cells[bi[j]]) !== 3) continue;
      for (let k = j + 1; k < bi.length; k++) {
        let index1 = biTri[i];
        let index2 = bi[j];
        let index3 = bi[k];
        let cell1 = s.cells[index1];
        let cell2 = s.cells[index2];
        let cell3 = s.cells[index3];
        if (popcount(cell1 | cell2 | cell3) !== 3) continue;
        if (cell1 === cell2 || cell2 === cell3 || cell3 === cell1) continue;
        const maxTries = xyz ? 1 : 3;
        for (let tries = 0; tries < maxTries; tries++) {
          if (tries === 1) {
            index1 = bi[j];
            index2 = biTri[i];
            cell1 = s.cells[index1];
            cell2 = s.cells[index2];
          } else if (tries === 2) {
            index1 = bi[k];
            index2 = bi[j];
            index3 = biTri[i];
            cell1 = s.cells[index1];
            cell2 = s.cells[index2];
            cell3 = s.cells[index3];
          }
          if (!SEES[index1 * 81 + index2] || !SEES[index1 * 81 + index3]) continue;
          const z = cell2 & cell3;
          if (popcount(z) !== 1) continue;
          const candZ = digitsOf(z)[0];
          const elim = PEERS[index2].filter(
            (c) => SEES[index3 * 81 + c] && s.cells[c] & z && (!xyz || SEES[index1 * 81 + c])
          );
          if (!elim.length) continue;
          return { type: xyz ? 'XYZ_WING' : 'XY_WING', place: [], elim: elim.map((c) => [c, candZ]) };
        }
      }
    }
  return null;
}

/** WingSolver.getWWing and checkLink: two equal bivalue cells joined by a strong link on the other digit */
export function findWWing(s: HodokuSudoku): RaterStep | null {
  for (let i = 0; i < 81; i++) {
    if (s.values[i] !== 0 || popcount(s.cells[i]) !== 2) continue;
    const cell1 = s.cells[i];
    const [cand1, cand2] = digitsOf(cell1);
    for (let j = i + 1; j < 81; j++) {
      if (s.cells[j] !== cell1) continue;
      for (const [a, b] of [
        [cand1, cand2],
        [cand2, cand1]
      ]) {
        const elim = PEERS[i].filter((c) => s.cells[c] & bit(a) && SEES[j * 81 + c]);
        if (!elim.length) continue;
        if (linked(s, b, i, j)) return { type: 'W_WING', place: [], elim: elim.map((c) => [c, a]) };
      }
    }
  }
  return null;
}

/** WingSolver.checkLink: a house with the digit twice, one cell seeing each wing cell */
function linked(s: HodokuSudoku, cand: number, index1: number, index2: number): boolean {
  for (let constr = 0; constr < 27; constr++) {
    if (s.free[constr * 10 + cand] !== 2) continue;
    let sees1 = false;
    let sees2 = false;
    for (const c of UNITS[constr]) {
      if (c !== index1 && c !== index2 && s.cells[c] & bit(cand)) {
        if (SEES[c * 81 + index1]) sees1 = true;
        else if (SEES[c * 81 + index2]) sees2 = true;
      }
      if (sees1 && sees2) break;
    }
    if (sees1 && sees2) return true;
  }
  return false;
}
