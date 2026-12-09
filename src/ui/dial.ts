// The rating gauge's dial as numbers alone: HoDoKu's five levels as five
// arcs of a half circle, Easy on the left, and where the needle stands for
// a level and a score. The top bar's speedometer (RatingGauge.tsx), the
// picture of it for a video's thumbnail (gaugeImage.ts) and the rating
// page's gauge (src/ratePage/ratePage.ts) all draw this one dial. Kept
// apart from React, so the rating page can draw it without the app.
import { LEVELS, LEVEL_MAX_SCORE, Level } from '../engine/ratings';

/** where Extreme's arc ends on the dial; a higher rating stands at its end */
export const DIAL_TOP = 4000;
/** degrees per level, of the half circle */
export const SEG = 180 / LEVELS.length;
/** degrees of gap between two arcs */
export const GAP = 3;
/** how far the needle trembles either way, in degrees */
export const TREMOR = 2;

/**
 * The needle's angle for a level and a score: 0 at the dial's left end,
 * 180 at its right. It falls inside the level's arc by the score's place
 * in the level's range; a rating below the range (a level set by a
 * technique, not by the score) stands at the arc's start, one above it
 * (Extreme past DIAL_TOP) at its end, and anything that is no number at
 * the start. Kept a tremor's width inside both ends.
 */
export function dialAngle(level: Level, score: number): number {
  const i = Math.max(0, LEVELS.indexOf(level));
  const lo = i === 0 ? 0 : LEVEL_MAX_SCORE[LEVELS[i - 1]];
  const hi = i === LEVELS.length - 1 ? DIAL_TOP : LEVEL_MAX_SCORE[LEVELS[i]];
  const raw = (score - lo) / (hi - lo);
  const frac = Number.isNaN(raw) ? 0 : Math.min(1, Math.max(0, raw));
  const [start, end] = arcRange(i);
  return start + frac * (end - start);
}

/** the angles the needle may take inside a level's arc, tremor included */
export function arcRange(i: number): [number, number] {
  return [i * SEG + GAP / 2 + TREMOR, (i + 1) * SEG - GAP / 2 - TREMOR];
}

/**
 * The dial's geometry, in the SVG's own units (its viewBox is 100 by 56):
 * the centre, the arcs' radius and the width of their band, the needle's
 * length and width, and the hub's radius. The picture of the gauge for a
 * video's thumbnail (gaugeImage.ts) draws the same dial, scaled.
 */
export const DIAL = {
  cx: 50,
  cy: 50,
  r: 40,
  band: 10,
  /** the needle's length: the arcs' band starts at r - 5, the needle's round tip ends short of it */
  needle: 32,
  needleWidth: 4,
  hub: 5
} as const;
