// Part 1 of the work: placing digits (definition, section 5). 101 imaginary
// solvers look the board over, one second for each open cell and look. How
// many looks a digit takes is luck, and the luck is fixed: solver i needs
// luck[(i + c)³ mod 101] for the digit of cell c. So every program gets the
// same number, and every cell meets every kind of luck once.
import { BITS, type Board, COUNT, HOUSES_OF, PEERS, cellOfMark, copyBoard, digitOfMark, openCells } from './board';
import { placeAllInView } from './inView';
import { LOOK_US, SOLVERS, SPEED_ELSEWHERE, SPEED_IN_BOX } from './parameters';

/** the looks a digit may take, luckiest last, in microseconds of looking at
 *  one cell times SPEED_IN_BOX: 1/101, 1/101 + 1/100, up to 1/101 + ... + 1/1.
 *  The average is one look */
export const luck: number[] = (() => {
  const table = new Array<number>(SOLVERS);
  let sum = 0;
  for (let k = SOLVERS - 1; k >= 0; k--) {
    sum += Math.floor((SPEED_IN_BOX * LOOK_US) / (k + 1));
    table[k] = sum;
  }
  return table;
})();

// What a cell's digit waits for is told by counters, so nobody has to search
// the board again: the places of digit d in house h at h × 9 + d, the marks
// of a cell at MARKS_IN + cell, the open cells of a house at OPEN_IN + h.
const MARKS_IN = 243;
const OPEN_IN = MARKS_IN + 81;
const COUNTERS = OPEN_IN + 27;

/** one cell that gets its digit during this stretch */
interface Task {
  cell: number;
  /** the counters that show the digit when they reach 1 */
  placesInBox: number;
  placesInRow: number;
  placesInColumn: number;
  marksInCell: number;
  openIn: [number, number, number];
  /** the marks that go when the digit is placed, each followed by the four counters it leaves */
  goes: Uint16Array;
}

function tasksOf(board: Board): Task[] {
  const end = copyBoard(board);
  placeAllInView(end);
  const tasks: Task[] = [];
  for (let cell = 0; cell < 81; cell++) {
    if (board.digit[cell] || !end.digit[cell]) continue;
    const digit = end.digit[cell] - 1;
    const [row, column, box] = HOUSES_OF[cell];
    const marks = BITS[board.marks[cell]].map((other) => cell * 9 + other);
    for (const peer of PEERS[cell]) if ((board.marks[peer] >> digit) & 1) marks.push(peer * 9 + digit);
    tasks.push({
      cell,
      placesInBox: box * 9 + digit,
      placesInRow: row * 9 + digit,
      placesInColumn: column * 9 + digit,
      marksInCell: MARKS_IN + cell,
      openIn: [OPEN_IN + row, OPEN_IN + column, OPEN_IN + box],
      goes: Uint16Array.from(
        marks.flatMap((mark) => {
          const at = cellOfMark(mark);
          return [mark, MARKS_IN + at, ...HOUSES_OF[at].map((house) => house * 9 + digitOfMark(mark))];
        })
      )
    });
  }
  return tasks;
}

function countersOf(board: Board): Uint8Array {
  const counters = new Uint8Array(COUNTERS);
  for (let cell = 0; cell < 81; cell++) {
    if (board.digit[cell]) continue;
    counters[MARKS_IN + cell] = COUNT[board.marks[cell]];
    for (const house of HOUSES_OF[cell]) {
      counters[OPEN_IN + house]++;
      for (const digit of BITS[board.marks[cell]]) counters[house * 9 + digit]++;
    }
  }
  return counters;
}

/**
 * The microseconds all solvers together need for one stretch: from this
 * board until no digit is in view. Each of them starts from the same board,
 * and all end with the same digits placed. The puzzle has one solution, so a
 * digit in view is the right one for its cell and stays in view until it is
 * placed; one digit per cell is enough to follow.
 */
export function stretchCost(board: Board): number {
  const tasks = tasksOf(board);
  const start = countersOf(board);
  const openAtStart = openCells(board);
  const counters = new Uint8Array(COUNTERS);
  /** the solver that last took each mark away, so that none goes twice */
  const goneFor = new Int32Array(729).fill(-1);
  const need = new Float64Array(tasks.length);
  const speed = new Uint8Array(tasks.length);
  let total = 0;

  for (let solver = 0; solver < SOLVERS; solver++) {
    counters.set(start);
    const waiting = tasks.slice();
    for (let i = 0; i < tasks.length; i++) {
      const q = (solver + tasks[i].cell + 1) % SOLVERS; // the cells of the definition count from 1
      need[i] = luck[(q * q * q) % SOLVERS];
    }
    let open = openAtStart;
    while (waiting.length) {
      // the time until the next digit is found
      let time = Infinity;
      for (let i = 0; i < waiting.length; i++) {
        speed[i] = speedOf(waiting[i], counters);
        if (speed[i]) time = Math.min(time, Math.ceil(need[i] / speed[i]));
      }
      total += time * open;
      // every digit found by then is placed, all at once
      let kept = 0;
      const before = waiting.length;
      for (let i = 0; i < before; i++) {
        const task = waiting[i];
        const left = need[i] - time * speed[i];
        if (!speed[i] || left > 0) {
          need[kept] = left;
          waiting[kept++] = task;
          continue;
        }
        open--;
        for (const counter of task.openIn) counters[counter]--;
        const { goes } = task;
        for (let j = 0; j < goes.length; j += 5) {
          if (goneFor[goes[j]] === solver) continue;
          goneFor[goes[j]] = solver;
          counters[goes[j + 1]]--;
          counters[goes[j + 2]]--;
          counters[goes[j + 3]]--;
          counters[goes[j + 4]]--;
        }
      }
      waiting.length = kept;
    }
  }
  return total;
}

/** how fast the task's digit is being found now; 0 while it is not in view */
function speedOf(task: Task, counters: Uint8Array): number {
  const { openIn } = task;
  if (
    counters[task.placesInBox] === 1 ||
    counters[openIn[0]] === 1 ||
    counters[openIn[1]] === 1 ||
    counters[openIn[2]] === 1
  ) {
    return SPEED_IN_BOX;
  }
  if (counters[task.placesInRow] === 1 || counters[task.placesInColumn] === 1 || counters[task.marksInCell] === 1) {
    return SPEED_ELSEWHERE;
  }
  return 0;
}
