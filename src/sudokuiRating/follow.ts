// Following singles as far as they go. Two parts of the rating need it, both
// very often: counting a grid's solutions (solutions.ts), and trying a
// pencil mark out to see whether it breaks the grid (trials.ts). So this
// board also counts, for every digit and house, how many places are left,
// and a queue holds the digits that have become forced.
import { BITS, type Board, COUNT, HOUSES, HOUSES_OF, PEERS, cellOfMark, digitOfMark } from './board';

export interface FastBoard extends Board {
  /** left[house × 9 + digit]: the digit's places left in the house, or DONE once it is placed there */
  left: Uint8Array;
}

const DONE = 100;
const queue = new Int32Array(4096);

export const emptyFastBoard = (): FastBoard => ({
  digit: new Uint8Array(81),
  marks: new Uint16Array(81),
  left: new Uint8Array(243)
});

export function fastBoard(board: Board): FastBoard {
  const fast = { digit: board.digit.slice(), marks: board.marks.slice(), left: new Uint8Array(243) };
  for (let cell = 0; cell < 81; cell++) {
    for (const house of HOUSES_OF[cell]) {
      if (fast.digit[cell]) fast.left[house * 9 + fast.digit[cell] - 1] = DONE;
      else for (const digit of BITS[fast.marks[cell]]) fast.left[house * 9 + digit]++;
    }
  }
  return fast;
}

export function copyInto(to: FastBoard, from: FastBoard): void {
  to.digit.set(from.digit);
  to.marks.set(from.marks);
  to.left.set(from.left);
}

/**
 * Places one mark, or takes it away, and then places every digit that is the
 * only mark in its cell or has only one place left in a house, until none is
 * left. True when that breaks the grid: a cell without marks, a digit
 * without a place, or a digit twice in a house. The board is then no longer
 * of use.
 */
export function follow(board: FastBoard, mark: number, what: 'place' | 'remove'): boolean {
  const { digit: placed, marks, left } = board;
  let waiting = 0;

  /** a digit has one place less in the cell's three houses; false when a house has none left */
  const loseAPlace = (cell: number, digit: number): boolean => {
    for (const house of HOUSES_OF[cell]) {
      const k = house * 9 + digit;
      if (left[k] >= DONE) continue;
      left[k]--;
      if (left[k] === 0) return false;
      if (left[k] === 1) {
        for (const other of HOUSES[house]) {
          if (other !== cell && (marks[other] >> digit) & 1) queue[waiting++] = other * 9 + digit;
        }
      }
    }
    return true;
  };

  /** a mark goes; false when that breaks the grid */
  const remove = (cell: number, digit: number): boolean => {
    marks[cell] &= ~(1 << digit);
    if (!marks[cell]) return false;
    if (COUNT[marks[cell]] === 1) queue[waiting++] = cell * 9 + BITS[marks[cell]][0];
    return loseAPlace(cell, digit);
  };

  if (what === 'place') queue[waiting++] = mark;
  else if (!remove(cellOfMark(mark), digitOfMark(mark))) return true;

  for (let next = 0; next < waiting; next++) {
    const cell = cellOfMark(queue[next]);
    const digit = digitOfMark(queue[next]);
    if (placed[cell]) {
      if (placed[cell] !== digit + 1) return true;
      continue;
    }
    if (!((marks[cell] >> digit) & 1)) return true;
    const others = BITS[marks[cell] & ~(1 << digit)];
    placed[cell] = digit + 1;
    marks[cell] = 0;
    for (const house of HOUSES_OF[cell]) left[house * 9 + digit] = DONE;
    for (const other of others) if (!loseAPlace(cell, other)) return true;
    for (const peer of PEERS[cell]) if ((marks[peer] >> digit) & 1 && !remove(peer, digit)) return true;
  }
  return false;
}
