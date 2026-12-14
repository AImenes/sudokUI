/**
 * "Hide marks" (the eye in the edit row, or E; src/state/settings.ts
 * hideMarks): every pencil mark and candidate on the board out of sight,
 * the player's corner and centre marks and the auto candidates, and
 * nothing erased; off again, they are back. Here: the board draws no mark
 * while it is on, and the same board as before when it goes off; a hint
 * still draws the digits it marks, and the picture a player shares follows
 * the board; writing marks (a corner or centre mark, a candidate struck,
 * Fill, auto candidates switched on, Swap, Gather) turns it off, and
 * nothing else does; hints and Check read the marks as ever; the status
 * line says the marks are hidden; and the setting is kept on the device,
 * off for settings stored before it.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PictureCell } from '../src/content/boardImage';
import type { Step } from '../src/engine/steps';
import type { Tech } from '../src/engine/ratings';
import { EXAMPLES } from '../src/content/examples';
import { frameMarks } from '../src/content/hintMarks';
import { candX, candY } from '../src/ui/boardLayout';
import { withoutTags } from './htmlText';

const storage = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k)
};
const { useGame, engineGrid } = await import('../src/state/gameStore');
const { useSettings } = await import('../src/state/settings');
/** the settings a new player starts with, before any test changes them */
const DEFAULTS = { ...useSettings.getState() };
const { Grid, describeSelection } = await import('../src/ui/Grid');
const { positionSvg, pictureOf } = await import('../src/content/boardImage');
const { BUTTONS } = await import('../src/ui/buttonHelp');

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const bitsOf = (ds: number[]) => ds.reduce((m, d) => m | (1 << (d - 1)), 0);
const digitsOf = (mask: number) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => mask & (1 << (d - 1)));
const EMPTY = [...EASY].flatMap((c, i) => (c === '.' ? [i] : []));
/** a board with a cell of every layout: corner marks alone, a centre line, a centre list, both layers, none */
const MARKED: PictureCell[] = [...EASY].map((c, i) => {
  const k = EMPTY.indexOf(i);
  const marks = [{ corner: bitsOf([2, 4, 5]), center: 0 }, { corner: 0, center: bitsOf([3, 8]) }, { corner: 0, center: bitsOf([1, 2, 3, 4, 5, 7]) }, { corner: bitsOf([2, 7]), center: bitsOf([7, 8]) }, { corner: 0, center: 0 }][k < 0 ? 4 : k % 5];
  return { given: c !== '.', value: c === '.' ? 0 : Number(c), excluded: 0, colors: [] as number[], ...(k < 0 ? { corner: 0, center: 0 } : marks) };
});
const given = (d: number) => [...EASY].indexOf(String(d));

/** the app's board as a server render draws it */
function markup(cells: PictureCell[], settings: Record<string, unknown>, game: Record<string, unknown> = {}): string {
  useSettings.setState({ ...DEFAULTS, ...settings });
  // a server render reads the stores' initial state: give it the one set here (as tests/gridDrawing.test.ts does)
  Object.assign(useSettings.getInitialState() as unknown as Record<string, unknown>, useSettings.getState());
  useGame.setState({ cells: cells.map((c) => ({ ...c, colors: [...c.colors] })), autoCandidates: false, hint: null, hintStage: 'hidden', walkIndex: 0, paused: false, won: false, chain: null, selection: [], armedDigit: null, ...game });
  Object.assign(useGame.getInitialState() as unknown as Record<string, unknown>, useGame.getState());
  // the centre line measures its glyphs in a layout effect, which a server render skips, and says so
  const error = console.error;
  console.error = (...args: unknown[]) => {
    if (!String(args[0]).includes('useLayoutEffect does nothing on the server')) error(...args);
  };
  try {
    return renderToStaticMarkup(React.createElement(Grid));
  } finally {
    console.error = error;
  }
}

/** the texts the board draws, each with its size, and of the small ones (marks and candidates) the cell and the place in it */
function texts(html: string) {
  return [...html.replace(/<mask [\s\S]*?<\/mask>/g, '').matchAll(/<text ([^>]*)>([\s\S]*?)<\/text>/g)].map((m) => {
    const attr = (name: string) => new RegExp(`(?:^| )${name}="([^"]*)"`).exec(m[1])?.[1];
    const [x, y] = [Number(attr('x')) - 4, Number(attr('y')) - 4];
    const cell = Math.floor(y / 100) * 9 + Math.floor(x / 100);
    return { cell, x: x - (cell % 9) * 100, y: y - Math.floor(cell / 9) * 100, size: Number(attr('font-size')), weight: Number(attr('font-weight') ?? 400), text: withoutTags(m[2]) };
  });
}
const small = (html: string) => texts(html).filter((t) => t.size < 50);
const big = (html: string) => texts(html).filter((t) => t.size >= 50);
const frames = (html: string) => html.match(/<rect [^>]*fill="none" stroke="var\(--accent\)"/g) ?? [];

describe('Hide marks on the board', () => {
  it('draws no pencil mark of any layout, no frame and no ring, and erases nothing: off again, the board is drawn as it was', () => {
    for (const more of [{}, { keepCorners: true }, { highlightBivalue: true }, { frameHighlights: false }])
      for (const select of [null, given(2), given(7)]) {
        const game = { selection: select === null ? [] : [select], markContract: 'exhaustive' };
        const shown = markup(MARKED, { ...more, hideMarks: false }, game);
        const cellsBefore = JSON.stringify(useGame.getState().cells);
        const hidden = markup(MARKED, { ...more, hideMarks: true }, game);
        // there were marks to hide, lit ones and their frames among them, and rings with the highlight on
        expect(small(shown).length).toBeGreaterThan(60);
        if (select !== null && !('frameHighlights' in more)) expect(frames(shown).length).toBeGreaterThan(0);
        if ('highlightBivalue' in more) expect(shown).toContain('class="bivalue"');
        // hidden: not one of them, and the digits just as they were
        expect(small(hidden)).toEqual([]);
        expect(frames(hidden)).toEqual([]);
        expect(hidden).not.toContain('class="bivalue"');
        expect(big(hidden)).toEqual(big(shown));
        expect(big(hidden)).toHaveLength(81 - EMPTY.length);
        // nothing was erased: the cells are the same, and with the eye off the board is the same, to the byte
        expect(JSON.stringify(useGame.getState().cells)).toBe(cellsBefore);
        expect(markup(MARKED, { ...more, hideMarks: false }, game)).toBe(shown);
      }
  });

  it('hides the auto candidates too', () => {
    const shown = markup(MARKED, { hideMarks: false }, { autoCandidates: true });
    const hidden = markup(MARKED, { hideMarks: true }, { autoCandidates: true });
    const cands = engineGrid(MARKED as never).cands;
    expect(small(shown)).toHaveLength(EMPTY.reduce((n, i) => n + digitsOf(cands[i]).length, 0));
    expect(small(hidden)).toEqual([]);
    expect(big(hidden)).toEqual(big(shown));
  });

  it('still draws the digits a hint marks, and those alone, at their places on the 3×3 grid; the picture a player shares follows', () => {
    let marked = 0;
    for (const tech of ['X_WING', 'XY_CHAIN', 'AIC', 'SIMPLE_COLORS', 'NAKED_SINGLE'] as Tech[]) {
      const ex = EXAMPLES[tech]!;
      const step: Step = ex.step;
      for (const autoCandidates of [false, true]) {
        // the example's candidates as the player's centre marks with corner notes beside them, or as the auto candidates
        const cells: PictureCell[] = [...ex.values].map((ch, i) => {
          const value = Number(ch);
          const open = !value && !autoCandidates;
          return { given: ex.puzzle[i] >= '1' && ex.puzzle[i] <= '9', value, corner: open ? ((i * 37) % 511) + 1 : 0, center: open ? ex.cands[i] : 0, excluded: value || !autoCandidates ? 0 : 0x1ff & ~ex.cands[i], colors: [] };
        });
        const game = { autoCandidates, hint: step, hintStage: 'full' };
        const shown = markup(cells, { hideMarks: false }, game);
        const hidden = markup(cells, { hideMarks: true }, game);
        const hint = frameMarks(step, null, (c) => cells[c].value > 0).cands;
        // every digit the hint marks, each alone at its place, bold, and nothing else
        const want = [...hint].flatMap(([cell, ds]) => [...ds.keys()].sort((a, b) => a - b).map((d) => `${cell} ${d} ${candX(d)} ${candY(d)}`)).sort();
        const drawn = small(hidden);
        expect(drawn.map((t) => `${t.cell} ${t.text} ${Math.round(t.x)} ${Math.round(t.y)}`).sort(), `${tech}, auto ${autoCandidates}`).toEqual(want);
        expect(drawn.every((t) => t.size === 23 && t.weight === 700)).toBe(true);
        expect(small(shown).length).toBeGreaterThan(drawn.length);
        marked += want.length;
        // the hint's own drawing stays: as many marks' shapes and arrows as with the marks shown
        const shapes = (html: string) => (html.match(/<(circle|polygon)\b/g) ?? []).length;
        expect(shapes(hidden), tech).toBe(shapes(shown));
        // the picture: what the board shows, which is the picture with its candidates off
        const picture = positionSvg({ cells, autoCandidates, step, hideMarks: true });
        expect(picture).toBe(positionSvg({ cells, autoCandidates, step, candidates: false }));
        expect(picture).not.toBe(positionSvg({ cells, autoCandidates, step }));
        // in its cells too, only the digits the hint marks
        expect(pictureOf({ cells, autoCandidates, step, hideMarks: true }).cands.map((mask, cell) => digitsOf(mask).map((d) => `${cell} ${d}`)).flat().sort()).toEqual(want.map((w) => w.split(' ').slice(0, 2).join(' ')).sort());
      }
    }
    expect(marked).toBeGreaterThan(40);
    // with no hint, the picture of a board whose marks are hidden draws none, whatever its tick says
    const bare = positionSvg({ cells: MARKED, autoCandidates: false, hideMarks: true, candidates: true });
    expect(bare).toBe(positionSvg({ cells: MARKED, autoCandidates: false, candidates: false }));
    expect(bare).not.toMatch(/class="(cc|ce|cl|ck|cd)"/);
    // and off, the picture is as it was before the setting came
    expect(positionSvg({ cells: MARKED, autoCandidates: false, hideMarks: false })).toBe(positionSvg({ cells: MARKED, autoCandidates: false }));
  });

  it('says so to a screen reader: a cell’s marks are not read out while they are hidden', () => {
    const cells = MARKED as never;
    const both = EMPTY[3];
    const none = EMPTY[4];
    expect(describeSelection(cells, [both], false)).toBe(`Row ${Math.floor(both / 9) + 1}, column ${(both % 9) + 1}: empty, corner marks 2 7, centre marks 7 8.`);
    expect(describeSelection(cells, [both], false, undefined, true)).toBe(`Row ${Math.floor(both / 9) + 1}, column ${(both % 9) + 1}: empty, marks hidden.`);
    expect(describeSelection(cells, [both], true, undefined, true)).toBe(`Row ${Math.floor(both / 9) + 1}, column ${(both % 9) + 1}: empty, marks hidden.`);
    // a cell with nothing to hide, and a digit, read as ever
    expect(describeSelection(cells, [none], false, undefined, true)).toBe(`Row ${Math.floor(none / 9) + 1}, column ${(none % 9) + 1}: empty.`);
    expect(describeSelection(cells, [given(3)], false, undefined, true)).toBe('Row 1, column 3: 3, given.');
  });
});

describe('Hide marks and the game', () => {
  const g = () => useGame.getState();
  const hidden = () => useSettings.getState().hideMarks;
  const hide = () => useSettings.getState().set({ hideMarks: true });
  // r1c1 of EASY: candidates 4 5 (solution 4); r1c2: 4 5 7 8 (8)
  const [R1C1, R1C2] = [0, 1];
  beforeEach(() => {
    useSettings.setState({ ...DEFAULTS, autoOffPromptDone: true, autoOffMaterialize: true, materializeLayer: 'center', confirmAssist: false });
    g().startGame(EASY, 196, 'Easy');
    useGame.setState({ notice: null });
  });
  const write = (cells: number[], digit: number, mode: 'digit' | 'corner' | 'center' | 'color') => {
    g().setMode(mode);
    g().select(cells, false);
    g().input(digit);
  };

  it('is shown again by writing marks: a corner mark, a centre mark, Fill, Auto switched on, Swap and its Gather', () => {
    const writes: [string, () => void][] = [
      ['a corner mark', () => write([R1C1], 4, 'corner')],
      ['a centre mark', () => write([R1C1], 5, 'center')],
      ['a corner mark taken out', () => (write([R1C1], 4, 'corner'), hide(), write([R1C1], 4, 'corner'))],
      ['a number key held for a corner mark', () => (g().setMode('digit'), g().select([R1C1], false), g().input(4, 'corner'))],
      ['Fill', () => g().fillCandidates()],
      ['Fill in the selected cells', () => (g().select([R1C1, R1C2], false), g().fillCandidates())],
      ['Auto switched on', () => g().toggleAutoCandidates()],
      ['Swap', () => (write([R1C1], 4, 'corner'), hide(), g().select([], false), g().convertMarks())],
      ['Gather', () => (write([R1C1], 4, 'corner'), hide(), g().select([], false), g().gatherMarks('center'))],
      ['a candidate struck with Auto on', () => (g().toggleAutoCandidates(), hide(), write([R1C1], 5, 'center'))],
      ['a struck candidate given back', () => (g().toggleAutoCandidates(), write([R1C1], 5, 'center'), hide(), write([R1C1], 5, 'center'))]
    ];
    for (const [what, act] of writes) {
      useSettings.setState({ hideMarks: false });
      g().startGame(EASY, 196, 'Easy');
      hide();
      expect(hidden()).toBe(true);
      act();
      expect(hidden(), what).toBe(false);
      // kept so on the device
      expect(JSON.parse(storage.get('sudokui-settings-v1')!).state.hideMarks, what).toBe(false);
    }
  });

  it('stays on through everything that writes no mark: a digit, a colour, Erase, Undo and Redo, a hint, Check, Auto switched off, and a press that changes nothing', () => {
    write([R1C1], 4, 'corner');
    write([R1C2], 7, 'center');
    const others: [string, () => void][] = [
      ['a digit', () => write([R1C1], 4, 'digit')],
      ['a colour', () => write([R1C2], 3, 'color')],
      ['Erase', () => (g().setMode('center'), g().select([R1C2], false), g().erase())],
      ['Undo', () => g().undo()],
      ['Redo', () => g().redo()],
      ['a selection', () => g().select([40], false)],
      ['a hint', () => (g().setMarkContract('open'), g().requestHint(), g().revealHint())],
      ['a hint applied', () => g().applyHint()],
      ['Check', () => g().check()],
      ['Swap with nothing to swap', () => (g().select([40], false), g().convertMarks())],
      ['Gather with nothing to gather', () => (g().select([40], false), g().gatherMarks('corner'))],
      ['a digit armed with nothing selected', () => (g().select([], false), g().setMode('corner'), g().input(6), g().input(6))],
      ['Auto switched on, then off again while hidden', () => (g().toggleAutoCandidates(), hide(), g().toggleAutoCandidates())],
      ['Fill with Auto on, which fills nothing', () => (g().toggleAutoCandidates(), hide(), g().fillCandidates())]
    ];
    hide();
    for (const [what, act] of others) {
      act();
      expect(hidden(), what).toBe(true);
    }
  });

  it('changes nothing of what hints and Check read: the same flags, the same hint, the same cells, hidden or shown', () => {
    const play = (hiddenNow: boolean) => {
      useSettings.setState({ hideMarks: false });
      g().startGame(EASY, 196, 'Easy');
      // marks of the player's own, one of them wrong (r1c1 is 4): a centre list without the true digit
      write([R1C1], 5, 'center');
      write([R1C2], 8, 'center');
      write([R1C2], 7, 'corner');
      g().setMarkContract('exhaustive');
      useSettings.setState({ hideMarks: hiddenNow });
      g().check();
      const errors = [...g().errors];
      // and a hint, from marks that are notes: found for the board as it is, marks and all
      g().setMarkContract('open');
      g().requestHint();
      const hint = JSON.stringify(g().hint);
      g().revealHint();
      g().applyHint();
      return { errors, hint, cells: JSON.stringify(g().cells), hidden: hidden() };
    };
    const [shown, hiddenRun] = [play(false), play(true)];
    expect(hiddenRun.hidden).toBe(true);
    expect(shown.errors).toEqual([R1C1]);
    expect(shown.hint).not.toBe('null');
    expect({ ...hiddenRun, hidden: false }).toEqual(shown);
  });
});

describe('the setting', () => {
  const KEY = 'sudokui-settings-v1';
  it('is off by default, and off for settings stored before it came, with no migration', async () => {
    expect(DEFAULTS.hideMarks).toBe(false);
    expect(useSettings.persist.getOptions().version).toBe(2);
    useSettings.setState(DEFAULTS);
    storage.set(KEY, JSON.stringify({ state: { theme: 'light', themePicked: true, keepCorners: true }, version: 2 }));
    await useSettings.persist.rehydrate();
    expect(useSettings.getState().hideMarks).toBe(false);
    expect(useSettings.getState().keepCorners).toBe(true);
    // and from the oldest stored settings, through every migration
    useSettings.setState(DEFAULTS);
    storage.set(KEY, JSON.stringify({ state: { showTimer: false }, version: 0 }));
    await useSettings.persist.rehydrate();
    expect(useSettings.getState().hideMarks).toBe(false);
  });

  it('is kept on the device with the other settings, so it holds across a reload', async () => {
    useSettings.setState(DEFAULTS);
    useSettings.getState().set({ hideMarks: true });
    expect(JSON.parse(storage.get(KEY)!).state.hideMarks).toBe(true);
    // a reload: the store as a new page makes it, read back from what was kept
    useSettings.setState({ hideMarks: false });
    storage.set(KEY, JSON.stringify({ state: { ...JSON.parse(storage.get(KEY)!).state, hideMarks: true }, version: 2 }));
    await useSettings.persist.rehydrate();
    expect(useSettings.getState().hideMarks).toBe(true);
    useSettings.getState().set({ hideMarks: false });
    expect(JSON.parse(storage.get(KEY)!).state.hideMarks).toBe(false);
  });
});

describe('the words', () => {
  it('list Hide marks among the buttons, after Swap, and its key with the others, in each language', async () => {
    const names = BUTTONS.map((b) => b.name);
    expect(names.slice(0, 6)).toEqual(['Number keys', 'Undo', 'Redo', 'Erase', 'Swap', 'Hide marks']);
    const entry = BUTTONS.find((b) => b.name === 'Hide marks')!;
    expect(entry.assist).toBeUndefined();
    expect(entry.text).toContain('erases nothing');
    const ui = { nb: (await import('../src/content/locales/ui.nb')).default, es: (await import('../src/content/locales/ui.es')).default } as Record<string, Record<string, string>>;
    const key = 'Hide every pencil mark and candidate, or show them again (nothing is erased)';
    for (const lang of ['nb', 'es']) {
      for (const k of ['Hide marks', 'Marks hidden', 'Hide||the button that hides the marks', entry.text, key, 'Row {row}, column {col}: empty, marks hidden.']) expect(ui[lang][k], `${lang}: ${k}`).toBeTruthy();
      // the button's word is one short word, and its name holds it (a label a voice user can say)
      const word = ui[lang]['Hide||the button that hides the marks'];
      expect(word).not.toContain(' ');
      expect(ui[lang]['Hide marks'].startsWith(word)).toBe(true);
    }
    // Swap's name says what it swaps
    expect(ui.nb['Swap corner and centre marks']).toBe('Bytt hjørnenotater og midtnotater');
    expect(ui.es['Swap corner and centre marks']).toBe('Intercambiar las notas de esquina y las centrales');
  });
});
