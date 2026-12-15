/**
 * Multi is a switch, not a fifth mode (src/ui/Controls.tsx): on or off
 * beside whichever mode is in use. Here, in the markup the controls give:
 * it is pressed or not (aria-pressed) and never wears the look of the mode
 * in use; it carries a track with a knob; on with cells selected it says
 * how many, with a button that clears them, named for what it does in each
 * language; and with Multi off, or nothing selected, there is no count.
 * The browser's side (the look, the taps, nothing moving) is
 * tests/e2e/deselect.spec.ts.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const storage = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k)
};
const { useGame } = await import('../src/state/gameStore');
const { useSettings } = await import('../src/state/settings');
const { loadLocale, useLocales } = await import('../src/content/i18n');
const { Controls } = await import('../src/ui/Controls');
const DEFAULTS = { ...useSettings.getState() };

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';

/** the mode row as the controls draw it */
function modeRow(): string {
  // a server render reads the stores' initial state: give it the one set here (as tests/hideMarks.test.ts does)
  for (const store of [useSettings, useGame, useLocales]) Object.assign(store.getInitialState() as unknown as Record<string, unknown>, store.getState());
  // the edit row measures its words in a layout effect, which a server render skips, and says so
  const error = console.error;
  console.error = (...args: unknown[]) => {
    if (!String(args[0]).includes('useLayoutEffect does nothing on the server')) error(...args);
  };
  let html: string;
  try {
    html = renderToStaticMarkup(React.createElement(Controls, {}));
  } finally {
    console.error = error;
  }
  const from = html.indexOf('<div class="mode-row">');
  const to = html.indexOf('<div class="numpad">');
  expect(from).toBeGreaterThanOrEqual(0);
  expect(to).toBeGreaterThan(from);
  return html.slice(from, to);
}
/** the switch's own place in the row: everything from its wrapper on */
const switchOf = (row: string) => row.slice(row.indexOf('<div class="multi-switch'));

beforeEach(() => {
  useSettings.setState({ ...DEFAULTS, lang: 'en' });
  useGame.getState().startGame(EASY, 196, 'Easy');
  useGame.setState({ multiSelect: false, selection: [], notice: null });
});

describe('the Multi switch', () => {
  it('is off, with its word, a track and a knob, and no count', () => {
    const row = modeRow();
    const multi = switchOf(row);
    expect(multi).toMatch(/^<div class="multi-switch" data-word="Multi">/);
    expect(multi).toContain('<button class="mode-btn multi" aria-pressed="false"');
    expect(multi).toContain('<span class="multi-word">Multi</span>');
    expect(multi).toContain('<span class="multi-track" aria-hidden="true"><span class="multi-knob"></span></span>');
    expect(multi).not.toContain('multi-clear');
    // the four modes come before it, one of them in use
    expect(row.slice(0, row.indexOf('<div class="multi-switch')).match(/<button class="mode-btn /g)).toHaveLength(4);
    expect(row.match(/class="mode-btn active"/g)).toHaveLength(1);
  });

  it('on, is pressed, and never wears the look of the mode in use', () => {
    useGame.setState({ multiSelect: true });
    const multi = switchOf(modeRow());
    expect(multi).toMatch(/^<div class="multi-switch on" data-word="Multi">/);
    expect(multi).toContain('<button class="mode-btn multi" aria-pressed="true"');
    expect(multi).not.toContain('active');
    // on with nothing selected: nothing to count
    expect(multi).not.toContain('multi-clear');
  });

  it('on with cells selected, says how many, with a button that clears them', () => {
    useGame.setState({ multiSelect: true, selection: [0, 10, 20] });
    let multi = switchOf(modeRow());
    expect(multi).toMatch(/^<div class="multi-switch on counting" data-word="Multi">/);
    // the switch is still there, pressed, named by its word
    expect(multi).toContain('<button class="mode-btn multi" aria-pressed="true"');
    expect(multi).toContain('<span class="multi-word">Multi</span>');
    expect(multi).toContain(
      '<button class="multi-clear" aria-label="Clear the selection: 3 cells" title="Clear the selection: 3 cells"><span class="multi-count">3</span><span class="multi-x" aria-hidden="true">✕</span></button>'
    );
    // one cell is one cell
    useGame.setState({ selection: [40] });
    multi = switchOf(modeRow());
    expect(multi).toContain('aria-label="Clear the selection: 1 cell"');
    expect(multi).toContain('<span class="multi-count">1</span>');
    // every cell of the board
    useGame.setState({ selection: Array.from({ length: 81 }, (_, i) => i) });
    expect(switchOf(modeRow())).toContain('<span class="multi-count">81</span>');
  });

  it('off, counts nothing, whatever is selected', () => {
    useGame.setState({ multiSelect: false, selection: [0, 10, 20] });
    const multi = switchOf(modeRow());
    expect(multi).toMatch(/^<div class="multi-switch" data-word="Multi">/);
    expect(multi).not.toContain('multi-clear');
  });

  it('names the switch and the count in Norwegian and Spanish', async () => {
    await loadLocale('nb');
    await loadLocale('es');
    for (const [lang, word, one, many] of [
      ['nb', 'Flervalg', 'Fjern utvalget: 1 rute', 'Fjern utvalget: 12 ruter'],
      ['es', 'Multi', 'Quita la selección: 1 casilla', 'Quita la selección: 12 casillas']
    ] as const) {
      useSettings.getState().set({ lang });
      useGame.setState({ multiSelect: true, selection: [40] });
      let multi = switchOf(modeRow());
      expect(multi, lang).toContain(`data-word="${word}"`);
      expect(multi, lang).toContain(`<span class="multi-word">${word}</span>`);
      expect(multi, lang).toContain(`aria-label="${one}" title="${one}"`);
      useGame.setState({ selection: Array.from({ length: 12 }, (_, i) => i) });
      multi = switchOf(modeRow());
      expect(multi, lang).toContain(`aria-label="${many}" title="${many}"`);
    }
  });

  it('says what it does as it goes on, and that notice goes at the first cell selected, so it never stands over the count the cell brings', async () => {
    const g = () => useGame.getState();
    const ON = 'Multi-select on: tap cells to add or remove them, drag to paint. The same again, or Escape, turns it off';
    g().setMultiSelect(true);
    expect(g().notice).toBe(ON);
    // nothing selected (the ✕, Escape): it stays
    g().select([], false);
    expect(g().notice).toBe(ON);
    // a cell selected: it has been read, and goes
    g().select([40], true);
    expect(g().notice).toBeNull();
    expect(g().selection).toEqual([40]);
    // any other notice stays through a selection, with Multi on
    useGame.setState({ notice: 'Filled centre marks' });
    g().select([41], true);
    expect(g().notice).toBe('Filled centre marks');
    expect(g().selection).toEqual([40, 41]);
    // Multi off says so, and a selection leaves that alone; so it does Multi's own words when Multi is off
    g().setMultiSelect(false);
    expect(g().notice).toBe('Multi-select off');
    g().select([42], false);
    expect(g().notice).toBe('Multi-select off');
    useGame.setState({ notice: ON });
    g().select([43], false);
    expect(g().notice).toBe(ON);
    // and in another language the same
    await loadLocale('nb');
    useSettings.getState().set({ lang: 'nb' });
    g().setMultiSelect(true);
    expect(g().notice).toMatch(/^Flervalg på: /);
    g().select([40], true);
    expect(g().notice).toBeNull();
  });
});
