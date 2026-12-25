// The five rungs of eliminations (definition, section 6). Each function gives
// the marks its kind of find removes; a mark may be named more than once.
import {
  BITS,
  type Board,
  COUNT,
  HOUSES,
  HOUSES_OF,
  PEERS,
  cellOfMark,
  digitOfMark,
  placesOf
} from './board';
import { SHORT_CHAIN_LINKS } from './parameters';
import { trials, trialsWithinTrials } from './trials';

export type Rung = 0 | 1 | 2 | 3 | 4;

/** the lowest rung where anything is found, with every mark that goes there; null when no rung helps */
export function lowestRung(board: Board): { rung: Rung; marks: Set<number> } | null {
  const places = placesOf(board);
  const rungs: (() => number[])[] = [
    () => [...lockedCandidates(places), ...subsets(board, places, 2)],
    () => [...subsets(board, places, 3), ...chains(board, places, SHORT_CHAIN_LINKS)],
    () => chains(board, places, Infinity),
    () => trials(board),
    () => trialsWithinTrials(board)
  ];
  for (let rung = 0; rung < rungs.length; rung++) {
    const marks = new Set(rungs[rung]());
    if (marks.size) return { rung: rung as Rung, marks };
  }
  return null;
}

/** all places of a digit in one house lie in a second house too, so the digit leaves the rest of the second */
function lockedCandidates(places: Uint16Array): number[] {
  const gone: number[] = [];
  for (let house = 0; house < 27; house++) {
    for (let digit = 0; digit < 9; digit++) {
      const cells = BITS[places[house * 9 + digit]].map((i) => HOUSES[house][i]);
      if (cells.length < 2) continue;
      for (const second of HOUSES_OF[cells[0]]) {
        if (second === house || !cells.every((cell) => HOUSES_OF[cell].includes(second))) continue;
        for (const i of BITS[places[second * 9 + digit]]) {
          const cell = HOUSES[second][i];
          if (!cells.includes(cell)) gone.push(cell * 9 + digit);
        }
      }
    }
  }
  return gone;
}

const GROUPS_OF = [2, 3].map((size) => BITS.flatMap((bits, set) => (bits.length === size ? [set] : [])));

/**
 * Pairs (size 2) and triples (size 3). Naked: `size` open cells of a house
 * have exactly `size` marks between them, which leave the house's other
 * cells. Hidden: `size` digits of a house have exactly `size` places between
 * them, and every other mark leaves those cells.
 */
function subsets(board: Board, places: Uint16Array, size: 2 | 3): number[] {
  const gone: number[] = [];
  for (let house = 0; house < 27; house++) {
    const cells = HOUSES[house];
    let open = 0;
    for (let i = 0; i < 9; i++) if (board.marks[cells[i]]) open |= 1 << i;
    if (COUNT[open] <= size) continue;
    for (const group of GROUPS_OF[size - 2]) {
      const members = BITS[group];
      // the group as cells of the house
      if (!(group & ~open)) {
        let digits = 0;
        for (const i of members) digits |= board.marks[cells[i]];
        if (COUNT[digits] === size) {
          for (const i of BITS[open & ~group]) {
            for (const digit of BITS[board.marks[cells[i]] & digits]) gone.push(cells[i] * 9 + digit);
          }
        }
      }
      // the group as digits
      if (members.every((digit) => places[house * 9 + digit])) {
        let where = 0;
        for (const digit of members) where |= places[house * 9 + digit];
        if (COUNT[where] === size) {
          for (const i of BITS[where]) {
            for (const digit of BITS[board.marks[cells[i]] & ~group]) gone.push(cells[i] * 9 + digit);
          }
        }
      }
    }
  }
  return gone;
}

/**
 * Chains of up to `longest` strong links. Assume mark a is false: what is
 * strongly linked to a false mark is true, and what conflicts with a true
 * mark is false. A mark b shown true this way means that a or b is true, so
 * every other mark in conflict with both goes. If b is a itself, a is true
 * and everything in conflict with it goes. The search goes outwards one
 * strong link at a time, so each b is met at its shortest distance.
 */
function chains(board: Board, places: Uint16Array, longest: number): number[] {
  const marks: number[] = [];
  const numberOf = new Int16Array(729).fill(-1);
  for (let cell = 0; cell < 81; cell++) {
    for (const digit of BITS[board.marks[cell]]) {
      numberOf[cell * 9 + digit] = marks.length;
      marks.push(cell * 9 + digit);
    }
  }
  const n = marks.length;
  const inConflict = new Uint8Array(n * n);
  const conflicts: number[][] = [];
  const strong: number[][] = [];
  for (let a = 0; a < n; a++) {
    const cell = cellOfMark(marks[a]);
    const digit = digitOfMark(marks[a]);
    const inCell = BITS[board.marks[cell]].filter((other) => other !== digit).map((other) => numberOf[cell * 9 + other]);
    const inHouses = PEERS[cell]
      .filter((peer) => (board.marks[peer] >> digit) & 1)
      .map((peer) => numberOf[peer * 9 + digit]);
    conflicts.push([...inCell, ...inHouses]);
    for (const b of conflicts[a]) inConflict[a * n + b] = 1;
    // the only other mark of the cell, and the only other place in each house
    const partners = new Set(inCell.length === 1 ? inCell : []);
    for (const house of HOUSES_OF[cell]) {
      const where = BITS[places[house * 9 + digit]];
      if (where.length !== 2) continue;
      for (const i of where) if (HOUSES[house][i] !== cell) partners.add(numberOf[HOUSES[house][i] * 9 + digit]);
    }
    strong.push([...partners]);
  }

  const gone: number[] = [];
  const shownTrue = new Uint8Array(n);
  const shownFalse = new Uint8Array(n);
  for (let a = 0; a < n; a++) {
    if (!strong[a].length) continue;
    shownTrue.fill(0);
    shownFalse.fill(0);
    shownFalse[a] = 1;
    let falseMarks = [a];
    for (let links = 1; links <= longest && falseMarks.length; links++) {
      const trueMarks: number[] = [];
      for (const from of falseMarks) {
        for (const to of strong[from]) {
          if (shownTrue[to]) continue;
          shownTrue[to] = 1;
          trueMarks.push(to);
        }
      }
      falseMarks = [];
      for (const b of trueMarks) {
        for (const to of conflicts[b]) {
          if (shownFalse[to]) continue;
          shownFalse[to] = 1;
          falseMarks.push(to);
        }
        if (b < a) continue; // the same chain read backwards is met from its other end
        for (const other of conflicts[a]) {
          if (b === a || (other !== b && inConflict[b * n + other])) gone.push(marks[other]);
        }
      }
    }
  }
  return gone;
}
