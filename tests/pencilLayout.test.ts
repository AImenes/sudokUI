/**
 * The layout of a cell's corner marks beside its centre marks with the
 * choice 3×3 (the default; with Corners first, alone too) (src/content/pencilLayout.ts,
 * docs/pencil-marks.md): up to six corner marks round the edge, at the
 * cell's corners and the middle of its top and its bottom, and seven or
 * more in two rows along the top and the bottom, in digit order, with the
 * centre line between them. A seventh and an eighth once stood at the
 * middle of the sides, where a line of three digits or more ran over them,
 * and a ninth was not drawn. Here: the rule for every cell, each mark's
 * place, and for every count of corner marks with every count of centre
 * marks nothing a cell draws over anything else of it, the frames of a
 * lit digit included, in the widest digits the board's typefaces draw.
 * (tests/keepCorners.test.ts holds the same for Two rows, and what
 * the board and its picture draw; tests/e2e/edgeMarks.spec.ts measures the
 * boxes in a browser.)
 */
import { describe, it, expect } from 'vitest';
import {
  pencilLayout,
  inRows,
  PERIMETER,
  rowSpot,
  rowsTop,
  ROW_OF_THREE_X,
  keptSpot,
  markFrame,
  KEPT_TOP_X,
  KEPT_TOP_Y,
  KEPT_BOTTOM_X,
  KEPT_BOTTOM_Y,
  KEPT_SIZE,
  EDGE_SIZE,
  LINE_SIZE,
  LINE_Y,
  LONG_LINE_Y,
  longLineSize
} from '../src/content/pencilLayout';

const bitsOf = (ds: number[]) => ds.reduce((m, d) => m | (1 << (d - 1)), 0);
const digitsOf = (mask: number) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => mask & (1 << (d - 1)));
/** every set of corner marks, by how many it holds */
const CORNERS = Array.from({ length: 511 }, (_, k) => digitsOf(k + 1));
/** every centre line of consecutive digits, one to nine of them */
const WINDOWS: number[][] = [];
for (let n = 1; n <= 9; n++) for (let s = 1; s + n - 1 <= 9; s++) WINDOWS.push(Array.from({ length: n }, (_, k) => s + k));

describe('the rule, with 3×3', () => {
  it('puts up to six corner marks round the edge beside centre marks and seven or more in two rows, and changes no other cell', () => {
    for (let corner = 0; corner < 512; corner++)
      for (let center = 0; center < 512; center++) {
        const n = digitsOf(corner).length;
        const off = pencilLayout(corner, center);
        expect(pencilLayout(corner, center, 'grid')).toBe(off);
        expect(off).toBe(corner && center ? (n <= 6 ? 'edge' : 'rows') : corner ? 'grid' : center ? (digitsOf(center).length <= 4 ? 'line' : 'list') : 'none');
        // Two rows: every cell with corner marks in its kept rows, alone or beside centre marks
        expect(pencilLayout(corner, center, 'twoRows')).toBe(corner ? 'kept' : off);
        // Corners first: every cell with corner marks as 3×3 draws them beside centre marks
        expect(pencilLayout(corner, center, 'cornersFirst')).toBe(corner ? (n <= 6 ? 'edge' : 'rows') : off);
        expect(inRows(off)).toBe(!!center && n >= 7);
      }
    expect(PERIMETER).toHaveLength(6);
  });

  it('stands no corner mark beside the line: the edge has the corners and the middle of the top and the bottom, and the rows are a kept cell’s two', () => {
    // round the edge: two rows of up to three, the corners first, then the middle
    expect(PERIMETER).toEqual([[21, 30], [79, 30], [21, 92], [79, 92], [50, 30], [50, 92]]);
    // seven: four over three; eight: four over four; nine: five over four, a kept cell's own spots
    const spots = (n: number) => Array.from({ length: n }, (_, k) => rowSpot(k, n));
    expect([7, 8, 9].map(rowsTop)).toEqual([4, 4, 5]);
    expect(spots(7)).toEqual([...KEPT_BOTTOM_X.map((x) => [x, KEPT_TOP_Y]), ...ROW_OF_THREE_X.map((x) => [x, KEPT_BOTTOM_Y])]);
    expect(spots(8)).toEqual([...KEPT_BOTTOM_X.map((x) => [x, KEPT_TOP_Y]), ...KEPT_BOTTOM_X.map((x) => [x, KEPT_BOTTOM_Y])]);
    expect(spots(9)).toEqual([...KEPT_TOP_X.map((x) => [x, KEPT_TOP_Y]), ...KEPT_BOTTOM_X.map((x) => [x, KEPT_BOTTOM_Y])]);
    expect(spots(9)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9].map(keptSpot));
    // three across stand at a row's ends and its middle, the same from either side
    expect(ROW_OF_THREE_X).toEqual([15, 50, 85]);
    for (const n of [7, 8, 9]) {
      const s = spots(n);
      // in digit order as they are read: along the top from the left, then along the bottom
      for (let k = 1; k < n; k++) expect(s[k][1] > s[k - 1][1] || (s[k][1] === s[k - 1][1] && s[k][0] > s[k - 1][0]), `${n} marks, the ${k + 1}th`).toBe(true);
      // each row the same from the left as from the right
      for (const y of [KEPT_TOP_Y, KEPT_BOTTOM_Y]) {
        const xs = s.filter((p) => p[1] === y).map((p) => p[0]);
        expect(xs.map((x) => 100 - x).reverse()).toEqual(xs);
      }
    }
  });
});

/**
 * Every box a cell with both layers draws with the setting off, in the
 * board's units, for the widest digits the board's typefaces draw (DejaVu
 * Sans, the CI's and many a Linux system's: 0.636 em across, bold 0.696,
 * its ink 0.317 em either side of the middle in bold at the most, 0.75 em
 * tall and 0.016 below the baseline; docs/pencil-marks.md). A corner mark
 * is its ink, a digit of the line its whole advance; a frame is drawn as
 * the board draws it (src/ui/Grid.tsx renderMarks), its stroke (1.6) half
 * outside: round the edge 20 by 22 from 17 above the baseline, in the rows
 * a kept cell's frame (markFrame).
 */
const EM = { adv: 0.636, bold: 0.696, half: 0.317, up: 0.75, down: 0.016 };
const STROKE = 0.8;
type Kind = 'corner' | 'corner frame' | 'line' | 'line frame';
type Box = { x0: number; y0: number; x1: number; y1: number; kind: Kind; digit: number };
const apart = (a: Box, b: Box) => Math.max(a.x0 - b.x1, b.x0 - a.x1, a.y0 - b.y1, b.y0 - a.y1);

function boxes(corner: number[], centre: number[], lit: number, framed: boolean): Box[] {
  const layout = pencilLayout(bitsOf(corner), bitsOf(centre));
  const out: Box[] = [];
  corner.forEach((d, k) => {
    const [x, y] = layout === 'edge' ? PERIMETER[k] : rowSpot(k, corner.length);
    const e = layout === 'edge' ? EDGE_SIZE : KEPT_SIZE;
    out.push({ x0: x - EM.half * e, x1: x + EM.half * e, y0: y - EM.up * e, y1: y + EM.down * e, kind: 'corner', digit: d });
    if (d === lit && framed) {
      const f = layout === 'edge' ? { x: x - 10, y: y - 17, width: 20, height: 22 } : markFrame(x, y, e);
      out.push({ x0: f.x - STROKE, y0: f.y - STROKE, x1: f.x + f.width + STROKE, y1: f.y + f.height + STROKE, kind: 'corner frame', digit: d });
    }
  });
  // the line: a pair is a touch heavier (a cell ringed for its two candidates), a lit digit bold with a little room
  const [s, y] = centre.length <= 4 ? [LINE_SIZE, LINE_Y] : [longLineSize(centre.length), LONG_LINE_Y];
  const k = centre.indexOf(lit);
  const room = framed && k >= 0 ? 3 : 0;
  const widths = centre.map((d) => (d === lit || centre.length === 2 ? EM.bold : EM.adv) * s);
  const width = widths.reduce((a, b) => a + b, 0) + (k > 0 ? room : 0) + (k >= 0 && k < centre.length - 1 ? room : 0);
  let x = 50 - width / 2;
  centre.forEach((d, i) => {
    if (i > 0 && (i === k || i === k + 1)) x += room;
    out.push({ x0: x, x1: x + widths[i], y0: y - EM.up * s, y1: y + EM.down * s, kind: 'line', digit: d });
    if (i === k && framed) out.push({ x0: x - 2 - STROKE, x1: x + widths[i] + 2 + STROKE, y0: y - 0.81 * s - STROKE, y1: y + (1.05 - 0.81) * s + STROKE, kind: 'line frame', digit: d });
    x += widths[i];
  });
  return out;
}

/** the closest two things of a cell come, by what they are: the line and its frame are one design, and a frame holds its own digit */
function closest(corner: number[], centre: number[]) {
  const least = { ink: Infinity, frame: Infinity, inside: Infinity, level: Infinity };
  for (let lit = 0; lit <= 9; lit++)
    for (const framed of lit ? [false, true] : [false]) {
      const all = boxes(corner, centre, lit, framed);
      const line = all.filter((b) => b.kind === 'line');
      const [top, foot] = [Math.min(...line.map((b) => b.y0)), Math.max(...line.map((b) => b.y1))];
      for (let i = 0; i < all.length; i++) {
        const a = all[i];
        if (a.kind === 'corner' || a.kind === 'corner frame') {
          least.inside = Math.min(least.inside, a.x0, a.y0, 100 - a.x1, 100 - a.y1);
          // above the line or below it, never level with it
          if (a.kind === 'corner') least.level = Math.min(least.level, Math.max(top - a.y1, a.y0 - foot));
        }
        for (let j = i + 1; j < all.length; j++) {
          const b = all[j];
          if (a.kind.startsWith('line') && b.kind.startsWith('line')) continue;
          if (a.kind === 'corner' && b.kind === 'corner frame' && a.digit === b.digit) continue;
          const key = a.kind.endsWith('frame') || b.kind.endsWith('frame') ? 'frame' : 'ink';
          least[key] = Math.min(least[key], apart(a, b));
        }
      }
    }
  return least;
}

describe('a cell with both layers, the setting off', () => {
  for (let n = 1; n <= 9; n++)
    it(`with ${n} corner mark${n > 1 ? 's' : ''} draws nothing over anything else, beside a line of one to nine`, () => {
      for (let m = 1; m <= 9; m++) {
        const least = { ink: Infinity, frame: Infinity, inside: Infinity, level: Infinity };
        for (const corner of CORNERS.filter((c) => c.length === n))
          for (const centre of WINDOWS.filter((w) => w.length === m)) {
            const c = closest(corner, centre);
            for (const k of Object.keys(least) as (keyof typeof least)[]) least[k] = Math.min(least[k], c[k]);
          }
        const what = `${n} corner, ${m} centre`;
        // (a figure here is the least, to a decimal: a hair under it in floating point is the figure still)
        for (const k of Object.keys(least) as (keyof typeof least)[]) least[k] += 1e-6;
        // ink from ink: 8.1 or more round the edge (a mark of the top over a line of two to four), and
        // in the rows 5.9 between two digits of a row of five, more to the line
        expect(least.ink, what).toBeGreaterThanOrEqual(n <= 6 ? 8.1 : 5.9);
        // every corner mark stands above the line or below it by as much: none beside it, whatever its length
        expect(least.level, what).toBeGreaterThanOrEqual(n <= 6 ? 8.1 : 11.1);
        // a lit digit's frames: round the edge a corner mark's frame over the line's stands a third of a unit
        // clear, as it always has (the same digit lit in both); in the rows 3 from the next digit, as a kept cell's
        expect(least.frame, what).toBeGreaterThanOrEqual(n <= 6 ? 0.3 : 3);
        // and the corner marks inside the cell, frames and all
        expect(least.inside, what).toBeGreaterThanOrEqual(n <= 6 ? 2.2 : 4.3);
      }
    });

  it('draws seven or more exactly as a kept cell draws them where they stand: at its size, in its two rows, clear of the line by as much', () => {
    for (const corner of CORNERS.filter((c) => c.length >= 7)) {
      const all = boxes(corner, [4, 5, 6, 7], 0, false).filter((b) => b.kind === 'corner');
      expect(all).toHaveLength(corner.length);
      // every baseline one of the two rows', every digit the kept size
      for (const b of all) {
        expect([KEPT_TOP_Y, KEPT_BOTTOM_Y].some((y) => Math.abs(b.y1 - EM.down * KEPT_SIZE - y) < 1e-9)).toBe(true);
        expect(b.x1 - b.x0).toBeCloseTo(2 * EM.half * KEPT_SIZE, 9);
      }
    }
  });
});
