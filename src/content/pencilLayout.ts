// How a cell's own pencil marks are laid out: the one rule the app's board
// (src/ui/Grid.tsx renderMarks) and the picture of it a player shares
// (src/content/boardSvg.ts, given the marks by src/content/boardImage.ts)
// both draw by, in the board's units: a cell is 100, its 3×3 places on a
// 28-unit pitch (src/ui/boardLayout.ts candX, candY). A drawing in other
// units scales these.

/**
 * Where a player's corner marks stand ("Corner marks" in Settings,
 * src/state/settings.ts cornerStyle; the owner's call, 19 December 2026,
 * on a player's ask): one choice of three, for every cell with corner
 * marks that no hint marks:
 *
 * - 'grid' (3×3, the default and the owner's own): corner marks alone at
 *   their digit's place on the 3×3 grid; beside centre marks round the
 *   edge in digit order ('edge', then 'rows');
 * - 'cornersFirst' (Corners first, the usual convention): the corners
 *   first in digit order, then the middle of the top and of the bottom
 *   (PERIMETER; seven or more in two rows, rowSpot), with or without
 *   centre marks, so a corner mark is never in the middle and does not
 *   move when a centre mark comes or goes;
 * - 'twoRows' (Two rows): each digit at its own spot, 1 2 3 4 5 along the
 *   top and 6 7 8 9 along the bottom (keptSpot), with or without centre
 *   marks.
 *
 * A cell a hint marks draws both layers and the hint's digits on the 3×3
 * grid while the hint shows, whatever the choice.
 */
export type CornerStyle = 'grid' | 'cornersFirst' | 'twoRows';
export const CORNER_STYLES: readonly CornerStyle[] = ['grid', 'cornersFirst', 'twoRows'];

/**
 * How a cell's marks are drawn when no hint marks the cell (one that does
 * puts both layers and the hint's digits on the 3×3 grid). Chosen so
 * nothing ever overlaps:
 *
 * - 'grid': corner marks alone with the choice 3×3, each digit at its
 *   place on the 3×3 grid;
 * - 'line': up to four centre marks alone, a line in the middle, as a note reads;
 * - 'list': five or more centre marks alone, at their places on the 3×3,
 *   as a full list reads;
 * - 'edge': up to six corner marks round the edge (PERIMETER), beside
 *   centre marks (a line in the middle) with 3×3 or Corners first, or
 *   alone with Corners first;
 * - 'rows': seven or more corner marks where 'edge' would stand: round
 *   the edge still, in digit order, in two rows along the top and the
 *   bottom (rowSpot), and the centre line, if any, between them. A seventh
 *   and an eighth once stood at the middle of the sides, where a line of
 *   three digits or more runs, and a ninth was not drawn;
 * - 'kept': corner marks with the choice Two rows, alone or beside centre
 *   marks, in two rows, each at its digit's own spot (keptSpot): 1 2 3 4 5
 *   along the top, 6 7 8 9 along the bottom, and the centre marks the same
 *   line in the middle as in 'edge', so no corner mark ever moves when a
 *   corner or centre mark comes or goes.
 */
export type PencilLayout = 'none' | 'grid' | 'line' | 'list' | 'edge' | 'rows' | 'kept';

const count = (mask: number) => {
  let n = 0;
  for (let x = mask; x; x &= x - 1) n++;
  return n;
};

/** `style`: the player's choice of where corner marks stand (CornerStyle) */
export function pencilLayout(corner: number, center: number, style: CornerStyle = 'grid'): PencilLayout {
  if (corner && (center || style !== 'grid')) return style === 'twoRows' ? 'kept' : count(corner) <= PERIMETER.length ? 'edge' : 'rows';
  if (corner) return 'grid';
  if (center) return count(center) <= 4 ? 'line' : 'list';
  return 'none';
}

/** the size of a digit on the 3×3 grid */
export const GRID_SIZE = 23;

/** Perimeter slots for up to six corner marks when a cell ALSO holds
 *  centre marks, or always with the choice Corners first: the corners
 *  first, then the middle of the top and of the bottom, keeping the middle
 *  free for the centre line from side to side.
 *  Filled in digit order; each is a digit's centre across and its
 *  baseline. Seven or more stand in two rows (rowSpot, below): the middle
 *  of the left and of the right side, where a seventh and an eighth
 *  stood, is where the line runs */
export const PERIMETER: readonly (readonly [number, number])[] = [
  [21, 30], // top-left
  [79, 30], // top-right
  [21, 92], // bottom-left
  [79, 92], // bottom-right
  [50, 30], // top-middle
  [50, 92] // bottom-middle
];

/** the size of a corner mark round the edge */
export const EDGE_SIZE = 21;

/** a line of up to four centre marks, alone or beside corner marks: its size and its baseline */
export const LINE_SIZE = 26;
export const LINE_Y = 58;

/** five or more centre marks beside corner marks: a smaller line, so it fits between them, and its baseline */
export const longLineSize = (n: number) => Math.min(22, 118 / n + 4);
export const LONG_LINE_Y = 57;

/*
 * Two rows (once "Corner marks keep their place", for a cell with both
 * layers alone; since 19 December 2026 for every cell with corner marks),
 * as the owner chose it on 14 December 2026 and as measured in the browser
 * (docs/pencil-marks.md). The corner marks stand in two rows, each digit at
 * one spot of its own whatever else the cell holds: 1 2 3 4 5 along the
 * top, 6 7 8 9 along the bottom. The centre marks are the line in the
 * middle exactly as with the setting off (LINE_SIZE at LINE_Y up to four
 * digits, longLineSize at LONG_LINE_Y above), and the rows stand clear
 * above and below it, so the line has the cell's whole width in every such
 * cell. No corner mark moves when a corner or centre mark comes or goes:
 * a cell of corner marks alone draws them at the same spots (until 19
 * December 2026 they moved to these spots from the 3×3 grid when the cell
 * gained its first centre mark).
 *
 * The first layout (10 December 2026) was a small 3×3 keypad, the marks at
 * 15 and the line shrunk to 20: a player found it too small, and hard to
 * tell from centre marks. These are close to the edge's size (EDGE_SIZE),
 * the most that fits five across with a lit digit's frame: in the widest
 * digits the board's typefaces draw (DejaVu Sans bold, its ink up to 0.62
 * em across), a frame (markFrame) is 3.2 clear of the next digit's ink and
 * 1.5 of its own digit's sides at KEPT_SIZE; one size up it would be 2.4
 * and 1.6, at the edge's size 1.7 from the next digit, and on the smallest
 * board (0.31 device pixels to the unit) a pixel is 3.2
 */

/** the size of a corner mark in its kept spot: the most that fits five across with a lit digit's frame (the edge's is 21) */
export const KEPT_SIZE = 19;
/** the top row: the digits 1 to 5, each one's centre across, and the row's baseline */
export const KEPT_TOP_X: readonly number[] = [14, 32, 50, 68, 86];
export const KEPT_TOP_Y = 27;
/** the bottom row: the digits 6 to 9, likewise */
export const KEPT_BOTTOM_X: readonly number[] = [15, 38.5, 61.5, 85];
export const KEPT_BOTTOM_Y = 93;

/** a corner digit's own spot in Two rows: its centre across and its baseline */
export const keptSpot = (digit: number): readonly [number, number] =>
  digit <= 5 ? [KEPT_TOP_X[digit - 1], KEPT_TOP_Y] : [KEPT_BOTTOM_X[digit - 6], KEPT_BOTTOM_Y];

/*
 * Seven, eight or nine corner marks where 'edge' would stand (3×3 beside
 * centre marks, or Corners first): round the edge in digit order as fewer are,
 * in the two rows a kept cell has, at its size and with its frames, so the
 * line, if any, has the cell's whole width here too and all that is measured of a
 * kept cell holds (tests/pencilLayout.test.ts). The top row takes the
 * first four (of nine, five), the bottom row the rest, each row spread
 * from side to side: four across stand where the kept bottom row's four
 * do, five where the kept top row's do, and three at its ends and its
 * middle. Nine are a kept cell's nine exactly.
 */
/** three across: the ends of a row of four, and the middle */
export const ROW_OF_THREE_X: readonly number[] = [KEPT_BOTTOM_X[0], 50, KEPT_BOTTOM_X[3]];
const ROW_X: Record<number, readonly number[]> = { 3: ROW_OF_THREE_X, 4: KEPT_BOTTOM_X, 5: KEPT_TOP_X };

/** how many of `n` corner marks (seven to nine) the top row takes */
export const rowsTop = (n: number) => Math.ceil(n / 2);

/** where the `k`-th (from 0) of a cell's `n` corner marks stands in its two rows, in digit order: its centre across and its baseline */
export function rowSpot(k: number, n: number): readonly [number, number] {
  const top = rowsTop(n);
  return k < top ? [ROW_X[top][k], KEPT_TOP_Y] : [ROW_X[n - top][k - top], KEPT_BOTTOM_Y];
}

/** whether a layout draws the corner marks in two rows, above and below the line: a kept cell's, or seven or more in order */
export const inRows = (layout: PencilLayout): layout is 'kept' | 'rows' => layout === 'kept' || layout === 'rows';

/**
 * How tall a lit corner mark's frame is in a kept cell, and how far above
 * the baseline it starts, in em: from 0.83 above to 0.10 below. Digits
 * have no descenders (their ink is 0.745 em tall at the most), so where
 * the edge's frames keep 0.24 em below the baseline, a kept cell's keep
 * 0.10: the digit stands in the middle of its frame, and the bottom row's
 * frame stays inside the cell
 */
export const KEPT_FRAME_EM = 0.93;
export const KEPT_FRAME_UP = 0.83;

/**
 * How wide that frame is, in em: closer about its digit than the edge's
 * (0.95), so that with five across it stands twice as far from the next
 * digit as from its own, and a lit digit is plainly the one framed
 */
export const KEPT_FRAME_WIDTH = 0.86;

/**
 * The frame round a lit corner mark of `size` at (x, y) in a kept cell:
 * KEPT_FRAME_WIDTH across and KEPT_FRAME_EM tall, from KEPT_FRAME_UP above
 * the baseline
 */
export const markFrame = (x: number, y: number, size: number) => ({
  x: x - (KEPT_FRAME_WIDTH / 2) * size,
  y: y - KEPT_FRAME_UP * size,
  width: KEPT_FRAME_WIDTH * size,
  height: KEPT_FRAME_EM * size
});

/*
 * A kept cell ringed for its two candidates ("Highlight cells with two
 * candidates"; the pair is its centre line). The ring's own round, 7 in
 * from the cell's sides, runs through both rows: the 1, the 5 and the 6
 * stood on its corners, the bottom row in its dashes, and a lit 9's frame
 * across it. So a kept cell wears the ring's two sides alone, each a
 * bracket round the line, between the rows: down the ring's own side (7
 * in, the same stroke and dashes, the pair's two colours as ever) from
 * KEPT_RING_TOP to KEPT_RING_BOTTOM, its ends turned in by KEPT_RING_TURN.
 * Its stroke (3.5) stays 4.5 clear of a lit digit's frame in either row,
 * 6.9 of the rows' ink, and 14 of the line, lit digit and all
 * (tests/keepCorners.test.ts); the dashes are set so that one stands on
 * each turn and one on the straight, the same top and bottom.
 */
export const KEPT_RING_TOP = 36;
export const KEPT_RING_BOTTOM = 70;
export const KEPT_RING_TURN = 6;
/** the ring's own: how far in from the cell's side it runs, its stroke, and its dashes */
export const RING_INSET = 7;
export const RING_STROKE = 3.5;
export const RING_DASH = [8, 6] as const;
/** the length of one side's path: two quarter turns and the straight between them */
const KEPT_RING_LENGTH = Math.PI * KEPT_RING_TURN + (KEPT_RING_BOTTOM - KEPT_RING_TOP - 2 * KEPT_RING_TURN);
/** where in its dashes a side starts, so that three dashes stand evenly on it, as far from one end as from the other */
export const KEPT_RING_DASH_OFFSET =
  Math.round((RING_DASH[0] + RING_DASH[1] - (KEPT_RING_LENGTH - (3 * RING_DASH[0] + 2 * RING_DASH[1])) / 2) * 100) / 100;

/** one side of a kept cell's ring, as an SVG path in a cell whose top left is (x, y): the left, or the right */
export function keptRingSide(x: number, y: number, right: boolean): string {
  const r = KEPT_RING_TURN;
  const [side, end, sweep] = right ? [100 - RING_INSET, 100 - RING_INSET - r, 1] : [RING_INSET, RING_INSET + r, 0];
  return `M ${x + end} ${y + KEPT_RING_TOP} A ${r} ${r} 0 0 ${sweep} ${x + side} ${y + KEPT_RING_TOP + r} V ${y + KEPT_RING_BOTTOM - r} A ${r} ${r} 0 0 ${sweep} ${x + end} ${y + KEPT_RING_BOTTOM}`;
}

/**
 * Whether a cell shows a digit at its place on the 3×3 grid, which a hint's
 * heads, start dots and walk numbers keep off (src/content/hintGeometry.ts):
 * with auto candidates on (`auto`, the cell's candidates), or in a cell the
 * hint marks (`marks`, which stays on the 3×3 through the walk), its
 * candidates and the digits the hint marks; otherwise the player's own
 * marks as they are laid out above (`style`, the player's CornerStyle):
 * corner marks alone with 3×3, or five or more centre marks, at their
 * places; a centre line, or corner marks round the edge or in two rows,
 * with or without a centre line, run through the cell's places, so every
 * place there counts as taken
 */
export function digitShown(
  c: { value: number; corner: number; center: number },
  digit: number,
  auto: number | null,
  marks?: { has(digit: number): boolean },
  style: CornerStyle = 'grid'
): boolean {
  if (c.value) return false;
  const b = 1 << (digit - 1);
  if (auto !== null || marks) return !!marks?.has(digit) || ((auto ?? c.corner | c.center) & b) !== 0;
  if (c.corner && !c.center && style === 'grid') return (c.corner & b) !== 0;
  if (!c.corner && c.center) return count(c.center) >= 5 ? (c.center & b) !== 0 : true;
  return !!(c.corner || c.center);
}
