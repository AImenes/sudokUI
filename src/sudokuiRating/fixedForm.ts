// One fixed form of a puzzle (definition, section 2). A puzzle that has been
// turned, had its lines swapped or its digits renamed is still the same
// puzzle and must get the same rating. So the rating works on one agreed
// version of it: the one whose SOLUTION, with its first row renamed to
// 123456789, reads as the smallest text. The solution decides first. When
// several versions tie, the givens break the tie, and then an extra given
// can change how the cells are numbered.
//
// There are 3,359,232 versions. This builds them row by row and keeps only
// those that are still the smallest so far.

const ORDERS = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0]
];

/** one way of reading the solution: its rows chosen so far, all its columns, and the new names of the digits */
interface Reading {
  turned: boolean;
  rows: number[];
  columns: number[];
  /** names[digit]: the new name of a digit 1 to 9; names[0] = 0, an open cell */
  names: number[];
}

/** keeps the readings whose newest row is the smallest offered so far */
class Smallest {
  row: number[] | null = null;
  readings: Reading[] = [];

  offer(row: number[], reading: Reading): void {
    const order = this.row ? compare(row, this.row) : -1;
    if (order > 0) return;
    if (order < 0) {
      this.row = row;
      this.readings = [];
    }
    this.readings.push(reading);
  }
}

function compare(a: number[], b: number[]): number {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

const turn = (grid: number[]) => grid.map((_, cell) => grid[(cell % 9) * 9 + Math.floor(cell / 9)]);

/** the puzzle's givens in its fixed form, as 81 digits with 0 for an open cell */
export const fixedForm = (puzzle: string, solution: string): string => inFixedForm(puzzle, solution).form;

/** a puzzle's fixed form, and where its own cells (0 to 80, in reading order) and digits stand in it */
export interface InFixedForm {
  form: string;
  cell: (cell: number) => number;
  digit: (digit: number) => number;
}

/**
 * The same, with the way there. A puzzle that is symmetric in itself, givens
 * and all, has more than one way: then it is the first of them, so a cell and
 * its mirror image are still two cells, and which is which may differ on a
 * turned copy.
 */
export function inFixedForm(puzzle: string, solution: string): InFixedForm {
  const givens = Array.from(puzzle, (sign) => (sign >= '1' && sign <= '9' ? Number(sign) : 0));
  const upright = Array.from(solution, Number);
  const sideways = turn(upright);

  let readings = firstTwoRows(upright, sideways);
  for (let r = 2; r < 9; r++) readings = nextRow(readings, r, upright, sideways);

  // Several readings are left only when the solution is symmetric in itself
  // (about 1 in 10,000). Then the smallest text of the givens decides.
  const sidewaysGivens = turn(givens);
  const { form, reading } = readings
    .map((reading) => {
      const { turned, rows, columns, names } = reading;
      const from = turned ? sidewaysGivens : givens;
      return { form: rows.map((row) => columns.map((column) => names[from[row * 9 + column]]).join('')).join(''), reading };
    })
    .reduce((least, one) => (one.form < least.form ? one : least));
  return {
    form,
    cell: (cell) => {
      const [row, column] = [Math.floor(cell / 9), cell % 9];
      const [across, along] = reading.turned ? [column, row] : [row, column];
      return reading.rows.indexOf(across) * 9 + reading.columns.indexOf(along);
    },
    digit: (digit) => reading.names[digit]
  };
}

/** Row 1 always reads 123456789 after renaming, so row 2 is the first that
 *  tells readings apart. This tries every pair of rows of one band with
 *  every order of the columns. */
function firstTwoRows(upright: number[], sideways: number[]): Reading[] {
  const smallest = new Smallest();
  for (const turned of [false, true]) {
    const grid = turned ? sideways : upright;
    for (let first = 0; first < 9; first++) {
      for (const step of [1, 2]) {
        const second = 3 * Math.floor(first / 3) + ((first % 3) + step) % 3;
        for (const boxes of ORDERS) {
          for (const orderA of ORDERS) {
            for (const orderB of ORDERS) {
              const six = [...orderA.map((i) => 3 * boxes[0] + i), ...orderB.map((i) => 3 * boxes[1] + i)];
              // the digits under columns 7 to 9 have no name yet; it will be 7 at least
              const soFar = new Array<number>(10).fill(7);
              six.forEach((column, i) => (soFar[grid[first * 9 + column]] = i + 1));
              const atBest = six.map((column) => soFar[grid[second * 9 + column]]);
              if (smallest.row && compare(atBest, smallest.row) > 0) continue;
              for (const orderC of ORDERS) {
                const columns = [...six, ...orderC.map((i) => 3 * boxes[2] + i)];
                const names = new Array<number>(10).fill(0);
                columns.forEach((column, i) => (names[grid[first * 9 + column]] = i + 1));
                const row = columns.map((column) => names[grid[second * 9 + column]]);
                smallest.offer(row, { turned, rows: [first, second], columns, names });
              }
            }
          }
        }
      }
    }
  }
  return smallest.readings;
}

/** the row that may come next in a reading: from the same band until it is full, then from a band not used yet */
function nextRow(readings: Reading[], r: number, upright: number[], sideways: number[]): Reading[] {
  const bandOf = (row: number) => Math.floor(row / 3);
  const smallest = new Smallest();
  for (const reading of readings) {
    const grid = reading.turned ? sideways : upright;
    const bandsUsed = new Set(reading.rows.map(bandOf));
    for (let row = 0; row < 9; row++) {
      if (reading.rows.includes(row)) continue;
      const fits = r % 3 ? bandOf(row) === bandOf(reading.rows[r - 1]) : !bandsUsed.has(bandOf(row));
      if (!fits) continue;
      const text = reading.columns.map((column) => reading.names[grid[row * 9 + column]]);
      smallest.offer(text, { ...reading, rows: [...reading.rows, row] });
    }
  }
  return smallest.readings;
}
