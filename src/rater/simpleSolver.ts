// HoDoKu's subsets, locked candidates, BUG+1 and brute force, for the
// HoDoKu-compatible rater (docs/hodoku-rater.md, part 3). Ported from
// HoDoKu 2.2's SimpleSolver, UniquenessSolver.getBugPlus1 and
// BruteForceSolver (GPLv3). Frozen: each finder returns the step HoDoKu's
// returns, its removals listed in the order HoDoKu removes them, which
// decides the order of the singles that follow (src/rater/hodokuSudoku.ts).
import { CELL_UNITS, UNITS, bit, popcount } from '../engine/board';
import type { HodokuSudoku } from './hodokuSudoku';

export interface RaterStep {
  type: string;
  /** [cell, digit], set in this order */
  place: [number, number][];
  /** [cell, digit], removed in this order (an entry may come twice, as in HoDoKu) */
  elim: [number, number][];
}

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const digitsOf = (mask: number) => DIGITS.filter((d) => mask & bit(d));
const ROWS = UNITS.slice(0, 9);
const COLS = UNITS.slice(9, 18);
const BLOCKS = UNITS.slice(18, 27);

/**
 * SimpleSolver.createSubsetStep: the removals of a naked or hidden subset,
 * and whether HoDoKu calls a naked pair or triple locked (it shares a box
 * and a line and removes candidates in two of them, a line's removals
 * counting only outside the box).
 */
function subsetStep(s: HodokuSudoku, cells: number[], cands: number, hidden: boolean, type: string) {
  const constraint = CELL_UNITS[cells[0]];
  const same = [0, 1, 2].map((j) => cells.every((c) => CELL_UNITS[c][j] === constraint[j]));
  const elim: [number, number][] = [];
  let found = 0;
  if (hidden) {
    for (const c of cells) for (const d of digitsOf(s.cells[c] & ~cands)) elim.push([c, d]);
  } else {
    const foundIn = [false, false, false];
    for (let i = 0; i < 3; i++) {
      if (!same[i]) continue;
      for (const c of UNITS[constraint[i]]) {
        if (cells.includes(c)) continue;
        for (const d of digitsOf(s.cells[c] & cands)) {
          elim.push([c, d]);
          if (!foundIn[i] && (i === 2 || CELL_UNITS[c][2] !== constraint[2])) {
            foundIn[i] = true;
            found++;
          }
        }
      }
    }
  }
  if (!elim.length) return null;
  const locked = cells.length < 4 && found > 1 && !hidden && same[2] && (same[0] || same[1]);
  const t = locked ? (type === 'NAKED_PAIR' ? 'LOCKED_PAIR' : type === 'NAKED_TRIPLE' ? 'LOCKED_TRIPLE' : type) : type;
  return { step: { type: t, place: [], elim } as RaterStep, locked };
}

const NAKED = ['', '', 'NAKED_PAIR', 'NAKED_TRIPLE', 'NAKED_QUADRUPLE'];
const HIDDEN = ['', '', 'HIDDEN_PAIR', 'HIDDEN_TRIPLE', 'HIDDEN_QUADRUPLE'];

/** SimpleSolver.findNakedXleInEntity, the first step that is (or, without lockedOnly, is not) locked */
function nakedInHouses(s: HodokuSudoku, houses: number[][], n: number, lockedOnly: boolean): RaterStep | null {
  for (const house of houses) {
    const cells = house.filter((c) => s.cells[c] !== 0 && popcount(s.cells[c]) <= n);
    if (cells.length < n) continue;
    const pick: number[] = [];
    const walk = (from: number, mask: number): RaterStep | null => {
      for (let i = from; i <= cells.length - (n - pick.length); i++) {
        const m = mask | s.cells[cells[i]];
        if (popcount(m) > n) continue;
        pick.push(cells[i]);
        let r: RaterStep | null = null;
        if (pick.length === n) {
          if (popcount(m) === n) {
            const sub = subsetStep(s, pick, m, false, NAKED[n]);
            if (sub && sub.locked === lockedOnly) r = sub.step;
          }
        } else r = walk(i + 1, m);
        pick.pop();
        if (r) return r;
      }
      return null;
    };
    const r = walk(0, 0);
    if (r) return r;
  }
  return null;
}

/** SimpleSolver.findNakedXle: a locked subset is looked for in the boxes; a naked one in boxes, rows, columns */
export function findNakedSubset(s: HodokuSudoku, n: number, lockedOnly: boolean): RaterStep | null {
  if (lockedOnly) return nakedInHouses(s, BLOCKS, n, true);
  return nakedInHouses(s, BLOCKS, n, false) ?? nakedInHouses(s, ROWS, n, false) ?? nakedInHouses(s, COLS, n, false);
}

/** SimpleSolver.findHiddenXleInEntity */
function hiddenInHouses(s: HodokuSudoku, base: number, houses: number[][], n: number): RaterStep | null {
  for (let h = 0; h < 9; h++) {
    const house = houses[h];
    if (house.filter((c) => s.cells[c] !== 0).length <= n) continue;
    // the digits in at most n cells of the house, and where each is (bit j for the house's j-th cell)
    const where: number[] = [];
    const digits: number[] = [];
    for (const d of DIGITS) {
      const free = s.free[(base + h) * 10 + d];
      if (free !== 0 && free <= n) {
        digits.push(d);
        where[d] = house.reduce((m, c, j) => (s.cells[c] & bit(d) ? m | (1 << j) : m), 0);
      }
    }
    if (digits.length < n) continue;
    const pick: number[] = [];
    const walk = (from: number, places: number): RaterStep | null => {
      for (let i = from; i <= digits.length - (n - pick.length); i++) {
        const p = places | where[digits[i]];
        pick.push(digits[i]);
        let r: RaterStep | null = null;
        if (pick.length === n) {
          if (popcount(p) === n) {
            const cells = house.filter((_, j) => p & (1 << j));
            const cands = pick.reduce((m, d) => m | bit(d), 0);
            r = subsetStep(s, cells, cands, true, HIDDEN[n])?.step ?? null;
          }
        } else r = walk(i + 1, p);
        pick.pop();
        if (r) return r;
      }
      return null;
    };
    const r = walk(0, 0);
    if (r) return r;
  }
  return null;
}

/** SimpleSolver.findHiddenXle: boxes, rows, columns */
export function findHiddenSubset(s: HodokuSudoku, n: number): RaterStep | null {
  return hiddenInHouses(s, 18, BLOCKS, n) ?? hiddenInHouses(s, 0, ROWS, n) ?? hiddenInHouses(s, 9, COLS, n);
}

/** SimpleSolver.createLockedCandidatesStep: the digit leaves every cell of `target` outside `skip` */
function lockedStep(s: HodokuSudoku, type: string, d: number, skip: number, target: number): RaterStep {
  const elim: [number, number][] = [];
  for (const c of UNITS[target]) if (s.cells[c] & bit(d) && !CELL_UNITS[c].includes(skip)) elim.push([c, d]);
  return { type, place: [], elim };
}

/** SimpleSolver.findLockedCandidatesInEntityN: house by house, digit by digit */
function lockedInHouses(s: HodokuSudoku, base: number): RaterStep | null {
  for (let h = 0; h < 9; h++)
    for (const d of DIGITS) {
      const free = s.free[(base + h) * 10 + d];
      if (free !== 2 && free !== 3) continue;
      const cells = UNITS[base + h].filter((c) => s.cells[c] & bit(d));
      const first = CELL_UNITS[cells[0]];
      const same = [0, 1, 2].map((j) => cells.every((c) => CELL_UNITS[c][j] === first[j]));
      if (base === 18) {
        let target = -1;
        if (same[0] && s.free[first[0] * 10 + d] > free) target = first[0];
        else if (same[1] && s.free[first[1] * 10 + d] > free) target = first[1];
        else continue;
        return lockedStep(s, 'LOCKED_CANDIDATES_1', d, base + h, target);
      }
      if (same[2] && s.free[first[2] * 10 + d] > free)
        return lockedStep(s, 'LOCKED_CANDIDATES_2', d, base + h, first[2]);
    }
  return null;
}

/** SimpleSolver.findLockedCandidates: pointing from the boxes; claiming from the rows, then the columns */
export function findLockedCandidates(s: HodokuSudoku, type: 'LOCKED_CANDIDATES_1' | 'LOCKED_CANDIDATES_2') {
  return type === 'LOCKED_CANDIDATES_1' ? lockedInHouses(s, 18) : (lockedInHouses(s, 0) ?? lockedInHouses(s, 9));
}

/**
 * UniquenessSolver.getBugPlus1: one cell with three candidates, every other
 * with two, and one digit three times in each of that cell's houses. HoDoKu
 * removes the cell's other two candidates; the Naked Single that follows is
 * a step of its own.
 */
export function findBugPlus1(s: HodokuSudoku): RaterStep | null {
  let three = -1;
  for (let c = 0; c < 81; c++) {
    const n = popcount(s.cells[c]);
    if (n > 3) return null;
    if (n === 3) {
      if (three !== -1) return null;
      three = c;
    }
  }
  if (three === -1) return null;
  let cand = -1;
  const houses = [-1, -1, -1];
  for (let h = 0; h < 27; h++)
    for (const d of DIGITS) {
      const n = s.free[h * 10 + d];
      if (n > 3) return null;
      if (n === 3) {
        const kind = Math.floor(h / 9);
        if (houses[kind] !== -1 || (cand !== -1 && cand !== d)) return null;
        cand = d;
        houses[kind] = h;
      }
    }
  if (cand === -1 || !(s.cells[three] & bit(cand)) || CELL_UNITS[three].some((h, k) => h !== houses[k])) return null;
  return { type: 'BUG_PLUS_1', place: [], elim: digitsOf(s.cells[three] & ~bit(cand)).map((d) => [three, d]) };
}

/** BruteForceSolver.getBruteForce: the middle one of the empty cells, set to the solution's digit */
export function bruteForce(s: HodokuSudoku, solution: ArrayLike<number>): RaterStep | null {
  const empty: number[] = [];
  for (let c = 0; c < 81; c++) if (s.values[c] === 0) empty.push(c);
  if (!empty.length) return null;
  const cell = empty[Math.floor(empty.length / 2)];
  return { type: 'BRUTE_FORCE', place: [[cell, solution[cell]]], elim: [] };
}
