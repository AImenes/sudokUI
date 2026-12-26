// The board the rating works on. Cells are 0 to 80 in reading order, digits
// 0 to 8 (standing for 1 to 9), and a pencil mark is one number: cell × 9 +
// digit. The 27 houses are rows 0 to 8, columns 9 to 17 and boxes 18 to 26.

export interface Board {
  /** the digit in each cell as written, 1 to 9, or 0 while it is open */
  digit: Uint8Array;
  /** the pencil marks of each open cell: bit d is set while digit d is possible */
  marks: Uint16Array;
}

const ALL = 0b111_111_111;
const NINE = [0, 1, 2, 3, 4, 5, 6, 7, 8];

export const rowOf = (cell: number) => Math.floor(cell / 9);
export const columnOf = (cell: number) => cell % 9;
export const boxOf = (cell: number) => 3 * Math.floor(cell / 27) + Math.floor((cell % 9) / 3);

/** the nine cells of each house */
export const HOUSES: number[][] = [
  ...NINE.map((r) => NINE.map((i) => r * 9 + i)),
  ...NINE.map((c) => NINE.map((i) => i * 9 + c)),
  ...NINE.map((b) => NINE.map((i) => (3 * Math.floor(b / 3) + Math.floor(i / 3)) * 9 + 3 * (b % 3) + (i % 3)))
];

const CELLS = Array.from({ length: 81 }, (_, cell) => cell);

/** the row, column and box each cell lies in, in that order */
export const HOUSES_OF: [number, number, number][] = CELLS.map((x) => [rowOf(x), 9 + columnOf(x), 18 + boxOf(x)]);

/** the 20 cells that share a house with each cell */
export const PEERS: number[][] = CELLS.map((x) =>
  CELLS.filter((y) => y !== x && HOUSES_OF[x].some((house) => HOUSES_OF[y].includes(house)))
);

/** the positions of the bits set in a 9-bit number, lowest first */
export const BITS: number[][] = Array.from({ length: 512 }, (_, set) => NINE.filter((i) => (set >> i) & 1));

/** how many bits are set in a 9-bit number */
export const COUNT = Uint8Array.from(BITS, (bits) => bits.length);

export const cellOfMark = (mark: number) => (mark / 9) | 0;
export const digitOfMark = (mark: number) => mark % 9;

/** a board from 81 characters: 1 to 9 for a given, anything else for an open cell */
export function readBoard(grid: string): Board {
  const board: Board = { digit: new Uint8Array(81), marks: new Uint16Array(81).fill(ALL) };
  for (let cell = 0; cell < 81; cell++) {
    const digit = grid.charCodeAt(cell) - 49;
    if (digit >= 0 && digit < 9) place(board, cell, digit);
  }
  return board;
}

export const copyBoard = (board: Board): Board => ({ digit: board.digit.slice(), marks: board.marks.slice() });

/** writes a digit and takes its pencil marks away from the 20 peers */
export function place(board: Board, cell: number, digit: number): void {
  board.digit[cell] = digit + 1;
  board.marks[cell] = 0;
  for (const peer of PEERS[cell]) board.marks[peer] &= ~(1 << digit);
}

/** takes one pencil mark away */
export function strike(board: Board, mark: number): void {
  board.marks[cellOfMark(mark)] &= ~(1 << digitOfMark(mark));
}

export function openCells(board: Board): number {
  let open = 0;
  for (let cell = 0; cell < 81; cell++) if (!board.digit[cell]) open++;
  return open;
}

export function pencilMarks(board: Board): number {
  let marks = 0;
  for (let cell = 0; cell < 81; cell++) marks += COUNT[board.marks[cell]];
  return marks;
}

/** true when some digit stands twice in a house */
export function clashes(grid: string): boolean {
  return HOUSES.some((house) => {
    const digits = house.map((cell) => grid[cell]).filter((sign) => sign >= '1' && sign <= '9');
    return new Set(digits).size !== digits.length;
  });
}

/** every digit's places in every house: places[house × 9 + digit] has bit i
 *  set while the digit is possible in the house's cell number i */
export function placesOf(board: Board): Uint16Array {
  const places = new Uint16Array(243);
  for (let house = 0; house < 27; house++) {
    for (let i = 0; i < 9; i++) {
      for (const digit of BITS[board.marks[HOUSES[house][i]]]) places[house * 9 + digit] |= 1 << i;
    }
  }
  return places;
}
