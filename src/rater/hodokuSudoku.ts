// HoDoKu's grid state as its solver keeps it, for the HoDoKu-compatible
// rater (docs/hodoku-rater.md). Ported from HoDoKu 2.2's Sudoku2 and
// SudokuSinglesQueue (GPLv3, as sudokUI). Frozen with the rater: it is
// meant to behave exactly as HoDoKu does, not to be improved.
//
// HoDoKu does not scan the grid for singles. It counts, for every house and
// digit, the cells that still hold the digit ("free"), and keeps two
// queues, filled in the order singles appear as cells are set and
// candidates removed. Its solver takes a Full House from the Naked Single
// queue first, then the oldest Naked Single, then the oldest Hidden Single
// (SimpleSolver.findFullHouse, findNakedSingle, findHiddenSingle). A Hidden
// Single costs 14 and a Naked Single 4, so this order decides the score.
//
// The candidates are kept in a sudokUI Grid (`grid`), the same arrays, so
// sudokUI's finders can read the state; they must not write to it.
import { CELL_UNITS, PEERS, UNITS, bit, popcount, type Grid } from '../engine/board';

/** HoDoKu's SudokuSinglesQueue: a queue of (cell, digit) with a read pointer */
export class SinglesQueue {
  private cells = new Int16Array(81 * 3);
  private digits = new Int8Array(81 * 3);
  private put = 0;
  private get = 0;
  private iter = 0;

  clone(): SinglesQueue {
    const q = new SinglesQueue();
    q.cells.set(this.cells);
    q.digits.set(this.digits);
    q.put = this.put;
    q.get = this.get;
    q.iter = this.iter;
    return q;
  }
  add(cell: number, digit: number): void {
    this.cells[this.put] = cell;
    this.digits[this.put++] = digit;
  }
  /** the oldest entry's position, which leaves the queue; -1 when empty */
  take(): number {
    if (this.get >= this.put) return -1;
    const k = this.get++;
    if (this.get >= this.put) this.get = this.put = 0;
    return k;
  }
  cellAt(k: number): number {
    return this.cells[k];
  }
  digitAt(k: number): number {
    return this.digits[k];
  }
  /** iterate without taking: first(), then next() until -1 */
  first(): number {
    this.iter = this.get;
    return this.next();
  }
  next(): number {
    return this.iter >= this.put ? -1 : this.iter++;
  }
  private removeAt(i: number): void {
    for (let j = i + 1; j < this.put; j++) {
      this.cells[j - 1] = this.cells[j];
      this.digits[j - 1] = this.digits[j];
    }
    this.put--;
  }
  /** drop the entry for this cell, if any (deleteNakedSingle) */
  dropCell(cell: number): void {
    for (let i = this.get; i < this.put; i++)
      if (this.cells[i] === cell) {
        this.removeAt(i);
        return;
      }
  }
  /** drop the first entry for this digit in a cell of this house (deleteHiddenSingle) */
  dropHouse(house: number, digit: number): void {
    for (let i = this.get; i < this.put; i++) {
      const units = CELL_UNITS[this.cells[i]];
      if (this.digits[i] === digit && (units[0] === house || units[1] === house || units[2] === house)) {
        this.removeAt(i);
        return;
      }
    }
  }
  clear(): void {
    this.get = this.put = 0;
  }
}

const ALL = 0x1ff;
const digitOf = (mask: number) => 31 - Math.clz32(mask) + 1;

export type SingleType = 'FULL_HOUSE' | 'NAKED_SINGLE' | 'HIDDEN_SINGLE';
export interface Single {
  tech: SingleType;
  cell: number;
  digit: number;
}

export class HodokuSudoku {
  readonly values = new Uint8Array(81);
  /** candidates, bit d-1 for digit d; 0 for a set cell */
  readonly cells = new Uint16Array(81);
  readonly given = new Uint8Array(81);
  /** free[house * 10 + digit]: the cells of the house that still hold the digit */
  readonly free = new Uint8Array(27 * 10);
  ns = new SinglesQueue();
  hs = new SinglesQueue();
  /** changes with every candidate removed or cell set, so a search can cache what it found at a position */
  version = 0;
  /** the same arrays, for sudokUI's finders (read only) */
  readonly grid: Grid = {
    values: this.values,
    cands: this.cells,
    given: this.given
  };

  /** an empty grid: every candidate everywhere (Sudoku2.clearSudoku) */
  constructor() {
    this.cells.fill(ALL);
    for (let h = 0; h < 27; h++) for (let d = 1; d <= 9; d++) this.free[h * 10 + d] = 9;
  }

  /** a puzzle as HoDoKu's batch solver loads it: givens set one by one in cell order (Sudoku2.setSudoku) */
  static fromString(puzzle: string): HodokuSudoku {
    const s = new HodokuSudoku();
    const chars = puzzle.replace(/[^0-9.]/g, '');
    for (let i = 0; i < 81; i++) {
      const d = chars[i] === '.' ? 0 : Number(chars[i]);
      if (d > 0) {
        s.setCell(i, d);
        s.given[i] = 1;
      }
    }
    return s;
  }

  clone(): HodokuSudoku {
    const s = new HodokuSudoku();
    s.values.set(this.values);
    s.cells.set(this.cells);
    s.given.set(this.given);
    s.free.set(this.free);
    s.ns = this.ns.clone();
    s.hs = this.hs.clone();
    return s;
  }

  isSolved(): boolean {
    for (let i = 0; i < 81; i++) if (this.values[i] === 0) return false;
    return true;
  }

  private addHiddenSingle(house: number, digit: number): boolean {
    for (const cell of UNITS[house])
      if (this.cells[cell] & bit(digit)) {
        this.hs.add(cell, digit);
        return true;
      }
    return false;
  }

  /** Sudoku2.setCandidate(index, value, false): false when the cell is left with no candidate */
  delCandidate(cell: number, digit: number): boolean {
    const b = bit(digit);
    if (!(this.cells[cell] & b)) return true;
    this.version++;
    this.cells[cell] &= ~b;
    if (this.cells[cell] === 0) return false;
    if (popcount(this.cells[cell]) === 1) this.ns.add(cell, digitOf(this.cells[cell]));
    for (const house of CELL_UNITS[cell]) {
      const left = --this.free[house * 10 + digit];
      if (left === 1) this.addHiddenSingle(house, digit);
      else if (left === 0) this.hs.dropHouse(house, digit);
    }
    return true;
  }

  /** Sudoku2.setCell(index, value) for a value: false when the grid breaks */
  setCell(cell: number, digit: number): boolean {
    if (this.values[cell] === digit) return true;
    this.version++;
    let valid = true;
    this.values[cell] = digit;
    const had = this.cells[cell];
    this.cells[cell] = 0;
    for (const peer of PEERS[cell]) if (!this.delCandidate(peer, digit)) valid = false;
    for (let d = 1; d <= 9; d++) {
      if (!(had & bit(d))) continue;
      for (const house of CELL_UNITS[cell]) {
        const left = --this.free[house * 10 + d];
        if (left === 1 && d !== digit) this.addHiddenSingle(house, d);
        else if (left === 0 && d !== digit) valid = false;
      }
    }
    return valid;
  }

  /** SimpleSolver.findFullHouse(false): the queue is read, not taken from */
  findFullHouse(): Single | null {
    for (let k = this.ns.first(); k !== -1; k = this.ns.next()) {
      const cell = this.ns.cellAt(k);
      const digit = this.ns.digitAt(k);
      if (this.values[cell] !== 0) continue;
      for (const house of CELL_UNITS[cell]) {
        let only = true;
        for (let d = 1; d <= 9; d++)
          if (d !== digit && this.free[house * 10 + d] !== 0) {
            only = false;
            break;
          }
        if (only) return { tech: 'FULL_HOUSE', cell, digit };
      }
    }
    return null;
  }

  /** SimpleSolver.findNakedSingle: entries for set cells are dropped on the way */
  findNakedSingle(): Single | null {
    for (let k = this.ns.take(); k !== -1; k = this.ns.take()) {
      const cell = this.ns.cellAt(k);
      if (this.values[cell] === 0) return { tech: 'NAKED_SINGLE', cell, digit: this.ns.digitAt(k) };
    }
    return null;
  }

  /**
   * SimpleSolver.findHiddenSingle: the first entry for an empty cell decides;
   * if it is no longer a hidden single, none is found this time
   */
  findHiddenSingle(): Single | null {
    for (let k = this.hs.take(); k !== -1; k = this.hs.take()) {
      const cell = this.hs.cellAt(k);
      const digit = this.hs.digitAt(k);
      if (this.values[cell] !== 0) continue;
      for (const house of CELL_UNITS[cell])
        if (this.free[house * 10 + digit] === 1) return { tech: 'HIDDEN_SINGLE', cell, digit };
      return null;
    }
    return null;
  }
}
