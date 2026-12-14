// How a cell's own pencil marks are laid out: the one rule the app's board
// (src/ui/Grid.tsx renderMarks) and the picture of it a player shares
// (src/content/boardSvg.ts, given the marks by src/content/boardImage.ts)
// both draw by, in the board's units: a cell is 100, its 3×3 places on a
// 28-unit pitch (src/ui/boardLayout.ts candX, candY). A drawing in other
// units scales these.

/**
 * How a cell's marks are drawn when no hint marks the cell (one that does
 * puts both layers and the hint's digits on the 3×3 grid). Chosen so
 * nothing ever overlaps:
 *
 * - 'grid': corner marks alone, each digit at its place on the 3×3 grid;
 * - 'line': up to four centre marks alone, a line in the middle, as a note reads;
 * - 'list': five or more centre marks alone, at their places on the 3×3,
 *   as a full list reads;
 * - 'edge': both layers, the corner marks round the edge (PERIMETER) and
 *   the centre marks a line in the middle;
 * - 'kept': both layers with "Corner marks keep their place" on (Settings,
 *   src/state/settings.ts keepCorners), the corner marks in two rows, each
 *   at its digit's own spot (keptSpot): 1 2 3 4 5 along the top, 6 7 8 9
 *   along the bottom, and the centre marks the same line in the middle as
 *   in 'edge', so while the cell holds both layers no corner mark moves
 *   when a corner or centre mark comes or goes.
 */
export type PencilLayout = 'none' | 'grid' | 'line' | 'list' | 'edge' | 'kept';

const count = (mask: number) => {
  let n = 0;
  for (let x = mask; x; x &= x - 1) n++;
  return n;
};

/** `keep`: the player's "Corner marks keep their place", which changes only a cell with both layers */
export function pencilLayout(corner: number, center: number, keep = false): PencilLayout {
  if (corner && center) return keep ? 'kept' : 'edge';
  if (corner) return 'grid';
  if (center) return count(center) <= 4 ? 'line' : 'list';
  return 'none';
}

/** the size of a digit on the 3×3 grid */
export const GRID_SIZE = 23;

/** Perimeter slots for corner marks when a cell ALSO holds centre marks —
 *  the classic SudokuPad arrangement, keeping the middle free for the
 *  centre line. Filled in digit order; each is a digit's centre across and
 *  its baseline. */
export const PERIMETER: readonly (readonly [number, number])[] = [
  [21, 30], // top-left
  [79, 30], // top-right
  [21, 92], // bottom-left
  [79, 92], // bottom-right
  [50, 30], // top-middle
  [50, 92], // bottom-middle
  [21, 62], // left-middle
  [79, 62] // right-middle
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
 * "Corner marks keep their place": a cell with both layers, as the owner
 * chose it on 14 December 2026 and as measured in the browser
 * (docs/pencil-marks.md). The corner marks stand in two rows, each digit at
 * one spot of its own whatever else the cell holds: 1 2 3 4 5 along the
 * top, 6 7 8 9 along the bottom. The centre marks are the line in the
 * middle exactly as with the setting off (LINE_SIZE at LINE_Y up to four
 * digits, longLineSize at LONG_LINE_Y above), and the rows stand clear
 * above and below it, so the line has the cell's whole width in every such
 * cell. While a cell holds both layers, no corner mark moves when a corner
 * or centre mark comes or goes; when a cell gains its first centre mark,
 * or loses its last, its corner marks move between the 3×3 grid and these
 * spots.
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

/** a corner digit's own spot, kept beside centre marks: its centre across and its baseline */
export const keptSpot = (digit: number): readonly [number, number] =>
  digit <= 5 ? [KEPT_TOP_X[digit - 1], KEPT_TOP_Y] : [KEPT_BOTTOM_X[digit - 6], KEPT_BOTTOM_Y];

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

/**
 * Whether a cell shows a digit at its place on the 3×3 grid, which a hint's
 * heads, start dots and walk numbers keep off (src/content/hintGeometry.ts):
 * with auto candidates on (`auto`, the cell's candidates), or in a cell the
 * hint marks (`marks`, which stays on the 3×3 through the walk), its
 * candidates and the digits the hint marks; otherwise the player's own
 * marks as they are laid out above: corner marks alone, or five or more
 * centre marks, at their places; a centre line, or corner marks round the
 * edge with a centre line, runs through the cell, so every place there
 * counts as taken
 */
export function digitShown(
  c: { value: number; corner: number; center: number },
  digit: number,
  auto: number | null,
  marks?: { has(digit: number): boolean }
): boolean {
  if (c.value) return false;
  const b = 1 << (digit - 1);
  if (auto !== null || marks) return !!marks?.has(digit) || ((auto ?? c.corner | c.center) & b) !== 0;
  if (c.corner && !c.center) return (c.corner & b) !== 0;
  if (!c.corner && c.center) return count(c.center) >= 5 ? (c.center & b) !== 0 : true;
  return !!(c.corner || c.center);
}
