// The dial of New game's "Aim for a rating" as numbers alone
// (docs/new-game.md): one rating scale from the lowest rating measured to
// 4000 and above, where a rating stands on it, which ratings a level
// allows, and the curves of the chart behind the ⓘ. Kept apart from
// React, as dial.ts is, so the scale, the stretches and the clamp are
// tested without a browser.
//
// The scale is logarithmic. The ratings crowd at the low end: of 100,000
// generated puzzles half are rated 382 or less and three quarters 668 or
// less (scripts/measure-ratings.ts, src/content/ratingSpread.json). On a
// linear scale from 180 to 4000 those are the first 5% and 13% of the
// dial, and Easy's whole stretch 8% of it; on a square-root scale 12% and
// 25%, Easy 16%. On the logarithmic scale half the puzzles have the first
// quarter of the dial and three quarters of them 42% of it, and each
// level's stretch is between a quarter and two fifths of the dial (Easy
// 30%, Medium 36%, Hard 43%, Unfair 35%, Extreme 26%), so a level chosen
// always lights a stretch wide enough to drag in. The price is the far
// end: ten points are 2.8 degrees at 200 and a sixth of a degree at 3500,
// where the number field and the keys set the tens.
import { Level, LEVELS } from '../engine/ratings';
import { AIM_STEP, AIM_TOP } from '../engine/aim';
import { SPREAD, RatingSpread, stretchOf, lowestMeasured } from '../content/ratingSpread';
import type { Translator } from '../content/i18n';

/** where the scale starts: the lowest rating measured in any level, in tens */
export const AIM_LOW = lowestMeasured();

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
 * their figures never touch on a phone's dial. The last is the scale's
 * end, shown as "4000+".
 */
export const AIM_TICKS: { rating: number; label: boolean }[] = [
  { rating: 200, label: true },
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

/**
 * The dial's geometry, in the SVG's own units (its viewBox is 300 by
 * 164): the centre, the track's radius and its band, the needle's reach,
 * the knob on the track that is dragged, the hub, and how far out the
 * ticks' figures stand. In the family of the top bar's gauge (dial.ts,
 * DIAL), three times its size.
 */
export const AIM_DIAL = {
  width: 300,
  height: 164,
  cx: 150,
  cy: 146,
  r: 106,
  band: 14,
  needle: 92,
  knob: 10,
  hub: 7,
  labels: 127,
  /** half the width of the ring a finger may take hold of, around the track */
  grip: 26
} as const;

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
  const { width, height, cx, r, grip } = AIM_DIAL;
  const pts: [number, number][] = [];
  const foot = height;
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
