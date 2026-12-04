/**
 * A number key says when all nine of its digit are on the board (a
 * player's suggestion of 4 December 2026): the count is of the board's
 * digits, givens and the player's own alike, exactly nine, never of a
 * pencil mark and never checked against the solution
 * (src/state/gameStore.ts, digitsDone; the key in src/ui/Controls.tsx).
 * Whatever takes a copy off the board takes the key's mark with it: Erase,
 * Undo, Restart, a new game.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useGame, digitsDone, CellState } from '../src/state/gameStore';
import { useSettings } from '../src/state/settings';
import { bit } from '../src/engine/board';

vi.hoisted(() => {
  const m = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k)
  };
});

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const SOLUTION = '483921657967345821251876493548132976729564138136798245372689514814253769695417382';
/** EASY's open cells whose solution is a 2: four of them, beside its five given 2s */
const TWOS = [...SOLUTION].flatMap((d, i) => (d === '2' && EASY[i] === '.' ? [i] : []));

/** a board from a string: digits given, dots empty */
const cellsOf = (s: string): CellState[] =>
  [...s].map((ch) => ({ given: ch !== '.', value: ch === '.' ? 0 : Number(ch), corner: 0, center: 0, excluded: 0, colors: [] }));

/** the player's digit d in cell i */
function place(cells: CellState[], i: number, d: number) {
  cells[i] = { ...cells[i], given: false, value: d };
}

describe('digitsDone: the digits on the board exactly nine times', () => {
  it('a bare puzzle has none, a solved board all nine', () => {
    expect(digitsDone(cellsOf(EASY))).toBe(0);
    expect(digitsDone(cellsOf('.'.repeat(81)))).toBe(0);
    expect(digitsDone(cellsOf(SOLUTION))).toBe(0x1ff);
  });

  it('counts the givens and the player’s digits together, at nine and not before', () => {
    expect(TWOS).toHaveLength(4);
    const cells = cellsOf(EASY);
    for (const i of TWOS.slice(0, 3)) place(cells, i, 2);
    expect(digitsDone(cells)).toBe(0);
    place(cells, TWOS[3], 2);
    expect(digitsDone(cells)).toBe(bit(2));
  });

  it('a board of the player’s own digits alone counts as well', () => {
    const cells = cellsOf('.'.repeat(81));
    [...SOLUTION].forEach((d, i) => d === '7' && place(cells, i, 7));
    expect(digitsDone(cells)).toBe(bit(7));
  });

  it('ten is a repeat, not done; nine with a repeat among them still counts nine', () => {
    const cells = cellsOf(EASY);
    for (const i of TWOS) place(cells, i, 2);
    // a tenth 2 in an empty cell that is no 2 of the solution
    const other = [...EASY].findIndex((ch, i) => ch === '.' && !TWOS.includes(i));
    place(cells, other, 2);
    expect(digitsDone(cells) & bit(2)).toBe(0);
    // one of the four taken off again: nine 2s, one of them in the wrong
    // cell and a 2 missing elsewhere. The board's own red says so; the
    // count is the board's, as asked, and never the solution's
    cells[TWOS[0]] = { ...cells[TWOS[0]], value: 0 };
    expect(digitsDone(cells)).toBe(bit(2));
  });

  it('pencil marks never count, in either layer, nor colours or struck candidates', () => {
    const cells = cellsOf(EASY);
    for (const i of TWOS.slice(0, 3)) place(cells, i, 2);
    const last = TWOS[3];
    cells[last] = { ...cells[last], corner: bit(2), center: bit(2) | bit(5), excluded: bit(2), colors: [1] };
    expect(digitsDone(cells)).toBe(0);
  });
});

describe('the mark follows the board as it changes', () => {
  const g = () => useGame.getState();
  const done2 = () => (digitsDone(g().cells) & bit(2)) !== 0;
  /** the four open 2s entered, one cell at a time, as a player does */
  function enterTwos() {
    for (const i of TWOS) {
      g().select([i], false);
      g().input(2);
    }
  }

  beforeEach(() => {
    useSettings.getState().set({ confirmAssist: false });
    g().startGame(EASY, 196, 'Easy');
    g().setMode('digit');
    g().select([], false);
  });

  it('the ninth copy marks it; Undo takes it away and Redo brings it back', () => {
    enterTwos();
    expect(done2()).toBe(true);
    g().undo();
    expect(done2()).toBe(false);
    g().redo();
    expect(done2()).toBe(true);
  });

  it('Erase on a copy, Restart and a new game take it away', () => {
    enterTwos();
    g().select([TWOS[2]], false);
    g().erase();
    expect(done2()).toBe(false);
    g().input(2);
    expect(done2()).toBe(true);
    g().restart();
    expect(done2()).toBe(false);
    enterTwos();
    expect(done2()).toBe(true);
    g().startGame(EASY, 196, 'Easy');
    expect(done2()).toBe(false);
  });

  it('pencil marks of the last 2 in Corner and Centre mode leave it unmarked', () => {
    for (const i of TWOS.slice(0, 3)) {
      g().select([i], false);
      g().input(2);
    }
    g().select([TWOS[3]], false);
    g().input(2, 'corner');
    g().input(2, 'center');
    expect(g().cells[TWOS[3]].value).toBe(0);
    expect(done2()).toBe(false);
  });
});
