// Digits in view (definition, section 4): those a player can write now
// without striking out a single pencil mark first.
import { BITS, type Board, COUNT, HOUSES_OF, place } from './board';

const placedOnce = new Uint16Array(27);
const placedTwice = new Uint16Array(27);
const open = new Uint8Array(27);

/** every mark in view, in order of cell, then digit */
export function digitsInView(board: Board): number[] {
  placedOnce.fill(0);
  placedTwice.fill(0);
  open.fill(0);
  for (let cell = 0; cell < 81; cell++) {
    if (board.digit[cell]) continue;
    for (const house of HOUSES_OF[cell]) {
      open[house]++;
      placedTwice[house] |= placedOnce[house] & board.marks[cell];
      placedOnce[house] |= board.marks[cell];
    }
  }
  const view: number[] = [];
  for (let cell = 0; cell < 81; cell++) {
    const marks = board.marks[cell];
    if (!marks) continue;
    const [row, column, box] = HOUSES_OF[cell];
    const lastInHouse = open[row] === 1 || open[column] === 1 || open[box] === 1;
    const alone = COUNT[marks] === 1;
    // otherwise, the digits whose only place in some house this is
    const seen = lastInHouse || alone ? marks : marks & ~(placedTwice[row] & placedTwice[column] & placedTwice[box]);
    for (const digit of BITS[seen]) view.push(cell * 9 + digit);
  }
  return view;
}

/** places digits in view until none is left; true when that placed anything */
export function placeAllInView(board: Board): boolean {
  let placedAny = false;
  for (let view = digitsInView(board); view.length; view = digitsInView(board)) {
    placedAny = true;
    for (const mark of view) {
      const cell = (mark / 9) | 0;
      if (!board.digit[cell]) place(board, cell, mark % 9);
    }
  }
  return placedAny;
}
