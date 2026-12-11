/**
 * One digit into several selected cells (the owner's choice of 11 December
 * 2026, option A): in Digit mode a press that would leave two selected
 * cells sharing a row, column or box both holding the digit can never be
 * right. It is most likely a hold for a corner mark let go a moment too
 * soon (src/ui/Controls.tsx: a number key held 450 ms in Digit mode enters
 * a corner mark), so it places nothing: no digit, no mistake, no move, no
 * Undo step, no mark touched. The notice says so, and how a corner mark is
 * made from where the press came: the key on screen held, or, from the
 * keyboard, whose held key makes none, Shift or Corner mode. With Auto
 * candidates on, the hold strikes the candidate out instead, and the
 * notice says so. The press is never turned into a corner mark itself, so
 * Digit mode never comes to feel like Corner mode. Taking the digit off cells that all hold it,
 * cells that share nothing (Multi), one cell, the givens in a selection
 * and the other modes are as before.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useGame } from '../src/state/gameStore';
import { useSettings } from '../src/state/settings';
import { useStats } from '../src/state/stats';
import { useLocales } from '../src/content/i18n';
import { TapGate } from '../src/ui/keyTap';
import { bit } from '../src/engine/board';
import nb from '../src/content/locales/app.nb';
import es from '../src/content/locales/app.es';

vi.hoisted(() => {
  const m = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k)
  };
});

useLocales.setState({ loaded: { nb, es } });

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const SOLUTION = '483921657967345821251876493548132976729564138136798245372689514814253769695417382';
const g = () => useGame.getState();

// empty cells of EASY, with the digit each takes
/** r1c1, 4 */
const R1C1 = 0;
/** r1c2, 8 */
const R1C2 = 1;
/** r4c5, 3 */
const R4C5 = 31;
/** r4c4, the given 1 */
const R4C4 = 30;
/** r5c2, 2 */
const R5C2 = 37;
/** r5c4, 5 */
const R5C4 = 39;
/** r5c5, 6 */
const R5C5 = 40;
/** r5c6, 4 */
const R5C6 = 41;
/** r5c7, 1 */
const R5C7 = 42;
/** r5c8, 3 */
const R5C8 = 43;
/** r9c8, 8 */
const R9C8 = 79;

const HOLD = "These cells share a row, column or box, so one digit can't go in all of them. Meant a corner mark? Press and hold the number.";
const KEYS = "These cells share a row, column or box, so one digit can't go in all of them. Meant a corner mark? Hold Shift as you press the number, or switch to Corner (X).";
const HOLD_AUTO = "These cells share a row, column or box, so one digit can't go in all of them. Meant to strike out the candidate? Press and hold the number.";
const KEYS_AUTO = "These cells share a row, column or box, so one digit can't go in all of them. Meant to strike out the candidate? Hold Shift as you press the number, or switch to Corner (X).";

/** the board and its history, the mistakes counted and the moves sent to be credited */
const state = () => ({
  cells: JSON.stringify(g().cells),
  history: g().history.length,
  future: g().future.length,
  errors: useStats.getState().game.errors,
  pending: useStats.getState().pending
});

/** one cell at a time, as a tap on it and a number key make it */
function place(cell: number, digit: number) {
  g().select([cell], false);
  g().numberKey(digit, 'screen');
}

beforeEach(() => {
  useSettings.getState().set({ confirmAssist: false, lang: 'en' });
  g().startGame(EASY, 196, 'Easy');
  useStats.getState().newGame();
  g().setMode('digit');
  g().select([], false);
  g().clearNotice();
});

describe('Digit mode: one digit into selected cells that share a row, column or box', () => {
  for (const [name, cells] of [
    ['a row', [R5C2, R5C8]],
    ['a column', [R1C2, R5C2]],
    ['a box', [R4C5, R5C4]],
    ['a row and a box: three cells of one box', [R5C4, R5C5, R5C6]],
    ['two of three scattered cells (a column)', [R1C1, R5C8, R9C8]]
  ] as [string, number[]][]) {
    it(`cells sharing ${name}: nothing goes in, no mistake, no move, no Undo step, and the notice says why`, () => {
      g().select(cells, false);
      const before = state();
      // each digit: the one right in the first cell, and one wrong everywhere
      for (const digit of [Number(SOLUTION[cells[0]]), 9]) {
        g().clearNotice();
        g().numberKey(digit, 'screen');
        expect(state()).toEqual(before);
        expect(g().notice).toBe(HOLD);
        expect(g().selection).toEqual(cells);
      }
    });
  }

  it('a cell that holds the digit already counts: a press that would add it to a cell beside it places nothing', () => {
    place(R5C4, 5);
    g().select([R5C4, R5C5], false);
    const before = state();
    g().numberKey(5, 'screen');
    expect(state()).toEqual(before);
    expect(g().cells[R5C4].value).toBe(5);
    expect(g().cells[R5C5].value).toBe(0);
    expect(g().notice).toBe(HOLD);
  });

  it('the marks stay: the cells’ own, and the digit in the marks of the cells they see', () => {
    g().setMode('corner');
    g().select([R5C4, R5C5, R5C7], false);
    g().input(5);
    g().input(6);
    g().setMode('center');
    g().select([R5C4], false);
    g().input(2);
    g().setMode('digit');
    g().select([R5C4, R5C5], false);
    const before = state();
    g().numberKey(5, 'screen');
    expect(state()).toEqual(before);
    expect(g().cells[R5C4].corner).toBe(bit(5) | bit(6));
    expect(g().cells[R5C4].center).toBe(bit(2));
    // r5c7 sees both: a 5 placed would have taken its corner 5
    expect(g().cells[R5C7].corner).toBe(bit(5) | bit(6));
  });

  it('a digit typed over others: the cells keep their own', () => {
    place(R5C4, 1);
    place(R5C5, 2);
    g().select([R5C4, R5C5, R5C6], false);
    const before = state();
    g().numberKey(3, 'screen');
    expect(state()).toEqual(before);
    expect([g().cells[R5C4].value, g().cells[R5C5].value, g().cells[R5C6].value]).toEqual([1, 2, 0]);
  });

  it('the notice: a key on screen says to hold the number, the keyboard says Shift or Corner (X); pressed again, said again', () => {
    g().select([R5C4, R5C5, R5C6], false);
    g().numberKey(5, 'screen');
    expect(g().notice).toBe(HOLD);
    const id = g().noticeId;
    g().numberKey(5, 'screen');
    expect(g().notice).toBe(HOLD);
    expect(g().noticeId).toBeGreaterThan(id);
    g().numberKey(5, 'keyboard');
    expect(g().notice).toBe(KEYS);
    // a press with no source given (the store's own callers) is the screen's
    g().input(5);
    expect(g().notice).toBe(HOLD);
    expect(g().cells[R5C4].value).toBe(0);
  });

  it('the notice in Norwegian and Spanish', () => {
    g().select([R5C4, R5C5, R5C6], false);
    useSettings.getState().set({ lang: 'nb' });
    g().numberKey(5, 'screen');
    expect(g().notice).toBe('Disse rutene deler rad, kolonne eller boks, så samme tall kan ikke stå i alle. Mente du et hjørnenotat? Hold inne tallet.');
    g().numberKey(5, 'keyboard');
    expect(g().notice).toBe(
      'Disse rutene deler rad, kolonne eller boks, så samme tall kan ikke stå i alle. Mente du et hjørnenotat? Hold inne Shift mens du trykker tallet, eller bytt til Hjørne (X).'
    );
    useSettings.getState().set({ lang: 'es' });
    g().numberKey(5, 'screen');
    expect(g().notice).toBe(
      'Estas casillas comparten fila, columna o caja, así que un mismo número no puede ir en todas. ¿Querías una nota de esquina? Mantén pulsado el número.'
    );
    g().numberKey(5, 'keyboard');
    expect(g().notice).toBe(
      'Estas casillas comparten fila, columna o caja, así que un mismo número no puede ir en todas. ¿Querías una nota de esquina? Mantén pulsado Shift al pulsar el número, o cambia al modo Esquina (X).'
    );
    useSettings.getState().set({ lang: 'en' });
    expect(g().cells[R5C4].value).toBe(0);
  });

  it('Auto candidates on: the notice says the hold strikes the candidate out, as it does, on screen and from the keyboard, in all three languages', () => {
    g().toggleAutoCandidates();
    expect(g().autoCandidates).toBe(true);
    g().select([R5C4, R5C5, R5C6], false);
    const before = state();
    g().numberKey(5, 'screen');
    expect(state()).toEqual(before);
    expect(g().notice).toBe(HOLD_AUTO);
    g().numberKey(5, 'keyboard');
    expect(g().notice).toBe(KEYS_AUTO);
    useSettings.getState().set({ lang: 'nb' });
    g().numberKey(5, 'screen');
    expect(g().notice).toBe('Disse rutene deler rad, kolonne eller boks, så samme tall kan ikke stå i alle. Ville du stryke over kandidaten? Hold inne tallet.');
    g().numberKey(5, 'keyboard');
    expect(g().notice).toBe(
      'Disse rutene deler rad, kolonne eller boks, så samme tall kan ikke stå i alle. Ville du stryke over kandidaten? Hold inne Shift mens du trykker tallet, eller bytt til Hjørne (X).'
    );
    useSettings.getState().set({ lang: 'es' });
    g().numberKey(5, 'screen');
    expect(g().notice).toBe(
      'Estas casillas comparten fila, columna o caja, así que un mismo número no puede ir en todas. ¿Querías tachar el candidato? Mantén pulsado el número.'
    );
    g().numberKey(5, 'keyboard');
    expect(g().notice).toBe(
      'Estas casillas comparten fila, columna o caja, así que un mismo número no puede ir en todas. ¿Querías tachar el candidato? Mantén pulsado Shift al pulsar el número, o cambia al modo Esquina (X).'
    );
    useSettings.getState().set({ lang: 'en' });
    expect(state()).toEqual(before);
    // what the notice says, the hold does (Controls.tsx): 5 struck out of
    // the cells whose candidate it is, and no corner mark. It is r5c4's
    // answer, so striking it there is a mistake, as ever
    g().input(5, 'corner');
    expect([R5C4, R5C5, R5C6].map((i) => g().cells[i].corner)).toEqual([0, 0, 0]);
    expect([R5C4, R5C5, R5C6].map((i) => !!(g().cells[i].excluded & bit(5)))).toEqual([true, true, false]);
    // and with Auto off again, the corner-mark notice
    g().toggleAutoCandidates();
    expect(g().autoCandidates).toBe(false);
    g().numberKey(6, 'screen');
    expect(g().notice).toBe(HOLD);
  });

  it('Shift held (Corner mode while held) and the 450 ms hold still put corner marks into such a selection', () => {
    g().select([R5C4, R5C5, R5C6], false);
    g().numberKey(5, 'keyboard');
    expect(g().cells[R5C4].corner).toBe(0);
    // the hold (Controls.tsx) enters a corner mark whatever the mode
    g().input(5, 'corner');
    // Shift held: the temporary mode (App.tsx)
    g().setTempMode('corner');
    g().numberKey(7, 'keyboard');
    g().setTempMode(null);
    for (const cell of [R5C4, R5C5, R5C6]) {
      expect(g().cells[cell].corner).toBe(bit(5) | bit(7));
      expect(g().cells[cell].value).toBe(0);
    }
    expect(useStats.getState().game.errors).toBe(0);
  });
});

describe('Digit mode: what stays as it was', () => {
  it('scattered cells, sharing nothing (Multi): the digit goes into all of them, each judged; one cell more that shares a box, and nothing goes in', () => {
    g().setMultiSelect(true);
    for (const cell of [R1C1, R5C4, R9C8]) g().select([cell], true);
    expect(g().selection).toEqual([R1C1, R5C4, R9C8]);
    const before = state();
    g().numberKey(4, 'screen');
    expect([g().cells[R1C1].value, g().cells[R5C4].value, g().cells[R9C8].value]).toEqual([4, 4, 4]);
    // right in r1c1, wrong in r5c4 and r9c8
    expect(useStats.getState().game.errors).toBe(2);
    expect(g().history.length).toBe(before.history + 1);
    expect(useStats.getState().pending).toBe(before.pending + 1);
    expect(g().notice).not.toBe(HOLD);
    // r5c5 shares row 5 and box 5 with r5c4
    g().select([R5C5], true);
    const now = state();
    g().numberKey(6, 'screen');
    expect(state()).toEqual(now);
    expect(g().notice).toBe(HOLD);
  });

  it('cells that all hold the digit lose it, whatever they share; with an empty cell beside them, nothing goes in', () => {
    place(R5C4, 6);
    place(R5C5, 6);
    g().select([R5C4, R5C5, R5C6], false);
    const blocked = state();
    g().numberKey(6, 'screen');
    expect(state()).toEqual(blocked);
    expect(g().notice).toBe(HOLD);
    g().clearNotice();
    g().select([R5C4, R5C5], false);
    const before = state();
    g().numberKey(6, 'screen');
    expect(g().cells[R5C4].value).toBe(0);
    expect(g().cells[R5C5].value).toBe(0);
    expect(g().history.length).toBe(before.history + 1);
    expect(useStats.getState().game.errors).toBe(before.errors);
    expect(g().notice).toBe(null);
    // and from the keyboard too
    place(R5C4, 6);
    place(R5C5, 6);
    g().select([R5C4, R5C5], false);
    g().numberKey(6, 'keyboard');
    expect(g().cells[R5C4].value).toBe(0);
    expect(g().cells[R5C5].value).toBe(0);
  });

  it('one cell: a wrong digit goes in and counts, as ever; with a second cell of its row, nothing goes in', () => {
    g().select([R5C4], false);
    g().numberKey(6, 'keyboard');
    expect(g().cells[R5C4].value).toBe(6);
    expect(useStats.getState().game.errors).toBe(1);
    expect(g().notice).toBe(null);
    g().select([R5C4, R5C8], false);
    const before = state();
    g().numberKey(3, 'keyboard');
    expect(state()).toEqual(before);
    expect(g().notice).toBe(KEYS);
  });

  it('the givens in a selection are left out: a given beside one cell is one cell selected; beside two, nothing goes in', () => {
    // r4c4 holds the given 1, in box 5 with r5c4
    g().select([R4C4, R5C4], false);
    g().numberKey(5, 'screen');
    expect(g().cells[R5C4].value).toBe(5);
    expect(g().cells[R4C4].value).toBe(1);
    expect(g().notice).toBe(null);
    g().select([R4C4, R5C5, R5C6], false);
    const before = state();
    g().numberKey(6, 'screen');
    expect(state()).toEqual(before);
    expect(g().notice).toBe(HOLD);
  });

  for (const mode of ['corner', 'center', 'color'] as const) {
    it(`${mode} mode: the press goes into every selected cell, whatever they share, while Digit mode places nothing there`, () => {
      g().select([R5C4, R5C5, R5C6], false);
      g().numberKey(5, 'screen');
      expect(g().notice).toBe(HOLD);
      g().clearNotice();
      g().setMode(mode);
      g().numberKey(5, 'screen');
      for (const cell of [R5C4, R5C5, R5C6]) {
        const c = g().cells[cell];
        if (mode === 'color') expect(c.colors).toEqual([4]);
        else expect(c[mode]).toBe(bit(5));
        expect(c.value).toBe(0);
      }
      expect(g().notice).toBe(null);
    });
  }
});

describe('where a press on a key on screen came from (keyTap.ts)', () => {
  it('a pointer’s press, under way or just ended, is the pointer’s; Enter or Space on the key is the keyboard’s; a click with neither comes alone', () => {
    const gate = new TapGate<number>();
    // a screen reader's click: no press, no key
    expect(gate.source(5, 100)).toBe('alone');
    expect(gate.click(5, 100)).toBe(true);
    // Enter on the focused key: it clicks as it goes down
    gate.keyed(5, 150);
    expect(gate.source(5, 150)).toBe('keys');
    expect(gate.source(4, 150)).toBe('alone');
    expect(gate.click(5, 150)).toBe(true);
    // the click it brought has come: one after it is alone again
    expect(gate.source(5, 160)).toBe('alone');
    // a press under way, its click before the lift
    gate.down(5);
    expect(gate.source(5, 200)).toBe('pointer');
    expect(gate.source(4, 200)).toBe('alone');
    gate.up(5, false, 210);
    // its click after a pointerleave that came first: still the pointer's
    expect(gate.source(5, 400)).toBe('pointer');
    expect(gate.click(5, 400)).toBe(true);
    // long after, a click alone again
    expect(gate.source(5, 3000)).toBe('alone');
  });
});
