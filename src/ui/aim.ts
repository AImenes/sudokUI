// The dial of New game's "Aim for a rating" as numbers alone
// (docs/new-game.md): two rating scales. One for sudokUI, from 500
// to 3000 and above. One for HoDoKu, from where the lowest level's
// stretch opens to 4000 and above, where a rating stands on it, which
// ratings a level allows, and the curves of the chart behind the ⓘ. Kept
// apart from React, as dial.ts is, so the scale, the stretches and the
// clamp are tested without a browser.
//
// HoDoKu's scale is logarithmic. The ratings crowd at the low end: of 100,000
// generated puzzles half are rated 382 or less and three quarters 668 or
// less (scripts/measure-ratings.ts, src/content/ratingSpread.json). On a
// linear scale from 200 to 4000 those are the first 5% and 12% of the
// dial, and Easy's whole stretch 8% of it; on a square-root scale 11% and
// 24%, Easy 17%. On the logarithmic scale half the puzzles have the first
// fifth of the dial and three quarters of them two fifths of it, and each
// level's stretch is between a quarter and nine twentieths of the dial
// (Easy 31%, Medium 37%, Hard 44%, Unfair 29%, Extreme 27%), so a level
// chosen always lights a stretch wide enough to drag in. The price is the
// far end: ten points are 2.9 degrees at 200 and a sixth of a degree at
// 3500, where the number field and the keys set the tens (and where the
// search takes a wider window: src/engine/aim.ts, aimWithin).
import { Level, LEVELS } from '../engine/ratings';
import { AIM_STEP, AIM_TOP } from '../engine/aim';
import { SHOWN_UP_TO, STEP } from '../sudokuiRating/parameters';
import { SPREAD, RatingSpread, stretchOf, scaleStart } from '../content/ratingSpread';
import type { Translator } from '../content/i18n';

/** where the scale starts: where the lowest level's stretch opens (Easy's, at 200), so no aim on it is out of a search's reach */
export const AIM_LOW = scaleStart();

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/**
 * A rating's place on the scale, 0 at its start and 1 at its end:
 * logarithmic. A rating under the start stands at the start, one above
 * the end (4000 means "4000 or above") at the end.
 */
export function aimPlace(rating: number): number {
  return Math.log(clamp(rating, AIM_LOW, AIM_TOP) / AIM_LOW) / Math.log(AIM_TOP / AIM_LOW);
}

/** the rating at a place on the scale, to the nearest ten */
export function ratingAtPlace(place: number): number {
  const exact = AIM_LOW * Math.pow(AIM_TOP / AIM_LOW, clamp(place, 0, 1));
  return Math.round(exact / AIM_STEP) * AIM_STEP;
}

/** the needle's angle for a rating: 0 at the dial's left end, 180 at its right */
export const aimAngle = (rating: number): number => 180 * aimPlace(rating);

/**
 * The scale's ticks: round ratings, the named ones (`label`) spaced so
 * their figures never touch on a phone's dial. The first is the scale's
 * start and the last its end, shown as "4000+": the two ends of the track
 * are their marks, and their figures stand under them.
 */
export const AIM_TICKS: { rating: number; label: boolean }[] = [
  { rating: AIM_LOW, label: true },
  { rating: 300, label: true },
  { rating: 400, label: false },
  { rating: 500, label: true },
  { rating: 600, label: false },
  { rating: 700, label: false },
  { rating: 800, label: false },
  { rating: 900, label: false },
  { rating: 1000, label: true },
  { rating: 1500, label: false },
  { rating: 2000, label: true },
  { rating: 3000, label: false },
  { rating: AIM_TOP, label: true }
];

/** a rating as the dial writes it: the scale's end stands for all above it */
export const figure = (rating: number): string => (rating >= AIM_TOP ? `${AIM_TOP}+` : String(rating));

/** a rating read out: "4000 or above" at the scale's end */
export const spoken = (t: Translator, rating: number): string => (rating >= AIM_TOP ? t('{n} or above', { n: AIM_TOP }) : String(rating));

/** the ratings an aim may take, both ends included: a level's allowed stretch, or the whole scale with no level chosen */
export function aimRange(level: Level | null, spread: RatingSpread = SPREAD): [number, number] {
  return level ? stretchOf(level, spread) : [AIM_LOW, AIM_TOP];
}

/**
 * A rating as an aim may hold it: in tens, inside what the level allows,
 * brought to the nearest end where it lies outside. What is no number is
 * the low end.
 */
export function clampAim(rating: number, level: Level | null): number {
  const [lo, hi] = aimRange(level);
  if (!Number.isFinite(rating)) return lo;
  return clamp(Math.round(rating / AIM_STEP) * AIM_STEP, lo, hi);
}

/** the rating the dial's pointer names at an angle, held inside what the level allows */
export const aimAtAngle = (deg: number, level: Level | null): number => clampAim(ratingAtPlace(deg / 180), level);

// The sudokUI number is already logarithmic in estimated work.
// Five equal 500-point intervals, independent of the level.
const EFFORT_LOW = 500;
const EFFORT_SPAN = SHOWN_UP_TO - EFFORT_LOW;
const effortTicks = Array.from({ length: 1 + EFFORT_SPAN / 100 }, (_, i) => ({ rating: EFFORT_LOW + i * 100, label: i % 5 === 0 }));
const roundEffort = (n: number) => Number.isFinite(n) ? clamp(Math.round(n / STEP) * STEP, EFFORT_LOW, SHOWN_UP_TO) : EFFORT_LOW;

export const effortScale = {
  lo: EFFORT_LOW,
  hi: SHOWN_UP_TO,
  top: SHOWN_UP_TO,
  step: STEP,
  ticks: effortTicks,
  angle: (n: number) => (180 * (clamp(n, EFFORT_LOW, SHOWN_UP_TO) - EFFORT_LOW)) / EFFORT_SPAN,
  at: (deg: number) => roundEffort(EFFORT_LOW + (deg * EFFORT_SPAN) / 180),
  clamp: roundEffort,
  figure: (n: number) => n >= SHOWN_UP_TO ? `${SHOWN_UP_TO}+` : String(n)
};

/** The range printed beneath the number is exactly what starts at once.
 * The last tick asks for the whole open-ended band, and only that band. */
export function effortWindow(target: number) {
  if (target === SHOWN_UP_TO) return { from: SHOWN_UP_TO, to: Infinity };
  return { from: Math.max(target - 20, EFFORT_LOW), to: Math.min(target + 20, SHOWN_UP_TO - STEP) };
}

/** There is no higher challenge once the player has reached the ceiling. */
export function stretchTarget(number: number | null, waiting: number): number | null {
  return number === null || waiting || number >= SHOWN_UP_TO ? null : roundEffort(number + 150);
}

export function hodokuScale(level: Level | null) {
  const [lo, hi] = aimRange(level);
  return {
    lo, hi, top: AIM_TOP, step: AIM_STEP, ticks: AIM_TICKS,
    angle: aimAngle, at: (deg: number) => aimAtAngle(deg, level),
    clamp: (n: number) => clampAim(n, level), figure
  };
}

/**
 * The dial's geometry, in the SVG's own units (its viewBox is 300 by
 * 180): the centre, the track's radius and its band, the needle's reach,
 * the knob on the track that is dragged, the hub, how far the ticks reach
 * out of the track, and how far from the track every figure stands. In
 * the family of the top bar's gauge (dial.ts, DIAL), three times its size.
 */
export const AIM_DIAL = {
  width: 300,
  // At high zoom the two end labels use a larger font (styles.css).
  height: 180,
  cx: 150,
  cy: 146,
  r: 106,
  band: 14,
  needle: 92,
  knob: 10,
  hub: 7,
  /** a tick starts this far out of the track and is this long, a named one longer */
  tick: { gap: 2, short: 3, long: 6 },
  /** from the track's edge to the nearest point of a figure: clear of the ticks, and of the knob at an end */
  figures: 14,
  /** half the width of the ring a finger may take hold of, around the track */
  grip: 26,
  /** how far under the hub's line the ring reaches, at the two ends */
  foot: 18
} as const;

/**
 * Where a tick's figure stands. All of them one distance from the track
 * (AIM_DIAL.figures), whatever the typeface: a figure beside the track is
 * held by the corner nearest the hub (its baseline's end, or its middle
 * at the top of the dial), and the figures of the scale's two ends hang
 * under the ends of the track, the same way both, as mirror images.
 */
export function figurePlace(rating: number, angle = aimAngle): { x: number; y: number; anchor: 'start' | 'middle' | 'end'; hang: boolean } {
  const { cx, cy, r, band, figures } = AIM_DIAL;
  const deg = angle(rating);
  if (deg <= 0 || deg >= 180) return { x: deg >= 180 ? cx + r : cx - r, y: cy + figures, anchor: 'middle', hang: true };
  const [x, y] = aimPoint(deg, r + band / 2 + figures);
  const side = (x - cx) / (r + band / 2 + figures);
  return { x, y, anchor: side < -0.3 ? 'end' : side > 0.3 ? 'start' : 'middle', hang: false };
}

/** a point of the dial at an angle and a radius, in the SVG's units */
export function aimPoint(deg: number, r: number = AIM_DIAL.r): [number, number] {
  const t = Math.PI - (deg * Math.PI) / 180;
  return [AIM_DIAL.cx + r * Math.cos(t), AIM_DIAL.cy - r * Math.sin(t)];
}

/**
 * The angle of the dial a point of the screen names, 0 to 180: the
 * direction from the hub, whatever the distance. Under the hub's line the
 * nearer end.
 */
export function angleOfPoint(x: number, y: number, box: { left: number; top: number; width: number }): number {
  const scale = box.width / AIM_DIAL.width;
  const dx = x - (box.left + AIM_DIAL.cx * scale);
  const dy = box.top + AIM_DIAL.cy * scale - y;
  if (dy <= 0) return dx < 0 ? 0 : 180;
  return 180 - (Math.atan2(dy, dx) * 180) / Math.PI;
}

/**
 * The ring a pointer may take hold of, as a clip path in per cent of the
 * dial's box: the track with a finger's room either side, from end to end
 * and a little under the ends, where the knob stands at the lowest and
 * the highest rating. Inside the ring and outside it a touch is the
 * dialog's, to scroll with.
 */
export function gripPath(): string {
  const { width, height, cx, cy, r, grip } = AIM_DIAL;
  const pts: [number, number][] = [];
  const foot = cy + AIM_DIAL.foot;
  pts.push([cx - r - grip, foot]);
  for (let deg = 0; deg <= 180; deg += 10) pts.push(aimPoint(deg, r + grip));
  pts.push([cx + r + grip, foot], [cx + r - grip, foot]);
  for (let deg = 180; deg >= 0; deg -= 10) pts.push(aimPoint(deg, r - grip));
  pts.push([cx - r + grip, foot]);
  const pc = (v: number, of: number) => `${clamp((100 * v) / of, 0, 100).toFixed(2)}%`;
  return `polygon(${pts.map(([x, y]) => `${pc(x, width)} ${pc(y, height)}`).join(', ')})`;
}

// ---- the chart behind the ⓘ ----

/** the slices of the scale a level's curve is drawn in */
export const CURVE_SLICES = 72;

/**
 * A level's measured spread as a curve on the dial's own scale: the share
 * of the level's puzzles in each of CURVE_SLICES equal slices of the
 * scale, smoothed a little, as heights from 0 to 1 (1 at the level's
 * peak). Each bin of the histogram is spread evenly over the slices it
 * covers. The ratings above the scale's end are not drawn: the curve of a
 * level that has them (Extreme) runs out at the right edge as high as it
 * stands there, not down to nothing.
 */
export function spreadCurve(level: Level, spread: RatingSpread = SPREAD): number[] {
  const { from, counts } = spread.levels[level];
  const slices = new Array<number>(CURVE_SLICES).fill(0);
  counts.forEach((n, i) => {
    if (!n || from + i * spread.bin >= AIM_TOP) return;
    const a = aimPlace(from + i * spread.bin) * CURVE_SLICES;
    const b = aimPlace(from + (i + 1) * spread.bin) * CURVE_SLICES;
    if (b - a < 1e-9) {
      slices[Math.min(CURVE_SLICES - 1, Math.floor(a))] += n;
      return;
    }
    for (let s = Math.floor(a); s < Math.min(CURVE_SLICES, Math.ceil(b)); s++) {
      slices[s] += (n * (Math.min(b, s + 1) - Math.max(a, s))) / (b - a);
    }
  });
  // one pass of a 1-2-1 kernel: the bins' steps, not the curve's shape, are smoothed away
  const smooth = slices.map((v, i) => ((slices[i - 1] ?? v) + 2 * v + (slices[i + 1] ?? v)) / 4);
  const top = Math.max(...smooth);
  return smooth.map((v) => v / top);
}

/** the levels whose allowed stretch holds a rating */
export const levelsAt = (rating: number): Level[] => LEVELS.filter((l) => stretchOf(l)[0] <= rating && rating <= stretchOf(l)[1]);
