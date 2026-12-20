/**
 * "Corner marks" (Settings; src/state/settings.ts cornerStyle;
 * src/content/pencilLayout.ts CornerStyle, docs/pencil-marks.md): where a
 * player's corner marks stand, one choice of three for every cell with
 * corner marks. 3×3, the default, draws as the board always did; Corners
 * first puts them round the edge, the corners first, alone or beside
 * centre marks; Two rows each at its digit's spot, alone or beside centre
 * marks. Here, the three side by side: the rule; that with Corners first
 * and Two rows a corner mark is never in the middle of its cell and never
 * moves when a centre mark comes or goes; the places a hint's heads keep
 * off; a cell a hint marks on the 3×3 grid in every choice, on the board
 * and in its picture; and the choice in Settings, each option a cell drawn
 * by the board's hand. (tests/keepCorners.test.ts holds Two rows in
 * detail, tests/pencilLayout.test.ts the edge, tests/e2e/cornerStyle.spec.ts
 * the choice in a browser.)
 */
import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { pencilLayout, digitShown, CORNER_STYLES, PERIMETER, keptSpot, rowSpot, type CornerStyle } from '../src/content/pencilLayout';
import type { PictureCell } from '../src/content/boardImage';
import type { Step } from '../src/engine/steps';
import { EXAMPLES } from '../src/content/examples';
import { frameMarks } from '../src/content/hintMarks';
import type { Tech } from '../src/engine/ratings';
import { withoutTags } from './htmlText';

const storage = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k)
};
const { useGame } = await import('../src/state/gameStore');
const { useSettings } = await import('../src/state/settings');
const { Grid } = await import('../src/ui/Grid');
const { SettingsDialog } = await import('../src/ui/SettingsInfo');
const { positionSvg } = await import('../src/content/boardImage');

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const bitsOf = (ds: number[]) => ds.reduce((m, d) => m | (1 << (d - 1)), 0);
const digitsOf = (mask: number) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => mask & (1 << (d - 1)));
const EMPTY = [...EASY].flatMap((c, i) => (c === '.' ? [i] : []));
const boardOf = (marks: (k: number) => { corner: number; center: number }): PictureCell[] =>
  [...EASY].map((c, i) => {
    const k = EMPTY.indexOf(i);
    return { given: c !== '.', value: c === '.' ? 0 : Number(c), excluded: 0, colors: [] as number[], ...(k < 0 ? { corner: 0, center: 0 } : marks(k)) };
  });

/** a server render reads the stores' initial state: give it the one set here */
function render(node: React.ReactElement): string {
  Object.assign(useSettings.getInitialState() as unknown as Record<string, unknown>, useSettings.getState());
  Object.assign(useGame.getInitialState() as unknown as Record<string, unknown>, useGame.getState());
  const error = console.error;
  console.error = (...args: unknown[]) => {
    if (!String(args[0]).includes('useLayoutEffect does nothing on the server')) error(...args);
  };
  try {
    return renderToStaticMarkup(node);
  } finally {
    console.error = error;
  }
}

/** the board with these marks and this choice, and a hint's `step` in its full view */
function board(cells: PictureCell[], style: CornerStyle, step: Step | null = null): string {
  useSettings.setState({ cornerStyle: style, frameHighlights: true, highlightSameDigit: true, highlightBivalue: false, hideMarks: false });
  useGame.setState({ cells: cells.map((c) => ({ ...c, colors: [...c.colors] })), autoCandidates: false, hint: step, hintStage: step ? 'full' : 'hidden', walkIndex: 0, paused: false, won: false, chain: null, selection: [], armedDigit: null });
  return render(React.createElement(Grid));
}

interface Text {
  cell: number;
  x: number;
  y: number;
  size: number;
  text: string;
}
/** the pencil marks the board draws, each in its cell's own units */
function texts(html: string, empty = (cell: number) => EASY[cell] === '.'): Text[] {
  return [...html.matchAll(/<text ([^>]*)>([\s\S]*?)<\/text>/g)].flatMap((m) => {
    const attr = (name: string) => new RegExp(`(?:^| )${name}="([^"]*)"`).exec(m[1])?.[1];
    const size = Number(attr('font-size'));
    const x = Number(attr('x')) - 4;
    const y = Number(attr('y')) - 4;
    const cell = Math.floor(y / 100) * 9 + Math.floor(x / 100);
    if (size >= 50 || !(cell >= 0 && cell < 81) || !empty(cell)) return [];
    const round = (v: number) => Math.round(v * 1e6) / 1e6;
    return [{ cell, x: round(x - (cell % 9) * 100), y: round(y - Math.floor(cell / 9) * 100), size, text: withoutTags(m[2]) }];
  });
}
/** whether a digit drawn at (x, y), its baseline, stands in the cell's middle place, where 3×3 puts the 5 and centre marks go */
const inMiddle = (t: Text) => t.x > 100 / 3 && t.x < 200 / 3 && t.y - 0.36 * t.size > 100 / 3 && t.y - 0.36 * t.size < 200 / 3;

/** every set of corner marks, one to a cell, over a few boards */
const MASKS = Array.from({ length: 511 }, (_, k) => k + 1);
const CHUNKS = Array.from({ length: Math.ceil(MASKS.length / EMPTY.length) }, (_, j) => MASKS.slice(j * EMPTY.length, (j + 1) * EMPTY.length));

describe('the rule', () => {
  it('3×3 is the board as it was; Corners first and Two rows lay corner marks out the same with or without centre marks', () => {
    for (let corner = 1; corner < 512; corner++) {
      const n = digitsOf(corner).length;
      for (const center of [0, bitsOf([3]), bitsOf([1, 2, 4, 8]), bitsOf([1, 2, 3, 4, 5]), 0x1ff]) {
        expect(pencilLayout(corner, center, 'grid')).toBe(pencilLayout(corner, center));
        expect(pencilLayout(corner, center, 'grid')).toBe(center ? (n <= 6 ? 'edge' : 'rows') : 'grid');
        expect(pencilLayout(corner, center, 'cornersFirst')).toBe(n <= 6 ? 'edge' : 'rows');
        expect(pencilLayout(corner, center, 'twoRows')).toBe('kept');
      }
    }
    // a cell with no corner marks is the same in all three
    for (let center = 0; center < 512; center++) for (const style of CORNER_STYLES) expect(pencilLayout(0, center, style)).toBe(pencilLayout(0, center));
    expect(CORNER_STYLES).toEqual(['grid', 'cornersFirst', 'twoRows']);
  });

  it('the places a hint’s heads keep off: a corner mark alone at its place with 3×3, every place taken by corner marks round the edge or in rows', () => {
    for (let corner = 1; corner < 512; corner++)
      for (let digit = 1; digit <= 9; digit++) {
        const c = { value: 0, corner, center: 0 };
        expect(digitShown(c, digit, null)).toBe(digitsOf(corner).includes(digit));
        expect(digitShown(c, digit, null, undefined, 'grid')).toBe(digitsOf(corner).includes(digit));
        for (const style of ['cornersFirst', 'twoRows'] as const) expect(digitShown(c, digit, null, undefined, style)).toBe(true);
        // a cell the hint marks is on the 3×3 grid in every choice
        const marks = new Set([digit]);
        for (const style of CORNER_STYLES) expect(digitShown(c, digit, null, marks, style)).toBe(true);
        for (const style of CORNER_STYLES) expect(digitShown(c, digit, 0x1ff, undefined, style)).toBe(true);
      }
  });
});

describe('the board, in each choice', () => {
  it('draws every set of corner marks where the choice puts it: with Corners first and Two rows never in the middle, and not moved by a centre mark coming or going', () => {
    let alone = 0;
    let middles = 0;
    for (const chunk of CHUNKS)
      for (const center of [0, bitsOf([5]), bitsOf([2, 6]), bitsOf([1, 3, 4, 7, 9])]) {
        const cells = boardOf((k) => (k < chunk.length ? { corner: chunk[k], center } : { corner: 0, center: 0 }));
        for (const style of CORNER_STYLES) {
          const drawn = texts(board(cells, style));
          const bare = center ? texts(board(boardOf((k) => (k < chunk.length ? { corner: chunk[k], center: 0 } : { corner: 0, center: 0 })), style)) : drawn;
          chunk.forEach((corner, k) => {
            const cell = EMPTY[k];
            const ds = digitsOf(corner);
            const here = drawn.filter((t) => t.cell === cell).slice(0, ds.length);
            expect(here.map((t) => t.text)).toEqual(ds.map(String));
            const spots = ds.map((d, i) =>
              style === 'twoRows'
                ? keptSpot(d)
                : style === 'cornersFirst' || center
                  ? ds.length <= 6
                    ? PERIMETER[i]
                    : rowSpot(i, ds.length)
                  : ([22 + ((d - 1) % 3) * 28, 30 + Math.floor((d - 1) / 3) * 28] as const)
            );
            expect(here.map((t) => [t.x, t.y])).toEqual(spots.map(([x, y]) => [x, y]));
            if (style === 'grid' && !center) {
              alone++;
              if (here.some(inMiddle)) middles++;
              return;
            }
            // never in the middle, where the 5 goes on the 3×3 and the centre marks go
            expect(here.filter(inMiddle), `${style} ${ds.join('')} | ${digitsOf(center).join('')}`).toEqual([]);
            // and the same with the centre marks gone: no corner mark moves
            if (style !== 'grid') expect(bare.filter((t) => t.cell === cell)).toEqual(here);
          });
        }
      }
    // 3×3 puts a corner 5 in the middle, as it always did: what the other two change
    expect(alone).toBe(511);
    expect(middles).toBe(256);
  });

  it('draws a cell a hint marks on the 3×3 grid in every choice, both layers and the hint’s digits, on the board and in its picture, and every other cell by the choice', () => {
    const pictured = (svg: string, cell: number) =>
      [...svg.replace(/<mask [\s\S]*?<\/mask>/g, '').matchAll(/<text x="([\d.]+)" y="([\d.]+)" class="([a-z]+)"[^>]*>([^<]*)<\/text>/g)]
        .filter((m) => Math.floor((Number(m[2]) - 24) / 60) * 9 + Math.floor((Number(m[1]) - 24) / 60) === cell)
        .map((m) => m.slice(1).join(' '));
    let promoted = 0;
    for (const tech of ['X_WING', 'XY_CHAIN', 'AIC'] as Tech[]) {
      const ex = EXAMPLES[tech]!;
      // the empty cells: corner marks alone in every other one, both layers in the rest
      const cells: PictureCell[] = [...ex.values].map((ch, i) => {
        const value = Number(ch);
        return { given: ex.puzzle[i] >= '1' && ex.puzzle[i] <= '9', value, corner: value ? 0 : ex.cands[i], center: value || i % 2 ? 0 : ex.cands[i], excluded: 0, colors: [] };
      });
      const marked = frameMarks(ex.step, null, (c) => cells[c].value > 0).cands;
      const empty = (c: number) => !cells[c].value;
      const drawn = Object.fromEntries(CORNER_STYLES.map((style) => [style, texts(board(cells, style, ex.step), empty)])) as Record<CornerStyle, Text[]>;
      const pics = Object.fromEntries(CORNER_STYLES.map((style) => [style, positionSvg({ cells, autoCandidates: false, step: ex.step, cornerStyle: style })])) as Record<CornerStyle, string>;
      for (let cell = 0; cell < 81; cell++) {
        if (cells[cell].value) continue;
        const here = (style: CornerStyle) => drawn[style].filter((t) => t.cell === cell);
        if (marked.has(cell)) {
          promoted++;
          for (const style of ['cornersFirst', 'twoRows'] as const) {
            expect(here(style), `${tech} ${style} r${Math.floor(cell / 9) + 1}c${(cell % 9) + 1}`).toEqual(here('grid'));
            expect(pictured(pics[style], cell)).toEqual(pictured(pics.grid, cell));
          }
          expect(here('grid').every((t) => t.text.length === 1 && t.size === 23)).toBe(true);
        } else if (!cells[cell].center) {
          // corner marks alone, by the choice: all three apart
          expect(here('cornersFirst')).not.toEqual(here('grid'));
          expect(here('twoRows')).not.toEqual(here('grid'));
          expect(pictured(pics.twoRows, cell)).not.toEqual(pictured(pics.grid, cell));
          expect(pictured(pics.cornersFirst, cell)).not.toEqual(pictured(pics.grid, cell));
        }
      }
    }
    expect(promoted).toBeGreaterThan(12);
  });
});

describe('the choice in Settings', () => {
  it('is one row of three equal options in the Pencil marks card, each a cell drawn by the board’s hand, the chosen one pressed', () => {
    for (const style of CORNER_STYLES) {
      useSettings.setState({ cornerStyle: style, lang: 'en' });
      useGame.setState({ info: null });
      const html = render(React.createElement(SettingsDialog, { onClose: () => {}, onWhy: () => {}, onFeedback: () => {} }));
      const row = /<div class="setting-row stack corner-row" role="group" aria-label="Corner marks">([\s\S]*?)<\/div><\/div>/.exec(html);
      expect(row, style).not.toBeNull();
      const options = [...row![1].matchAll(/<button class="([^"]*)" aria-pressed="(true|false)"><svg viewBox="-2 -2 104 104" class="corner-sample" aria-hidden="true">([\s\S]*?)<\/svg><span>([^<]*)<\/span><\/button>/g)];
      expect(options.map((m) => m[4])).toEqual(['3×3', 'Corners first', 'Two rows']);
      expect(options.map((m) => m[2] === 'true')).toEqual(CORNER_STYLES.map((s) => s === style));
      expect(options.map((m) => m[1] === 'active')).toEqual(CORNER_STYLES.map((s) => s === style));
      // each drawing: the corner marks 1, 3, 5 and 8 where the board puts them alone in that choice
      const at = (svg: string) => [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*>(\d)<\/text>/g)].map((m) => [Number(m[3]), Number(m[1]), Number(m[2])]);
      const grid = (d: number) => [d, 22 + ((d - 1) % 3) * 28, 30 + Math.floor((d - 1) / 3) * 28];
      expect(at(options[0][3])).toEqual([1, 3, 5, 8].map(grid));
      expect(at(options[1][3])).toEqual([1, 3, 5, 8].map((d, i) => [d, ...PERIMETER[i]]));
      expect(at(options[2][3])).toEqual([1, 3, 5, 8].map((d) => [d, ...keptSpot(d)]));
      // the 5 in the middle on the 3×3 alone
      expect(at(options[0][3])[2]).toEqual([5, 50, 58]);
    }
    useSettings.setState({ cornerStyle: 'grid' });
  });

  it('draws the frame setting as part of the highlight of matching digits, under it, and never disables it', () => {
    for (const highlightSameDigit of [true, false]) {
      useSettings.setState({ highlightSameDigit, lang: 'en' });
      const html = render(React.createElement(SettingsDialog, { onClose: () => {}, onWhy: () => {}, onFeedback: () => {} }));
      const matching = html.indexOf('<span>Highlight matching digits</span>');
      const frame = html.indexOf('<span>Frame highlighted pencil marks</span>');
      expect(matching).toBeGreaterThan(0);
      expect(frame).toBeGreaterThan(matching);
      const row = html.slice(html.lastIndexOf('<label', frame), frame);
      expect(row).toContain('class="setting-row sub"');
      expect(row).not.toContain('disabled');
      expect(html.slice(frame, html.indexOf('</label>', frame))).toContain('A long press on a digit on the board lights them up and frames them, even with matching digits off');
      expect(html.slice(frame, html.indexOf('</label>', frame))).not.toContain('disabled');
    }
    useSettings.setState({ highlightSameDigit: true });
  });
});
