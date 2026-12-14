/**
 * "Corner marks keep their place" (Settings; src/state/settings.ts
 * keepCorners; src/content/pencilLayout.ts, docs/pencil-marks.md): in a cell
 * with both corner and centre marks, the corner marks in two rows, each
 * digit at one spot of its own (1 2 3 4 5 along the top, 6 7 8 9 along the
 * bottom), and the centre line between them exactly as with the setting
 * off, so while the cell holds both kinds of marks no corner mark moves as
 * marks come and go (its first centre mark, or its last, moves them between
 * the 3×3 grid and these spots). Off, the default, the board and the
 * picture of it are drawn exactly as before. Here: the layout's rule, each
 * digit's spot whatever else the cell holds, the line the setting leaves
 * alone, no two boxes of a cell overlapping for any combination of marks,
 * the frames on their own digits, the board and its picture with the
 * setting off as main drew them, and the setting itself.
 */
import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createHash } from 'node:crypto';
import { pencilLayout, keptSpot, markFrame, KEPT_SIZE, KEPT_FRAME_EM, KEPT_FRAME_UP, KEPT_FRAME_WIDTH, EDGE_SIZE, LINE_SIZE, LINE_Y, LONG_LINE_Y, longLineSize } from '../src/content/pencilLayout';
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
/** the settings a new player starts with, before any test changes them */
const DEFAULTS = { ...useSettings.getState() };
const { Grid } = await import('../src/ui/Grid');
const { positionSvg } = await import('../src/content/boardImage');

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const bitsOf = (ds: number[]) => ds.reduce((m, d) => m | (1 << (d - 1)), 0);
const digitsOf = (mask: number) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => mask & (1 << (d - 1)));
const EMPTY = [...EASY].flatMap((c, i) => (c === '.' ? [i] : []));
/** every centre line of consecutive digits, one to nine of them */
const WINDOWS: number[][] = [];
for (let n = 1; n <= 9; n++) for (let s = 1; s + n - 1 <= 9; s++) WINDOWS.push(Array.from({ length: n }, (_, k) => s + k));
const boardOf = (marks: (k: number) => { corner: number; center: number }): PictureCell[] =>
  [...EASY].map((c, i) => {
    const k = EMPTY.indexOf(i);
    return { given: c !== '.', value: c === '.' ? 0 : Number(c), excluded: 0, colors: [] as number[], ...(k < 0 ? { corner: 0, center: 0 } : marks(k)) };
  });
const BOARDS = {
  // every empty cell with both layers, of a spread of masks
  mixed: boardOf((k) => ({ corner: ((k * 37) % 511) + 1, center: ((k * 91 + 13) % 511) + 1 })),
  // all nine corner marks beside every centre line of consecutive digits
  windows: boardOf((k) => (k < WINDOWS.length ? { corner: 0x1ff, center: bitsOf(WINDOWS[k]) } : { corner: bitsOf([1, 9]), center: bitsOf([4, 5]) })),
  // a cell of each layout: corner marks alone, centre marks alone (a line, a list), both, none
  each: boardOf((k) => [{ corner: bitsOf([2, 4, 5]), center: 0 }, { corner: 0, center: bitsOf([3, 8]) }, { corner: 0, center: bitsOf([1, 2, 3, 4, 5, 7]) }, { corner: bitsOf([2, 7]), center: bitsOf([7, 8]) }, { corner: 0, center: 0 }][k % 5])
};
const given = (d: number) => [...EASY].indexOf(String(d));

/** the app's board as a server render draws it, with these settings and the given digit `select`ed (its marks lit and framed), and a hint's `step` in its full view */
function markup(cells: PictureCell[], keep: boolean, select: number | null, more: Record<string, unknown> = {}, step: Step | null = null): string {
  useSettings.setState({ keepCorners: keep, frameHighlights: true, highlightSameDigit: true, highlightBivalue: false, ...more });
  // a server render reads the stores' initial state: give it the one set here (as tests/gridDrawing.test.ts does)
  Object.assign(useSettings.getInitialState() as unknown as Record<string, unknown>, useSettings.getState());
  useGame.setState({ cells: cells.map((c) => ({ ...c, colors: [...c.colors] })), autoCandidates: false, hint: step, hintStage: step ? 'full' : 'hidden', walkIndex: 0, paused: false, won: false, chain: null, selection: select === null ? [] : [select], armedDigit: null });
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
const hash = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 16);

/** a piece of text the board draws in an empty cell, in the cell's own units */
interface Text {
  cell: number;
  x: number;
  y: number;
  size: number;
  weight: number;
  text: string;
}
function texts(html: string, empty = (cell: number) => EASY[cell] === '.'): Text[] {
  return [...html.matchAll(/<text ([^>]*)>([\s\S]*?)<\/text>/g)].flatMap((m) => {
    const attr = (name: string) => new RegExp(`(?:^| )${name}="([^"]*)"`).exec(m[1])?.[1];
    const size = Number(attr('font-size'));
    const x = Number(attr('x')) - 4;
    const y = Number(attr('y')) - 4;
    const cell = Math.floor(y / 100) * 9 + Math.floor(x / 100);
    if (size >= 50 || !(cell >= 0 && cell < 81) || !empty(cell)) return [];
    const round = (v: number) => Math.round(v * 1e6) / 1e6;
    return [{ cell, x: round(x - (cell % 9) * 100), y: round(y - Math.floor(cell / 9) * 100), size, weight: Number(attr('font-weight') ?? 400), text: withoutTags(m[2]) }];
  });
}
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;

describe('the layout of a cell’s marks', () => {
  it('changes only a cell with both layers: their corner marks keep their spots with the setting on, round the edge off', () => {
    for (let corner = 0; corner < 512; corner++)
      for (const center of [0, bitsOf([3]), bitsOf([1, 2, 4, 8]), bitsOf([1, 2, 3, 4, 5]), 0x1ff]) {
        const off = pencilLayout(corner, center);
        expect(pencilLayout(corner, center, false)).toBe(off);
        expect(pencilLayout(corner, center, true)).toBe(corner && center ? 'kept' : off);
        // off, the rule as it was
        expect(off).toBe(corner && center ? 'edge' : corner ? 'grid' : center ? (digitsOf(center).length <= 4 ? 'line' : 'list') : 'none');
      }
  });

  it('gives each corner digit one spot whatever else the cell holds, in two rows, and leaves the centre line exactly as with the setting off', () => {
    // every empty cell of a board holds both layers, the corner marks and the
    // centre marks a different set in each: each digit is drawn at the one
    // spot, at the one size, in every cell, and the line is the very text
    // the cell draws with the setting off
    const seen = new Map<number, string>();
    const lines = new Set<number>();
    let cornersDrawn = 0;
    const boards = [1, 2, 3, 4, 5, 6, 7, 8].map((seed) => boardOf((k) => ({ corner: ((k * 37 * seed + seed * 11) % 511) + 1, center: ((k * 91 + 13 * seed) % 511) + 1 })));
    for (const cells of [...boards, BOARDS.windows]) {
      const drawn = texts(markup(cells, true, null));
      const off = texts(markup(cells, false, null));
      for (const cell of EMPTY) {
        const here = drawn.filter((t) => t.cell === cell);
        const corner = digitsOf(cells[cell].corner);
        const centre = digitsOf(cells[cell].center);
        // the corner marks, each a text of its own, in digit order, then the line
        expect(here.map((t) => t.text)).toEqual([...corner.map(String), centre.join('')]);
        for (const t of here.slice(0, corner.length)) {
          const d = Number(t.text);
          const at = `${t.x} ${t.y} ${t.size} ${t.weight}`;
          expect(seen.get(d) ?? at, `corner ${d} beside ${corner.join('')} | ${centre.join('')}`).toBe(at);
          seen.set(d, at);
          expect(near(t.x, keptSpot(d)[0]) && near(t.y, keptSpot(d)[1]), `corner ${d}`).toBe(true);
          expect([t.size, t.weight]).toEqual([KEPT_SIZE, 600]);
          cornersDrawn++;
        }
        // the line: what the cell draws round the edge's marks with the setting off, to the last attribute
        const line = here[corner.length];
        expect(line, `the line ${centre.join('')}`).toEqual(off.filter((t) => t.cell === cell).at(-1));
        const n = centre.length;
        expect([line.x, line.y, line.size]).toEqual(n <= 4 ? [50, LINE_Y, LINE_SIZE] : [50, LONG_LINE_Y, longLineSize(n)]);
        lines.add(n);
      }
    }
    expect(seen.size).toBe(9);
    expect(lines.size).toBe(9);
    expect(cornersDrawn).toBeGreaterThan(1000);
    // the spots themselves, as the owner approved them: 1 to 5 along the top, 6 to 9 along the bottom
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9].map(keptSpot)).toEqual([[14, 27], [32, 27], [50, 27], [68, 27], [86, 27], [15, 93], [38.5, 93], [61.5, 93], [85, 93]]);
    // each row centred on the cell, its digits evenly spread
    for (const row of [[1, 2, 3, 4, 5], [6, 7, 8, 9]]) {
      const xs = row.map((d) => keptSpot(d)[0]);
      expect(xs[0] + xs[xs.length - 1]).toBe(100);
      for (let k = 1; k < xs.length; k++) expect(Math.abs(xs[k] - xs[k - 1] - (xs[xs.length - 1] - xs[0]) / (xs.length - 1))).toBeLessThanOrEqual(0.5);
    }
    // at close to the edge layout's size, and a short line well over them
    expect(KEPT_SIZE).toBe(19);
    expect(EDGE_SIZE - KEPT_SIZE).toBeLessThanOrEqual(2);
    // the rows stand above and below every line the cell can hold, its frame and all
    for (let n = 1; n <= 9; n++) {
      const [size, y] = n <= 4 ? [LINE_SIZE, LINE_Y] : [longLineSize(n), LONG_LINE_Y];
      expect(keptSpot(1)[1] + (KEPT_FRAME_EM - KEPT_FRAME_UP) * KEPT_SIZE).toBeLessThan(y - 0.81 * size);
      expect(y + 0.24 * size).toBeLessThan(keptSpot(9)[1] - KEPT_FRAME_UP * KEPT_SIZE);
    }
  });

  it('frames the lit digit where it is drawn: a corner mark in its own spot, a centre mark in the line', () => {
    for (const d of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
      const html = markup(BOARDS.windows, true, given(d));
      const frames = [...html.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="4.5" fill="none" stroke="var\(--accent\)"/g)].map((m) => m.slice(1).map(Number));
      // one in each cell with that corner mark, round the digit's own spot
      const cornered = BOARDS.windows.filter((c) => c.corner & (1 << (d - 1))).length;
      const lined = BOARDS.windows.filter((c) => c.center & (1 << (d - 1))).length;
      expect(frames.length).toBe(cornered);
      for (const [x, y, w, h] of frames) {
        const cell = Math.floor((y - 4) / 100) * 9 + Math.floor((x - 4) / 100);
        const f = markFrame(4 + (cell % 9) * 100 + keptSpot(d)[0], 4 + Math.floor(cell / 9) * 100 + keptSpot(d)[1], KEPT_SIZE);
        expect([x, y, w, h].map((v) => v.toFixed(2))).toEqual([f.x, f.y, f.width, f.height].map((v) => v.toFixed(2)));
      }
      // the digit is lit, bold, in its spot and in every line that holds it
      const lit = texts(html).filter((t) => t.text === String(d) && t.weight === 700);
      expect(lit.length).toBe(cornered);
      expect(lit.every((t) => near(t.x, keptSpot(d)[0]) && near(t.y, keptSpot(d)[1]))).toBe(true);
      expect(html.match(new RegExp(`<tspan fill="var\\(--accent\\)" font-weight="700"[^>]*>${d}</tspan>`, 'g'))?.length).toBe(lined);
    }
  });
});

/**
 * Every box a kept cell draws, in the board's units, measured for the
 * widest digits the board's typefaces draw: DejaVu Sans, the CI's and many a
 * Linux system's (tests/e2e/ci-fonts.conf), 0.636 em across, bold 0.696,
 * its ink 0.317 em either side of the middle in bold at the most (0.308
 * measured, the 4's), 0.75 em tall and 0.016 below the baseline at most
 * (docs/pencil-marks.md). A digit of the line is taken as wide as its whole
 * advance; a frame is drawn as the board draws it, its stroke (1.6) half
 * outside.
 */
const EM = { adv: 0.636, bold: 0.696, half: 0.317, up: 0.75, down: 0.016 };
const STROKE = 0.8;
/** a box, and for a frame the radius of its rounded corners, its stroke and all */
type Box = { x0: number; y0: number; x1: number; y1: number; what: string; r?: number };
/** how far apart two boxes are: positive when a line parts them, negative when they overlap */
const apart = (a: Box, b: Box) => Math.max(a.x0 - b.x1, b.x0 - a.x1, a.y0 - b.y1, b.y0 - a.y1);

/** a kept cell's boxes: every corner mark (each at its own spot, so a cell of fewer draws a subset of these), a frame round the lit one, and the line's digits and its frame, which are the line's as it is with the setting off */
function keptBoxes(centre: number[], lit: number, framed: boolean, pair: boolean, scale = { place: 1, type: 1 }) {
  const corner: Box[] = [];
  for (let d = 1; d <= 9; d++) {
    const [x, y] = keptSpot(d).map((v) => v * scale.place);
    const e = KEPT_SIZE * scale.type;
    corner.push({ x0: x - EM.half * e, x1: x + EM.half * e, y0: y - EM.up * e, y1: y + EM.down * e, what: `corner ${d}` });
    if (d === lit && framed) {
      const f = markFrame(x, y, e);
      corner.push({ x0: f.x - STROKE, y0: f.y - STROKE, x1: f.x + f.width + STROKE, y1: f.y + f.height + STROKE, what: `frame of corner ${d}`, r: 4.5 + STROKE });
    }
  }
  const [raw, ly] = centre.length <= 4 ? [LINE_SIZE, LINE_Y] : [longLineSize(centre.length), LONG_LINE_Y];
  const s = raw * scale.type;
  const y = ly * scale.place;
  const k = centre.indexOf(lit);
  const room = framed && k >= 0 ? 3 * scale.type : 0;
  const widths = centre.map((d) => (d === lit || pair ? EM.bold : EM.adv) * s);
  const width = widths.reduce((a, b) => a + b, 0) + (k > 0 ? room : 0) + (k >= 0 && k < centre.length - 1 ? room : 0);
  let x = 50 * scale.place - width / 2;
  const line: Box[] = [];
  centre.forEach((d, i) => {
    if (i > 0 && (i === k || i === k + 1)) x += room;
    line.push({ x0: x, x1: x + widths[i], y0: y - EM.up * s, y1: y + EM.down * s, what: `line's ${d}` });
    if (i === k && framed)
      line.push({ x0: x - 2 - STROKE, x1: x + widths[i] + 2 + STROKE, y0: y - 0.81 * s - STROKE, y1: y + (1.05 - 0.81) * s + STROKE, what: `frame of the line's ${d}`, r: 5 + STROKE });
    x += widths[i];
  });
  return { corner, line };
}

/**
 * How far inside the dashed ring of a cell with two candidates a box is,
 * at its closest (negative: it crosses the ring). The ring's inner side is
 * a rounded square 8.75 in from the cell's edge, its corners quarter
 * circles of radius 7.25 round (16, 16) and so on (src/ui/Grid.tsx: the
 * path round 7, 9 at the corners, stroke 3.5); a frame is a rounded box
 */
function insideRing(b: Box): number {
  const clear = (x: number, y: number) => {
    const qx = Math.abs(x - 50) - 34;
    const qy = Math.abs(y - 50) - 34;
    return 7.25 - (Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0));
  };
  const r = b.r ?? 0;
  let least = Infinity;
  for (let k = 0; k <= 24; k++) {
    const t = k / 24;
    const [x, y] = [b.x0 + r + t * (b.x1 - b.x0 - 2 * r), b.y0 + r + t * (b.y1 - b.y0 - 2 * r)];
    for (const [px, py] of [[x, b.y0], [x, b.y1], [b.x0, y], [b.x1, y]]) least = Math.min(least, clear(px, py));
    const a = (t * Math.PI) / 2;
    for (const [cx, sx] of [[b.x0 + r, -1], [b.x1 - r, 1]])
      for (const [cy, sy] of [[b.y0 + r, -1], [b.y1 - r, 1]]) least = Math.min(least, clear(cx + sx * r * Math.cos(a), cy + sy * r * Math.sin(a)));
  }
  return least;
}

describe('a kept cell, for every combination of marks', () => {
  it('overlaps nothing: the two rows apart from each other and from every line, frames and all, and inside the cell', () => {
    let row = { gap: Infinity, what: '' };
    let line = { gap: Infinity, what: '' };
    let frames = { gap: Infinity, what: '' };
    let ring = { ink: Infinity, frame: Infinity, what: '' };
    let edge = { ink: Infinity, frame: Infinity };
    let configs = 0;
    for (let centre = 1; centre < 512; centre++) {
      const ds = digitsOf(centre);
      for (let lit = 0; lit <= 9; lit++)
        for (const framed of [true, false])
          for (const pair of ds.length <= 2 ? [false, true] : [false]) {
            configs++;
            const { corner, line: centreLine } = keptBoxes(ds, lit, framed, pair);
            // the corner marks and the lit one's frame among themselves (a frame and its own digit aside):
            // five across the top, four across the bottom
            for (let i = 0; i < corner.length; i++)
              for (let j = i + 1; j < corner.length; j++) {
                const [a, b] = [corner[i], corner[j]];
                if (a.what === `frame of ${b.what}` || b.what === `frame of ${a.what}`) continue;
                const gap = apart(a, b);
                if (gap < row.gap) row = { gap, what: `${a.what} | ${b.what}` };
              }
            // the line, its frame and all, against every corner mark and its frame: the rows stand
            // above and below it, so however long the line, and whichever digit is lit
            for (const a of corner)
              for (const b of centreLine) {
                const gap = apart(a, b);
                const what = `${a.what} | ${b.what} (${ds.join('')})`;
                if (gap < line.gap) line = { gap, what };
                if (a.what.startsWith('frame') && b.what.startsWith('frame') && gap < frames.gap) frames = { gap, what };
              }
            // the corner marks and their frames inside the cell, and how they stand to the dashed ring of
            // a cell with two candidates (the line is the setting-off line, and stays as it is there)
            for (const b of corner) {
              const room = Math.min(b.x0, b.y0, 100 - b.x1, 100 - b.y1);
              const r = insideRing(b);
              if (b.what.startsWith('frame')) {
                edge = { ...edge, frame: Math.min(edge.frame, room) };
                ring = { ...ring, frame: Math.min(ring.frame, r) };
              } else {
                edge = { ...edge, ink: Math.min(edge.ink, room) };
                if (r < ring.ink) ring = { ...ring, ink: r, what: b.what };
              }
            }
          }
    }
    expect(configs).toBeGreaterThan(10000);
    // five across leave a lit digit's frame 3 clear of the next digit in the widest digits there are (3.0
    // in this model, 3.2 as DejaVu Sans draws each digit; docs/pencil-marks.md has the browser's own
    // measure): a device pixel on the smallest board, where a unit is 0.31 of one
    expect(row.gap, row.what).toBeGreaterThanOrEqual(3);
    // the rows and the line: two frames 6.4 apart, anything else more
    expect(line.gap, line.what).toBeGreaterThanOrEqual(6.4);
    expect(frames.gap, frames.what).toBeGreaterThanOrEqual(6.4);
    // every corner mark at least 6.5 inside the cell, a lit one's frame 4.25 (clear of a box's line, which is 3 wide there)
    expect(edge.ink).toBeGreaterThanOrEqual(6.5);
    expect(edge.frame).toBeGreaterThanOrEqual(4.25);
    // the ring of a cell with two candidates (its inner side 8.75 in, its stroke 3.5): the rows stand close
    // to the cell's edge, as the edge layout's marks do, so they are not inside it. The top row's ink is; the
    // bottom row's reaches 2.05 into the ring's stroke along its straight side (the edge layout's bottom
    // row 1.1), and the 6's and the 9's boxes come 4.4 past its inner side where the ring's corner rounds
    // away; a lit digit's frame crosses it, by 6 at the most (the edge layout's bottom frames by 6.55).
    // Known, and the same kind as with the setting off (docs/pencil-marks.md)
    expect(ring.what).toMatch(/^corner [69]$/);
    expect(ring.ink).toBeGreaterThanOrEqual(-4.45);
    expect(ring.frame).toBeGreaterThanOrEqual(-6);
    const top = keptBoxes([1], 0, false, false).corner.slice(1, 4).map(insideRing);
    expect(Math.min(...top)).toBeGreaterThanOrEqual(3.9);
  });

  it('is the most that fits five across: a size up, a lit digit’s frame would stand under a pixel from the next digit on the smallest board', () => {
    // the frame of a lit digit of the top row and the ink of the next, in the widest digits, by size
    const clear = (size: number) => keptSpot(2)[0] - keptSpot(1)[0] - ((KEPT_FRAME_WIDTH / 2) * size + STROKE) - EM.half * size;
    // 3 units: a device pixel where a unit is 0.31 to 0.33 of one (a 320 px screen, zoomed to 200% or not);
    // the browser test holds the pixels themselves, and docs/pencil-marks.md what a size up measured there
    expect(clear(KEPT_SIZE)).toBeGreaterThanOrEqual(3);
    expect(clear(KEPT_SIZE + 1)).toBeLessThan(2.5);
    // the frame stands closer to its own digit's sides than to the next digit, by half, so the lit digit is
    // plainly the one framed, and never on its own digit
    const own = (KEPT_FRAME_WIDTH / 2) * KEPT_SIZE - STROKE - EM.half * KEPT_SIZE;
    expect(own).toBeGreaterThanOrEqual(1.3);
    expect(clear(KEPT_SIZE) / own).toBeGreaterThanOrEqual(2);
    // with the digit in its middle, top to bottom: as much of the frame above its ink as below it
    const above = (KEPT_FRAME_UP - EM.up) * KEPT_SIZE;
    const below = (KEPT_FRAME_EM - KEPT_FRAME_UP - EM.down) * KEPT_SIZE;
    expect(Math.abs(above - below)).toBeLessThan(0.25);
    expect(Math.min(above, below) - STROKE).toBeGreaterThan(0.7);
  });

  it('draws the corner marks well under a short line, so a corner mark above or below it reads as a corner mark, not a second line', () => {
    // a line of up to four is the setting-off line, 26; the corner marks 19
    expect(LINE_SIZE / KEPT_SIZE).toBeGreaterThanOrEqual(1.36);
  });

  it('keeps them apart in the picture a player shares too, where the marks are drawn a touch smaller for the cell', () => {
    // the picture's cell is 60 and its candidates 13 where the board's are 23 (src/content/boardSvg.ts PLACE, TYPE): no frames
    const scale = { place: 0.6, type: 13 / 23 };
    let worst = Infinity;
    for (let centre = 1; centre < 512; centre++) {
      const { corner, line } = keptBoxes(digitsOf(centre), 0, false, false, scale);
      const all = [...corner, ...line];
      for (let i = 0; i < all.length; i++)
        for (let j = i + 1; j < all.length; j++) if (!(all[i].what.startsWith('line') && all[j].what.startsWith('line'))) worst = Math.min(worst, apart(all[i], all[j]) / 0.6);
    }
    // in the board's units: 6.6 between two digits of the top row, more to the line
    expect(worst).toBeGreaterThanOrEqual(6.5);
  });
});

/**
 * The board's markup and the picture with the setting off, hashed, as main
 * drew them before the setting came (80bf07c, the same boards, the same
 * highlights): off, nothing changes at all
 */
const MAIN = {
  'mixed 0': '1ed7051480da6a04',
  'mixed 0 frames off': '1ed7051480da6a04',
  'mixed 1': '069c8a14d2aaafea',
  'mixed 1 frames off': '472568c39bf751f4',
  'mixed 5': 'd45b526e608ea58a',
  'mixed 5 frames off': 'dabcd3cb02d7e3f0',
  'mixed 8': 'cd65412cd0c4c059',
  'mixed 8 frames off': '2983fc25e182c8ce',
  'windows 0': '3517a5fc23965979',
  'windows 0 frames off': '3517a5fc23965979',
  'windows 1': 'bdc77eda13cacfdd',
  'windows 1 frames off': '224d119bddb27d9f',
  'windows 5': 'c53ef0bda8e98d35',
  'windows 5 frames off': '1b1cfec10c4be7cc',
  'windows 8': 'fa71bd86deea01f7',
  'windows 8 frames off': '01aaa55a04655cc0',
  'each 0': 'ea14877eaac682c8',
  'each 0 frames off': 'ea14877eaac682c8',
  'each 1': 'df0c8b51f76279f2',
  'each 1 frames off': '0a0d8c7debfe953c',
  'each 5': 'f8acec7a2e2357ad',
  'each 5 frames off': '7cd36a7ee3287cc7',
  'each 8': '78e87435e4edc872',
  'each 8 frames off': '7967008cc3ccd1c4',
  'each rings': '0dff277b58f214d8',
  'mixed picture': 'bd510690156dab45',
  'windows picture': '332169678f715878',
  'each picture': '678396d8d2f1fb0a'
};

describe('a cell a hint marks', () => {
  it('is drawn as it always was with the setting on: both layers and the hint’s digits on the 3×3 grid, on the board and in its picture', () => {
    /** the picture's texts in one cell: where, and what */
    const pictured = (svg: string, cell: number) =>
      [...svg.replace(/<mask [\s\S]*?<\/mask>/g, '').matchAll(/<text x="([\d.]+)" y="([\d.]+)" class="([a-z]+)"[^>]*>([^<]*)<\/text>/g)]
        .filter((m) => Math.floor((Number(m[2]) - 24) / 60) * 9 + Math.floor((Number(m[1]) - 24) / 60) === cell)
        .map((m) => m.slice(1).join(' '));
    let promoted = 0;
    let kept = 0;
    for (const tech of ['X_WING', 'XY_CHAIN', 'AIC', 'SIMPLE_COLORS'] as Tech[]) {
      const ex = EXAMPLES[tech]!;
      // every empty cell holds both layers: the example's candidates in the centre, corner marks of a spread of masks
      const cells: PictureCell[] = [...ex.values].map((ch, i) => {
        const value = Number(ch);
        return { given: ex.puzzle[i] >= '1' && ex.puzzle[i] <= '9', value, corner: value ? 0 : ((i * 37) % 511) + 1, center: value ? 0 : ex.cands[i], excluded: 0, colors: [] };
      });
      const marked = frameMarks(ex.step, null, (c) => cells[c].value > 0).cands;
      const [on, off] = [true, false].map((keep) => texts(markup(cells, keep, null, {}, ex.step), (c) => !cells[c].value));
      const [picOn, picOff] = [true, false].map((keep) => positionSvg({ cells, autoCandidates: false, step: ex.step, keepCorners: keep }));
      for (let cell = 0; cell < 81; cell++) {
        if (cells[cell].value || !cells[cell].center) continue;
        const here = (list: Text[]) => list.filter((t) => t.cell === cell);
        if (marked.has(cell)) {
          promoted++;
          // the same either way, each digit alone at its place on the 3×3 grid
          expect(here(on), `${tech} r${Math.floor(cell / 9) + 1}c${(cell % 9) + 1}`).toEqual(here(off));
          expect(here(on).every((t) => t.text.length === 1 && t.size === 23)).toBe(true);
          expect(pictured(picOn, cell)).toEqual(pictured(picOff, cell));
        } else {
          // and the cells it does not mark, by the setting
          kept++;
          expect(here(on)).not.toEqual(here(off));
          expect(pictured(picOn, cell)).not.toEqual(pictured(picOff, cell));
        }
      }
    }
    expect(promoted).toBeGreaterThan(20);
    expect(kept).toBeGreaterThan(50);
  });
});

describe('with the setting off', () => {
  it('draws the board and its picture exactly as main did', () => {
    const out: Record<string, string> = {};
    for (const [name, cells] of Object.entries(BOARDS))
      for (const d of [0, 1, 5, 8]) {
        out[`${name} ${d}`] = hash(markup(cells, false, d ? given(d) : null));
        out[`${name} ${d} frames off`] = hash(markup(cells, false, d ? given(d) : null, { frameHighlights: false }));
      }
    out['each rings'] = hash(markup(BOARDS.each, false, null, { highlightBivalue: true }));
    for (const [name, cells] of Object.entries(BOARDS)) out[`${name} picture`] = hash(positionSvg({ cells, autoCandidates: false, footer: 'sudokui.app' }));
    expect(out).toEqual(MAIN);
    // and the picture says nothing of the setting: off, as before it came
    for (const cells of Object.values(BOARDS)) expect(positionSvg({ cells, autoCandidates: false, keepCorners: false })).toBe(positionSvg({ cells, autoCandidates: false }));
  });

  it('draws on, by contrast, only the cells with both layers differently', () => {
    const on = texts(markup(BOARDS.each, true, null));
    const off = texts(markup(BOARDS.each, false, null));
    const both = (cell: number) => !!(BOARDS.each[cell].corner && BOARDS.each[cell].center);
    expect(on.filter((t) => !both(t.cell))).toEqual(off.filter((t) => !both(t.cell)));
    expect(on.filter((t) => both(t.cell))).not.toEqual(off.filter((t) => both(t.cell)));
    // auto candidates draw the engine's candidates on the 3×3 either way
    useGame.setState({ autoCandidates: true });
    const auto = (keep: boolean) => {
      useSettings.setState({ keepCorners: keep });
      Object.assign(useSettings.getInitialState() as unknown as Record<string, unknown>, useSettings.getState());
      useGame.setState({ cells: BOARDS.each.map((c) => ({ ...c, colors: [] })), autoCandidates: true });
      Object.assign(useGame.getInitialState() as unknown as Record<string, unknown>, useGame.getState());
      return renderToStaticMarkup(React.createElement(Grid));
    };
    expect(auto(true)).toBe(auto(false));
  });
});

describe('what the app sends', () => {
  it('carries nothing of the setting: a report’s board and hint, and a position link, are the same either way', async () => {
    // a report carries the hint's uniqueness and marks settings alone
    // (src/ui/report.ts, worker/feedback.ts's closed format), the share and
    // play lines none (src/state/telemetry.ts): the privacy page says so
    const { reportBoard, reportHint } = await import('../src/ui/report');
    const { encodePosition, solvePath } = await import('../src/state/gameStore');
    const { parseGrid, gridToString } = await import('../src/engine/board');
    const { solve } = await import('../src/engine/bruteForce');
    const step = solvePath(EASY)[0];
    const solution = gridToString(solve(parseGrid(EASY)!)!);
    const sent = (keep: boolean) => {
      useSettings.setState({ keepCorners: keep });
      return JSON.stringify([reportBoard({ puzzle: EASY } as never, BOARDS.mixed as never, false), reportHint(step, solution, true, 'unknown'), encodePosition(BOARDS.mixed as never, false)]);
    };
    expect(sent(true)).toBe(sent(false));
    expect(Object.keys(reportHint(step, solution, true, 'unknown')).sort()).toEqual(['agrees', 'markContract', 'tech', 'text', 'useUniqueness']);
    useSettings.setState({ keepCorners: false });
  });
});

describe('the words', () => {
  it('name the setting by its label wherever they say how corner marks sit beside centre marks: the glossary and the help, in each language', async () => {
    const { GLOSSARY } = await import('../src/content/glossary');
    const locales = { nb: (await import('../src/content/locales/nb')).default, es: (await import('../src/content/locales/es')).default };
    const ui = { nb: (await import('../src/content/locales/ui.nb')).default, es: (await import('../src/content/locales/ui.es')).default };
    const label = 'Corner marks keep their place';
    const help = Object.keys(ui.nb).find((k) => k.includes('in a cell that also has centre marks they move round the edge'))!;
    // English: the glossary names the switch; the help's sentence holds it as {keep}, filled with the label
    expect(GLOSSARY.find((e) => e.id === 'corner-mark')!.definition).toContain(`with “${label}” on in Settings, stand in two rows, each at a spot of its own`);
    expect(help).toContain('with “{keep}” on in Settings, stand in two rows, each at a spot of its own');
    // and each says what the board draws: two rows, in each language, the switch's own help too
    const hint = Object.keys(ui.nb).find((k) => k.startsWith('In a cell that also has centre marks, the corner marks stand in two rows'))!;
    expect(hint).toContain('1 2 3 4 5 along the top and 6 7 8 9 along the bottom');
    const rows = { nb: 'to rader', es: 'dos filas' };
    for (const lang of ['nb', 'es'] as const) {
      expect(locales[lang].glossary['corner-mark'].definition, lang).toContain(`«${ui[lang][label]}»`);
      expect(ui[lang][help], lang).toContain('«{keep}»');
      for (const said of [locales[lang].glossary['corner-mark'].definition, ui[lang][help], ui[lang][hint]]) expect(said, lang).toContain(rows[lang]);
      expect(ui[lang][hint], lang).toContain('1 2 3 4 5');
      expect(ui[lang][hint], lang).toContain('6 7 8 9');
    }
    // nothing says three rows, or a smaller mark, any more
    for (const said of [hint, ui.nb[hint], ui.es[hint]]) expect(said).not.toMatch(/4 5 6|smaller|mindre|pequeña/);
    expect(ui.nb[help]).toContain('slått på i Innstillinger');
  });
});

describe('the setting', () => {
  const KEY = 'sudokui-settings-v1';
  it('is off by default, and off for settings stored before it came, with no migration', async () => {
    expect(DEFAULTS.keepCorners).toBe(false);
    expect(useSettings.persist.getOptions().version).toBe(2);
    // a player's settings from before: what they hold is read, and the setting
    // they lack is the default, as when the app starts
    useSettings.setState(DEFAULTS);
    storage.set(KEY, JSON.stringify({ state: { theme: 'light', themePicked: true, frameHighlights: false }, version: 2 }));
    await useSettings.persist.rehydrate();
    expect(useSettings.getState().keepCorners).toBe(false);
    expect(useSettings.getState().frameHighlights).toBe(false);
    // and from the oldest stored settings, through every migration
    useSettings.setState(DEFAULTS);
    storage.set(KEY, JSON.stringify({ state: { showTimer: false }, version: 0 }));
    await useSettings.persist.rehydrate();
    expect(useSettings.getState().keepCorners).toBe(false);
  });

  it('is kept once turned on, and read back', async () => {
    useSettings.setState(DEFAULTS);
    useSettings.getState().set({ keepCorners: true });
    expect(JSON.parse(storage.get(KEY)!).state.keepCorners).toBe(true);
    useSettings.setState({ keepCorners: false });
    storage.set(KEY, JSON.stringify({ state: { ...JSON.parse(storage.get(KEY)!).state, keepCorners: true }, version: 2 }));
    await useSettings.persist.rehydrate();
    expect(useSettings.getState().keepCorners).toBe(true);
    useSettings.getState().set({ keepCorners: false });
    expect(JSON.parse(storage.get(KEY)!).state.keepCorners).toBe(false);
  });
});
