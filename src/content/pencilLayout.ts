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
 *   src/state/settings.ts keepCorners), each corner mark at its digit's own
 *   spot (keptSpot) and the centre marks a line under the middle row
 *   (keptLine), so while the cell holds both layers no corner mark moves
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
 * "Corner marks keep their place": a cell with both layers, as measured in
 * the browser (docs/pencil-marks.md). Each corner digit has one spot, by
 * digit, whatever else the cell holds: three rows, 1 2 3 along the top,
 * 4 5 6 across the middle, 7 8 9 along the bottom, in the 3×3 grid's
 * columns (candX). The centre marks are a line between the middle row and
 * the bottom one. 4 and 6 cannot stand beside the line, as the edge's
 * middle marks do: a line of five or more is wider than the room between
 * them. So the 5 sits between them, directly above the line, and the line
 * has the same room in every such cell. While a cell holds both layers, no
 * corner mark moves when a corner or centre mark comes or goes (the line
 * centres itself on what it holds, and is set smaller from six digits);
 * when a cell gains its first centre mark, or loses its last, its corner
 * marks move between the 3×3 grid and these spots.
 *
 * The corner marks are a good deal smaller than the line (KEPT_SIZE against
 * KEPT_LINE_SIZE), so a corner 5, 2 or 8 above or below a short line reads
 * as a corner mark and not as a second line of centre marks. Every box is
 * kept at least 3 apart from every other (a device pixel at the smallest
 * board), a corner mark's frame and a framed digit of the line included
 * (CentreLine, src/ui/Grid.tsx), in the widest digits the board's
 * typefaces draw (DejaVu Sans: 0.64 em across, 0.70 em bold, 0.75 em
 * tall); and the marks and their frames stay inside the dashed ring of a
 * cell with two candidates (8.75 in from the cell's edge)
 */

/** the size of a corner mark in its kept spot: under the edge's (21), so four rows fit, and well under the line's */
export const KEPT_SIZE = 15;
/** the kept spots' columns (a digit's centre, the 3×3 grid's) and rows (its baseline) */
export const KEPT_X: readonly number[] = [22, 50, 78];
export const KEPT_Y: readonly number[] = [22.7, 41.2, 87.7];

/** a corner digit's own spot, kept beside centre marks: its centre across and its baseline */
export const keptSpot = (digit: number): readonly [number, number] => [KEPT_X[(digit - 1) % 3], KEPT_Y[Math.floor((digit - 1) / 3)]];

/** the most a kept cell's line is set at, and the most it may span (6 to 94: clear of the cell's edge, framed digit's room and all) */
export const KEPT_LINE_SIZE = 20;
export const KEPT_LINE_WIDTH = 88;
/** the middle of the line's digits, between the middle row and the bottom one */
export const KEPT_LINE_MID = 58.7;

/**
 * The centre line of a kept cell, by how many digits it holds: its size,
 * the most that fits between the rows and, from six digits, the most whose
 * widest digits (0.66 em each) and a framed digit's room (3 either side)
 * span no more than KEPT_LINE_WIDTH; and its baseline, which keeps the
 * digits' middle where it is at every size
 */
export function keptLine(n: number): { size: number; y: number } {
  const size = Math.min(KEPT_LINE_SIZE, (KEPT_LINE_WIDTH - 6) / (0.66 * Math.max(n, 1)));
  return { size, y: KEPT_LINE_MID + 0.37 * size };
}

/**
 * How tall a lit mark's frame is in a kept cell, in em: from 0.81 above the
 * baseline to 0.12 below it. Digits have no descenders, so where the edge's
 * and the line's frames elsewhere keep 0.24 em below the baseline, a kept
 * cell's keep 0.12, which centres the digit in its frame and leaves the
 * rows the room to stand apart
 */
export const KEPT_FRAME_EM = 0.93;

/**
 * The frame round a lit corner mark of `size` at (x, y) in a kept cell:
 * 0.95 em across, as the edge's, and KEPT_FRAME_EM tall from 0.81 em above
 * the baseline
 */
export const markFrame = (x: number, y: number, size: number) => ({
  x: x - 0.475 * size,
  y: y - 0.81 * size,
  width: 0.95 * size,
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
