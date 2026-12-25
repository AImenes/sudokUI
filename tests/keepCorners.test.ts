/**
 * Two rows, a choice of "Corner marks" in Settings (src/state/settings.ts
 * cornerStyle; until 19 December 2026 the switch "Corner marks keep their
 * place", for cells with both layers alone; src/content/pencilLayout.ts,
 * docs/pencil-marks.md): in every cell with corner marks, the corner marks
 * in two rows, each digit at one spot of its own (1 2 3 4 5 along the top,
 * 6 7 8 9 along the bottom), and beside centre marks the centre line
 * between them exactly as with 3×3, so no corner mark moves as marks come
 * and go. With 3×3, the default, the corner marks keep their original places. ("The setting on" below is Two rows, "off" 3×3;
 * tests/cornerStyle.test.ts holds Corners first and the three together.) Here: the layout's rule, each
 * digit's spot whatever else the cell holds, the line the setting leaves
 * alone, no two boxes of a cell overlapping for any combination of marks,
 * the frames on their own digits, the board and its picture with the
 * setting off, and the setting itself.
 */
import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createHash } from 'node:crypto';
import {
  pencilLayout,
  keptSpot,
  rowSpot,
  markFrame,
  keptRingSide,
  KEPT_RING_TOP,
  KEPT_RING_BOTTOM,
  KEPT_RING_TURN,
  KEPT_RING_DASH_OFFSET,
  RING_INSET,
  RING_STROKE,
  RING_DASH,
  KEPT_SIZE,
  KEPT_FRAME_EM,
  KEPT_FRAME_UP,
  KEPT_FRAME_WIDTH,
  EDGE_SIZE,
  LINE_SIZE,
  LINE_Y,
  LONG_LINE_Y,
  longLineSize
} from '../src/content/pencilLayout';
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
/** a cell's corner marks, the lowest six of them: the most that stand round the edge with the setting off */
const sixOf = (mask: number) => bitsOf(digitsOf(mask).slice(0, 6));
const BOARDS = {
  // every empty cell with both layers, of a spread of masks
  mixed: boardOf((k) => ({ corner: ((k * 37) % 511) + 1, center: ((k * 91 + 13) % 511) + 1 })),
  // all nine corner marks beside every centre line of consecutive digits
  windows: boardOf((k) => (k < WINDOWS.length ? { corner: 0x1ff, center: bitsOf(WINDOWS[k]) } : { corner: bitsOf([1, 9]), center: bitsOf([4, 5]) })),
  // the same two with no more than six corner marks to a cell, the most that stand round the edge
  // with the setting off: the spread's cells cut to their lowest six, and six beside every line
  mixedSix: boardOf((k) => ({ corner: sixOf(((k * 37) % 511) + 1), center: ((k * 91 + 13) % 511) + 1 })),
  windowsSix: boardOf((k) => (k < WINDOWS.length ? { corner: bitsOf([1, 3, 4, 6, 8, 9]), center: bitsOf(WINDOWS[k]) } : { corner: bitsOf([1, 9]), center: bitsOf([4, 5]) })),
  // a cell of each layout: corner marks alone, centre marks alone (a short line, a long line), both, none
  each: boardOf((k) => [{ corner: bitsOf([2, 4, 5]), center: 0 }, { corner: 0, center: bitsOf([3, 8]) }, { corner: 0, center: bitsOf([1, 2, 3, 4, 5, 7]) }, { corner: bitsOf([2, 7]), center: bitsOf([7, 8]) }, { corner: 0, center: 0 }][k % 5])
};
const given = (d: number) => [...EASY].indexOf(String(d));

/** the app's board as a server render draws it, with these settings and the given digit `select`ed (its marks lit and framed), and a hint's `step` in its full view */
function markup(cells: PictureCell[], keep: boolean, select: number | null, more: Record<string, unknown> = {}, step: Step | null = null, game: Record<string, unknown> = {}): string {
  useSettings.setState({ cornerStyle: keep ? 'twoRows' : 'grid', frameHighlights: true, highlightSameDigit: true, highlightBivalue: false, ...more });
  // a server render reads the stores' initial state: give it the one set here (as tests/gridDrawing.test.ts does)
  Object.assign(useSettings.getInitialState() as unknown as Record<string, unknown>, useSettings.getState());
  useGame.setState({ cells: cells.map((c) => ({ ...c, colors: [...c.colors] })), autoCandidates: false, hint: step, hintStage: step ? 'full' : 'hidden', walkIndex: 0, paused: false, won: false, chain: null, selection: select === null ? [] : [select], armedDigit: null, ...game });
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
// Keep the original candidate baselines. Normalize only the two known
// presentation changes in the game board, the digit class and the exact
// SVG grid. Any other change to the board still fails the comparison.
const originalGrid = Array.from({ length: 10 }, (_, i) => {
  const pos = 4 + 100 * i;
  const ink = i % 3 ? 'var(--line-thin, var(--line))' : 'var(--line)';
  const stroke = `stroke="${ink}" stroke-width="${i % 3 ? 1.5 : 6}" stroke-linecap="round"`;
  return `<line x1="${pos}" y1="4" x2="${pos}" y2="904" ${stroke}></line>` +
    `<line x1="4" y1="${pos}" x2="904" y2="${pos}" ${stroke}></line>`;
}).join('');
const lines = (points: number[]) => points.map(pos => `M${pos} 4v900 M4 ${pos}h900`).join(' ');
const framedGrid = '<g fill="none" stroke="var(--line)" stroke-width="6" pointer-events="none">' +
  `<path d="${lines([104, 204, 404, 504, 704, 804])}" stroke="var(--line-thin, var(--line))" stroke-width="1.5"></path>` +
  `<path d="${lines([304, 604])}"></path>` +
  '<rect x="4" y="4" width="900" height="900" rx="11"></rect></g>';
const hash = (s: string) => {
  const original = s.replace(framedGrid, originalGrid).replaceAll(' class="board-digit" font-size="58"', ' font-size="58"');
  return createHash('sha256').update(original).digest('hex').slice(0, 16);
};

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
  it('changes every cell with corner marks: their corner marks keep their spots with the setting on, alone or beside centre marks; off, round the edge beside centre marks', () => {
    for (let corner = 0; corner < 512; corner++)
      for (const center of [0, bitsOf([3]), bitsOf([1, 2, 4, 8]), bitsOf([1, 2, 3, 4, 5]), 0x1ff]) {
        const off = pencilLayout(corner, center);
        expect(pencilLayout(corner, center, 'grid')).toBe(off);
        expect(pencilLayout(corner, center, 'twoRows')).toBe(corner ? 'kept' : off);
        // off: round the edge, up to six at its corners and the middle of its top and bottom, seven or
        // more in two rows along them (tests/pencilLayout.test.ts); the rest of the rule as it was
        const edge = digitsOf(corner).length <= 6 ? 'edge' : 'rows';
        expect(off).toBe(corner && center ? edge : corner ? 'grid' : center ? 'line' : 'none');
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
 * The ring of a kept cell with two candidates: its two sides alone, each a
 * bracket between the rows (src/content/pencilLayout.ts keptRingSide), as
 * the box its stroke fills at the most: from the side's outer edge to the
 * end of its turn, and from its top end's stroke to its bottom end's
 */
const KEPT_RING: Box[] = [
  { x0: RING_INSET - RING_STROKE / 2, x1: RING_INSET + KEPT_RING_TURN, y0: KEPT_RING_TOP - RING_STROKE / 2, y1: KEPT_RING_BOTTOM + RING_STROKE / 2, what: 'the ring’s left side' },
  { x0: 100 - RING_INSET - KEPT_RING_TURN, x1: 100 - RING_INSET + RING_STROKE / 2, y0: KEPT_RING_TOP - RING_STROKE / 2, y1: KEPT_RING_BOTTOM + RING_STROKE / 2, what: 'the ring’s right side' }
];

/**
 * How far inside the whole dashed ring of a cell with two candidates a box
 * is, at its closest (negative: it crosses the ring), which is why a kept
 * cell does not wear the whole ring. The ring's inner side is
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
    // the ring a kept cell wears, its two sides: how far from the rows' ink, from a lit corner mark's frame, and from the line and its frame
    let sides = { ink: Infinity, frame: Infinity, line: Infinity, what: '', cells: 0 };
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
            // a cell ringed for its two candidates holds a line of one or two (two centre marks, or with the
            // marks declared complete a centre mark and a corner mark): its ring's two sides against every
            // corner mark and frame, whichever are there, and against the line, lit digit and all
            if (ds.length <= 2) {
              sides.cells++;
              for (const side of KEPT_RING) {
                for (const b of corner) {
                  const gap = apart(side, b);
                  if (b.what.startsWith('frame')) sides = { ...sides, frame: Math.min(sides.frame, gap) };
                  else if (gap < sides.ink) sides = { ...sides, ink: gap, what: `${side.what} | ${b.what}` };
                }
                for (const b of centreLine) sides = { ...sides, line: Math.min(sides.line, apart(side, b)) };
              }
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
    // the whole ring of a cell with two candidates (its inner side 8.75 in, its stroke 3.5) is not for a
    // kept cell: the rows stand close to the cell's edge, so the bottom row's ink would reach into its
    // stroke and a lit digit's frame cross it, by 6 at the most. So a kept cell wears the ring's two sides
    // alone, between the rows (keptRingSide), and those cross nothing: 4.5 or more from a lit corner
    // mark's frame in either row, stroke to stroke, 6.9 from the rows' ink, and 14 from the line and its frame
    expect(ring.what).toMatch(/^corner [69]$/);
    expect(ring.ink).toBeLessThan(0);
    expect(ring.frame).toBeLessThan(-5);
    expect(sides.cells).toBeGreaterThan(1500);
    expect(sides.frame).toBeGreaterThanOrEqual(4.5);
    expect(sides.ink, sides.what).toBeGreaterThanOrEqual(6.9);
    expect(sides.line).toBeGreaterThanOrEqual(14);
    // each side is inside the cell, as far in as the whole ring's side runs, and between the two rows
    for (const side of KEPT_RING) {
      expect(Math.min(side.x0, 100 - side.x1)).toBe(RING_INSET - RING_STROKE / 2);
      expect(side.y0).toBeGreaterThan(keptSpot(1)[1] + EM.down * KEPT_SIZE);
      expect(side.y1).toBeLessThan(keptSpot(6)[1] - EM.up * KEPT_SIZE);
    }
  });

  it('wears the ring of a cell with two candidates as its two sides, between the rows, in the pair’s colours; any other cell wears the whole ring as ever', () => {
    // r1c1 kept (corner 1 5 6 9 beside the pair 4 9), r1c2 the pair alone, r1c4 kept with a pair of its own
    const cells = boardOf(
      (k) =>
        [{ corner: bitsOf([1, 5, 6, 9]), center: bitsOf([4, 9]) }, { corner: 0, center: bitsOf([4, 9]) }, { corner: 0x1ff, center: bitsOf([2, 7]) }, { corner: bitsOf([1, 3, 4, 6, 8, 9]), center: bitsOf([2, 7]) }][k] ?? {
          corner: 0,
          center: 0
        }
    );
    const rings = (html: string) =>
      [...html.matchAll(/<g class="bivalue" data-pair="(\d\d)">([\s\S]*?)<\/g>/g)].map((m) => ({
        pair: m[1],
        paths: [...m[2].matchAll(/<path ([^>]*?)\/?>/g)].map((p) => Object.fromEntries([...p[1].matchAll(/([a-z-]+)="([^"]*)"/g)].map((a) => [a[1], a[2]])))
      }));
    const at = (cell: number) => [4 + (cell % 9) * 100, 4 + Math.floor(cell / 9) * 100] as const;
    const on = rings(markup(cells, true, null, { highlightBivalue: true }, null, { markContract: 'unknown' }));
    const off = rings(markup(cells, false, null, { highlightBivalue: true }, null, { markContract: 'unknown' }));
    expect(on.map((r) => r.pair)).toEqual(['49', '49', '27', '27']);
    expect(off.map((r) => r.pair)).toEqual(['49', '49', '27', '27']);
    // the setting off: a cell of up to six corner marks, and one with none, its whole ring, in two halves from
    // the top's middle round to the foot's
    for (const k of [0, 1, 3]) {
      const [x, y] = at(EMPTY[k]);
      expect(off[k].paths.map((p) => p.d)).toEqual([
        `M ${x + 50} ${y + 7} H ${x + 16} A 9 9 0 0 0 ${x + 7} ${y + 16} V ${y + 84} A 9 9 0 0 0 ${x + 16} ${y + 93} H ${x + 50}`,
        `M ${x + 50} ${y + 7} H ${x + 84} A 9 9 0 0 1 ${x + 93} ${y + 16} V ${y + 84} A 9 9 0 0 1 ${x + 84} ${y + 93} H ${x + 50}`
      ]);
      for (const p of off[k].paths) expect(p['stroke-dashoffset']).toBeUndefined();
    }
    // and the cell of nine, whose corner marks stand in two rows with the setting off too, the two sides it wears with it on
    expect(off[2]).toEqual(on[2]);
    // on: the three kept cells wear the two sides, the cell with the pair alone its whole ring, exactly as off
    expect(on[1]).toEqual(off[1]);
    for (const k of [0, 2, 3]) {
      const [x, y] = at(EMPTY[k]);
      expect(on[k].paths.map((p) => p.d)).toEqual([keptRingSide(x, y, false), keptRingSide(x, y, true)]);
      // the same stroke, dashes and colours as the whole ring's halves (the cell of nine's by the whole ring
      // of the cell of six with the same pair): the smaller digit's on the left
      const whole = off[k === 2 ? 3 : k];
      expect(on[k].paths.map((p) => ({ ...p, d: '', 'stroke-dashoffset': '' }))).toEqual(whole.paths.map((p) => ({ ...p, d: '', 'stroke-dashoffset': '' })));
      expect(on[k].paths.map((p) => p.stroke)).toEqual([...on[k].pair].map((d) => `var(--tint-${d}, var(--cand))`));
      expect(on[k].paths.every((p) => p['stroke-width'] === String(RING_STROKE) && p['stroke-dasharray'] === RING_DASH.join(' ') && Number(p['stroke-dashoffset']) === KEPT_RING_DASH_OFFSET)).toBe(true);
    }
    // a side as it is drawn: from its top end, turned in, down the ring's own line and in again; the right mirrors the left
    expect(keptRingSide(0, 0, false)).toBe('M 13 36 A 6 6 0 0 0 7 42 V 64 A 6 6 0 0 0 13 70');
    expect(keptRingSide(0, 0, true)).toBe('M 87 36 A 6 6 0 0 1 93 42 V 64 A 6 6 0 0 1 87 70');
    // its dashes: three, a gap between each, as far from the top end as from the bottom
    const length = Math.PI * KEPT_RING_TURN + (KEPT_RING_BOTTOM - KEPT_RING_TOP - 2 * KEPT_RING_TURN);
    const lead = RING_DASH[0] + RING_DASH[1] - KEPT_RING_DASH_OFFSET;
    expect(lead).toBeGreaterThan(0);
    expect(lead).toBeLessThan(RING_DASH[1]);
    expect(Math.abs(length - (3 * RING_DASH[0] + 2 * RING_DASH[1]) - 2 * lead)).toBeLessThan(0.02);
    // with Auto on the cell draws its candidates on the 3×3 grid, whatever marks lie under them: the whole ring
    const auto = rings(markup(cells.map((c) => ({ ...c })), true, null, { highlightBivalue: true }, null, { autoCandidates: true }));
    expect(auto.length).toBeGreaterThan(5);
    for (const r of auto) for (const p of r.paths) expect(p.d).toMatch(/^M \d+ \d+ H /);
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
 * drew them before the setting came (80bf07c, the same highlights): off,
 * a cell of up to six corner marks is drawn as it always was. The boards
 * are those hashed at 80bf07c with their cells cut to six corner marks at
 * the most (`mixedSix`, `windowsSix`), hashed again on the drawing of
 * 80bf07c, which the whole boards' hashes still matched, the commit
 * before seven or more corner marks took their two rows (3b489ae). Those
 * rows are held below, mark by mark. Only the `each` fixture contains a
 * long centre line without corner marks. Its snapshots reflect the new
 * single line in place of the former grid for five or more centre digits.
 */
const MAIN = {
  'mixedSix 0': '02a67c5e3178a32a',
  'mixedSix 0 frames off': '02a67c5e3178a32a',
  'mixedSix 1': '1968c5f1a58f43b0',
  'mixedSix 1 frames off': '713c5692e0923b29',
  'mixedSix 5': 'ec3f5de466c37e4a',
  'mixedSix 5 frames off': '28624ae4e2d3ca7e',
  'mixedSix 8': 'fcaf5c5e024d4c88',
  'mixedSix 8 frames off': 'e5cacc8b7ea6240d',
  'windowsSix 0': '1a4cbe44b2769669',
  'windowsSix 0 frames off': '1a4cbe44b2769669',
  'windowsSix 1': '26e6a27700d4771d',
  'windowsSix 1 frames off': '5d2ebd1e84e3ac77',
  'windowsSix 5': '1661380c7b909f25',
  'windowsSix 5 frames off': '9c8c50c1029fe329',
  'windowsSix 8': 'dc11e6e05e2e279b',
  'windowsSix 8 frames off': 'a8b678705e36e0ab',
  'each 0': '53747dcc05729901',
  'each 0 frames off': '53747dcc05729901',
  'each 1': 'd2133c331d18f215',
  'each 1 frames off': 'b44bf8a6c43718cf',
  'each 5': '097644c86b08cae7',
  'each 5 frames off': '1937fccefc9e973b',
  'each 8': '6d189375565d735b',
  'each 8 frames off': '13915cbf177f8f3a',
  'each rings': '8e0dd3db15d81300',
  'mixedSix picture': '020538d08c11b60b',
  'windowsSix picture': 'f7c1d4f1eda0a9b1',
  'each picture': '39507e0503899610'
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
      const [picOn, picOff] = [true, false].map((keep) => positionSvg({ cells, autoCandidates: false, step: ex.step, cornerStyle: keep ? 'twoRows' : 'grid' }));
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
  it('keeps the board and picture snapshots for up to six corner marks and short and long centre lines', () => {
    const out: Record<string, string> = {};
    // every cell of up to six corner marks, which is every cell of these three boards
    const SIX = { mixedSix: BOARDS.mixedSix, windowsSix: BOARDS.windowsSix, each: BOARDS.each };
    for (const cells of Object.values(SIX)) expect(cells.every((c) => digitsOf(c.corner).length <= 6)).toBe(true);
    expect(BOARDS.mixedSix.filter((c, i) => c.corner !== BOARDS.mixed[i].corner).length).toBe(BOARDS.mixed.filter((c) => digitsOf(c.corner).length > 6).length);
    for (const [name, cells] of Object.entries(SIX))
      for (const d of [0, 1, 5, 8]) {
        out[`${name} ${d}`] = hash(markup(cells, false, d ? given(d) : null));
        out[`${name} ${d} frames off`] = hash(markup(cells, false, d ? given(d) : null, { frameHighlights: false }));
      }
    out['each rings'] = hash(markup(BOARDS.each, false, null, { highlightBivalue: true }));
    for (const [name, cells] of Object.entries(SIX)) {
      const svg = positionSvg({ cells, autoCandidates: false, footer: 'sudokui.app' });
      // Check the higher-contrast axis labels, then compare every other
      // byte with the original picture, including all candidate marks.
      const axis = '.lab{font-size:12px;fill:#5d6577}';
      expect(svg).toContain(axis);
      out[`${name} picture`] = hash(svg.replace(axis, '.lab{font-size:12px;fill:#7a8294}'));
    }
    expect(out).toEqual(MAIN);
    // and the picture says nothing of the setting: off, as before it came
    for (const cells of Object.values(BOARDS)) expect(positionSvg({ cells, autoCandidates: false, cornerStyle: 'grid' })).toBe(positionSvg({ cells, autoCandidates: false }));
  });

  it('draws seven, eight and nine corner marks beside centre marks in two rows, every one of them and in digit order, on the board and in its picture', () => {
    // every set of seven or more corner marks, each in a cell of its own beside a different line
    const SETS = Array.from({ length: 511 }, (_, k) => k + 1).filter((mask) => digitsOf(mask).length >= 7);
    expect(SETS.map((mask) => digitsOf(mask).length).sort().join('')).toBe('7'.repeat(36) + '8'.repeat(9) + '9');
    const cells = boardOf((k) => (k < SETS.length ? { corner: SETS[k], center: bitsOf(WINDOWS[k % WINDOWS.length]) } : { corner: 0, center: 0 }));
    const six = cells.map((c) => ({ ...c, corner: sixOf(c.corner) }));
    const html = markup(cells, false, null);
    const drawn = texts(html);
    const lines = texts(markup(six, false, null));
    let marks = 0;
    for (const [k, mask] of SETS.entries()) {
      const cell = EMPTY[k];
      const corner = digitsOf(mask);
      const here = drawn.filter((t) => t.cell === cell);
      // every corner mark, a ninth too, a text of its own in digit order, then the line
      expect(here.map((t) => t.text)).toEqual([...corner.map(String), WINDOWS[k % WINDOWS.length].join('')]);
      corner.forEach((d, i) => {
        const t = here[i];
        const [x, y] = rowSpot(i, corner.length);
        expect(near(t.x, x) && near(t.y, y), `corner ${d} of ${corner.join('')}`).toBe(true);
        // at a kept cell's size and weight, in one of its two rows
        expect([t.size, t.weight]).toEqual([KEPT_SIZE, 600]);
        expect([keptSpot(1)[1], keptSpot(9)[1]]).toContain(t.y);
        marks++;
      });
      // the line: the very text a cell of six corner marks draws beside the same centre marks
      expect(here[corner.length]).toEqual(lines.filter((t) => t.cell === cell).at(-1));
    }
    expect(marks).toBe(36 * 7 + 9 * 8 + 9);
    // nine stand where a kept cell's nine do: the cell of nine is drawn as with the setting on
    const nine = EMPTY[SETS.indexOf(0x1ff)];
    expect(drawn.filter((t) => t.cell === nine)).toEqual(texts(markup(cells, true, null)).filter((t) => t.cell === nine));

    // a lit digit is framed where it stands, with a kept cell's frame, and is bold there
    for (const d of [1, 4, 5, 6, 9]) {
      const lit = markup(cells, false, given(d));
      const frames = [...lit.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)" rx="4.5" fill="none" stroke="var\(--accent\)"/g)].map((m) => m.slice(1).map(Number));
      const holders = SETS.flatMap((mask, k) => (mask & (1 << (d - 1)) ? [k] : []));
      expect(frames.length).toBe(holders.length);
      for (const [n, k] of holders.entries()) {
        const corner = digitsOf(SETS[k]);
        const [sx, sy] = rowSpot(corner.indexOf(d), corner.length);
        const f = markFrame(4 + (EMPTY[k] % 9) * 100 + sx, 4 + Math.floor(EMPTY[k] / 9) * 100 + sy, KEPT_SIZE);
        expect(frames[n].map((v) => v.toFixed(2))).toEqual([f.x, f.y, f.width, f.height].map((v) => v.toFixed(2)));
      }
      // no frame of the edge's kind (20 by 22) in a cell of rows
      expect(lit).not.toMatch(/<rect [^>]*width="20" height="22" rx="5" fill="none" stroke="var\(--accent\)"/);
      const bold = texts(lit).filter((t) => t.text === String(d) && t.weight === 700);
      expect(bold.map((t) => t.cell)).toEqual(holders.map((k) => EMPTY[k]));
    }

    // the picture a player shares: the same spots in its own units (a cell is 60, from 24), at the kept size's class
    const svg = positionSvg({ cells, autoCandidates: false });
    expect(svg).toContain('.ck{');
    const placed = [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)" class="(ck|ce)">(\d)<\/text>/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]), cls: m[3], text: m[4] }));
    expect(placed.length).toBe(marks);
    let at = 0;
    for (const [k, mask] of SETS.entries()) {
      const corner = digitsOf(mask);
      corner.forEach((d, i) => {
        const [x, y] = rowSpot(i, corner.length);
        const p = placed[at++];
        expect([p.text, p.cls]).toEqual([String(d), 'ck']);
        expect(Math.abs(p.x - (24 + (EMPTY[k] % 9) * 60 + x * 0.6))).toBeLessThan(0.006);
        expect(Math.abs(p.y - (24 + Math.floor(EMPTY[k] / 9) * 60 + y * 0.6))).toBeLessThan(0.006);
      });
    }
    // and a picture of cells of six at the most has no such mark, and not its style
    const sixSvg = positionSvg({ cells: six, autoCandidates: false });
    expect(sixSvg).not.toContain('.ck{');
    expect(sixSvg).not.toContain('class="ck"');
  });

  it('draws on, by contrast, only the cells with corner marks differently, alone or beside centre marks', () => {
    const on = texts(markup(BOARDS.each, true, null));
    const off = texts(markup(BOARDS.each, false, null));
    const corner = (cell: number) => !!BOARDS.each[cell].corner;
    expect(on.filter((t) => !corner(t.cell))).toEqual(off.filter((t) => !corner(t.cell)));
    for (const alone of [true, false]) {
      const these = (t: Text) => corner(t.cell) && !BOARDS.each[t.cell].center === alone;
      expect(on.filter(these).length).toBeGreaterThan(0);
      expect(on.filter(these)).not.toEqual(off.filter(these));
    }
    // auto candidates draw the engine's candidates on the 3×3 either way
    useGame.setState({ autoCandidates: true });
    const auto = (keep: boolean) => {
      useSettings.setState({ cornerStyle: keep ? 'twoRows' : 'grid' });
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
      useSettings.setState({ cornerStyle: keep ? 'twoRows' : 'grid' });
      return JSON.stringify([reportBoard({ puzzle: EASY } as never, BOARDS.mixed as never, false), reportHint(step, solution, { useUniqueness: true, techniques: 'hodoku', source: 'hint', markContract: 'unknown' }), encodePosition(BOARDS.mixed as never, false)]);
    };
    expect(sent(true)).toBe(sent(false));
    expect(Object.keys(reportHint(step, solution, { useUniqueness: true, techniques: 'hodoku', source: 'hint', markContract: 'unknown' })).sort()).toEqual(['agrees', 'markContract', 'source', 'tech', 'techniques', 'text', 'useUniqueness']);
    useSettings.setState({ cornerStyle: 'grid' });
  });
});

describe('the words', () => {
  it('name the choice by its label, and its choices by theirs, wherever they say where corner marks sit: the glossary, the help and the choice’s own line, in each language', async () => {
    const { GLOSSARY } = await import('../src/content/glossary');
    const locales = {
      nb: (await import('../src/content/locales/nb')).default,
      es: (await import('../src/content/locales/es')).default,
      de: (await import('../src/content/locales/de')).default,
      fr: (await import('../src/content/locales/fr')).default
    };
    const ui = {
      nb: (await import('../src/content/locales/ui.nb')).default,
      es: (await import('../src/content/locales/ui.es')).default,
      de: (await import('../src/content/locales/ui.de')).default,
      fr: (await import('../src/content/locales/ui.fr')).default
    } as Record<'nb' | 'es' | 'de' | 'fr', Record<string, string>>;
    const label = 'Corner marks';
    const help = Object.keys(ui.nb).find((k) => k.startsWith("Corner marks sit at each digit's fixed spot"))!;
    const line = Object.keys(ui.nb).find((k) => k.startsWith('Corners first and Two rows keep corner marks'))!;
    // English: the glossary names the choice and two of its choices; the help's sentence holds it as {corners}
    expect(GLOSSARY.find((e) => e.id === 'corner-mark')!.definition).toContain(`With “${label}” in Settings set to Corners first or Two rows, they stand in the corners first, or in two rows, in every cell`);
    expect(help).toContain('under “{corners}” in Settings they can stand in the corners first, or in two rows, in every cell');
    for (const name of ['Corners first', 'Two rows']) expect(line).toContain(name);
    // one quiet line: a single sentence, the drawings show the rest
    expect(line.replace(/\.$/, '')).not.toMatch(/[.;!?]/);
    // nothing names the old switch any more
    for (const said of [GLOSSARY.find((e) => e.id === 'corner-mark')!.definition, help, line]) expect(said).not.toContain('keep their place');
    const quoted = { nb: (s: string) => `«${s}»`, es: (s: string) => `«${s}»`, de: (s: string) => `„${s}“`, fr: (s: string) => `«\u202f${s}\u202f»` };
    for (const lang of ['nb', 'es', 'de', 'fr'] as const) {
      const definition = locales[lang].glossary['corner-mark'].definition;
      expect(definition, lang).toContain(quoted[lang](ui[lang][label]));
      expect(ui[lang][help], lang).toContain(quoted[lang]('{corners}'));
      for (const name of ['Corners first', 'Two rows']) {
        expect(definition, `${lang} ${name}`).toContain(ui[lang][name]);
        expect(ui[lang][line], `${lang} ${name}`).toContain(ui[lang][name]);
      }
      expect(ui[lang]['3×3'], lang).toBe('3×3');
      expect(ui[lang][line], lang).not.toMatch(/[.;!?]/);
      for (const said of [definition, ui[lang][help], ui[lang][line]]) expect(said, lang).not.toContain(ui.nb['Corner marks keep their place'] ?? '\u0000');
    }
    expect(ui.nb[help]).toContain('i Innstillinger');
  });
});

describe('the setting', () => {
  const KEY = 'sudokui-settings-v1';
  it('is 3×3 by default, and for settings stored without the old switch on; Two rows for a player who had “Corner marks keep their place” on', async () => {
    expect(DEFAULTS.cornerStyle).toBe('grid');
    expect('keepCorners' in DEFAULTS).toBe(false);
    expect(useSettings.persist.getOptions().version).toBe(3);
    const read = async (state: Record<string, unknown>, version: number) => {
      useSettings.setState(DEFAULTS);
      storage.set(KEY, JSON.stringify({ state, version }));
      await useSettings.persist.rehydrate();
      return useSettings.getState();
    };
    // a player's settings from before: what they hold is read, and the switch becomes the choice
    let now = await read({ theme: 'light', themePicked: true, frameHighlights: false }, 2);
    expect(now.cornerStyle).toBe('grid');
    expect(now.frameHighlights).toBe(false);
    now = await read({ theme: 'light', themePicked: true, keepCorners: false }, 2);
    expect(now.cornerStyle).toBe('grid');
    expect('keepCorners' in now).toBe(false);
    now = await read({ theme: 'light', themePicked: true, keepCorners: true }, 2);
    expect(now.cornerStyle).toBe('twoRows');
    expect(now.theme).toBe('light');
    expect('keepCorners' in now).toBe(false);
    expect('keepCorners' in JSON.parse(storage.get(KEY)!).state).toBe(false);
    // and from the oldest stored settings, through every migration
    expect((await read({ showTimer: false }, 0)).cornerStyle).toBe('grid');
    expect((await read({ showTimer: false, keepCorners: true }, 0)).cornerStyle).toBe('twoRows');
    // a choice stored by this build stays as it is
    for (const style of ['grid', 'cornersFirst', 'twoRows']) expect((await read({ cornerStyle: style }, 3)).cornerStyle).toBe(style);
    useSettings.setState(DEFAULTS);
  });

  it('is kept once chosen, and read back, each of the three', async () => {
    for (const style of ['cornersFirst', 'twoRows', 'grid'] as const) {
      useSettings.setState(DEFAULTS);
      useSettings.getState().set({ cornerStyle: style });
      const kept = storage.get(KEY)!;
      expect(JSON.parse(kept).state.cornerStyle).toBe(style);
      // a reload: the store as a new page makes it, read back from what was kept
      useSettings.setState({ cornerStyle: style === 'grid' ? 'twoRows' : 'grid' });
      storage.set(KEY, kept);
      await useSettings.persist.rehydrate();
      expect(useSettings.getState().cornerStyle).toBe(style);
    }
    useSettings.setState(DEFAULTS);
  });
});
