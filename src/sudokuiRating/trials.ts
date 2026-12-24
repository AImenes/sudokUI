// Rungs 3 and 4 (definition, section 6). Suppose one mark is true, place it
// and follow the singles. If the grid breaks, the mark was wrong and goes.
import { BITS, type Board, cellOfMark, digitOfMark } from './board';
import { type FastBoard, copyInto, emptyFastBoard, fastBoard, follow } from './follow';

const outer = emptyFastBoard();
const inner = emptyFastBoard();

/** every mark that a trial shows to be wrong */
export function trials(board: Board): number[] {
  const start = fastBoard(board);
  return marksOn(board).filter((mark) => {
    copyInto(outer, start);
    return follow(outer, mark, 'place');
  });
}

/** every mark that a trial within a trial shows to be wrong */
export function trialsWithinTrials(board: Board): number[] {
  const start = fastBoard(board);
  return marksOn(board).filter((mark) => breaksWithInnerTrials(start, mark));
}

function marksOn(board: Board): number[] {
  const marks: number[] = [];
  for (let cell = 0; cell < 81; cell++) for (const digit of BITS[board.marks[cell]]) marks.push(cell * 9 + digit);
  return marks;
}

/** inside the trial of one mark, a plain trial of every mark still left there,
 *  round and round, until 729 in a row have shown nothing. The order makes no
 *  difference: a mark refuted once stays refuted when other marks go */
function breaksWithInnerTrials(start: FastBoard, mark: number): boolean {
  copyInto(outer, start);
  if (follow(outer, mark, 'place')) return true;
  let quiet = 0;
  for (let next = 0; quiet < 729; next = (next + 1) % 729) {
    quiet++;
    if (!((outer.marks[cellOfMark(next)] >> digitOfMark(next)) & 1)) continue;
    copyInto(inner, outer);
    if (!follow(inner, next, 'place')) continue;
    if (follow(outer, next, 'remove')) return true;
    quiet = 0;
  }
  return false;
}
