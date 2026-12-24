// How many solutions a grid has: none, one, or more than one.
import { BITS, COUNT, HOUSES, clashes, readBoard } from './board';
import { type FastBoard, copyInto, emptyFastBoard, fastBoard, follow } from './follow';

/** the first solutions found, as 81 digits each; it stops at two */
export function solutionsOf(grid: string): string[] {
  const found: string[] = [];
  if (clashes(grid)) return found;
  const board = readBoard(grid);
  const start = fastBoard(board);
  // an open cell without marks, or a digit without a place, before any step
  if (board.digit.some((digit, cell) => !digit && !board.marks[cell]) || start.left.includes(0)) return found;
  search(start, found);
  return found;
}

function search(board: FastBoard, found: string[]): void {
  let tightest = -1;
  for (let cell = 0; cell < 81; cell++) {
    if (board.digit[cell]) continue;
    if (tightest < 0 || COUNT[board.marks[cell]] < COUNT[board.marks[tightest]]) tightest = cell;
  }
  if (tightest < 0) {
    found.push(board.digit.join(''));
    return;
  }
  // try the marks of the tightest cell, or the places of a digit that has fewer
  let tries = BITS[board.marks[tightest]].map((digit) => tightest * 9 + digit);
  for (let k = 0; k < 243; k++) {
    if (board.left[k] >= tries.length) continue;
    const digit = k % 9;
    tries = HOUSES[(k / 9) | 0].filter((cell) => (board.marks[cell] >> digit) & 1).map((cell) => cell * 9 + digit);
  }
  for (const mark of tries) {
    const next = emptyFastBoard();
    copyInto(next, board);
    if (!follow(next, mark, 'place')) search(next, found);
    if (found.length > 1) return;
  }
}
