/**
 * The dial of New game's "Aim for a rating" as numbers (src/ui/aim.ts,
 * docs/new-game.md): the scale, logarithmic from where the lowest
 * level's stretch opens to 4000 and above, and where its figures stand;
 * the stretch of ratings each level allows;
 * the clamp that keeps the needle, the number field and the keys inside
 * it, so no impossible combination can be asked for; where a pointer's
 * place on the screen puts the needle; and the curves of the chart behind
 * the ⓘ, drawn from the measured spread.
 */
import { describe, it, expect } from 'vitest';
import {
  AIM_LOW,
  AIM_TICKS,
  AIM_DIAL,
  CURVE_SLICES,
  aimPlace,
  ratingAtPlace,
  aimAngle,
  effortScale,
  effortWindow,
  stretchTarget,
  aimRange,
  clampAim,
  aimAtAngle,
  aimPoint,
  angleOfPoint,
  gripPath,
  figurePlace,
  spreadCurve,
  levelsAt
} from '../src/ui/aim';
import { AIM_STEP, AIM_TOP } from '../src/engine/aim';
import { SPREAD, stretchOf, scaleStart } from '../src/content/ratingSpread';
import { LEVELS, Level } from '../src/engine/ratings';

describe('the sudokUI scale', () => {
  it('every ten has a place, evenly spaced, with one tick for 3000 or more', () => {
    const { ticks, angle, at, figure, clamp } = effortScale;
    expect(ticks.filter((t) => t.label).map((t) => figure(t.rating))).toEqual(['500', '1000', '1500', '2000', '2500', '3000+']);
    expect([angle(500), angle(1750), angle(3000)]).toEqual([0, 90, 180]);
    for (let r = 500; r <= 3000; r += 10) expect(at(angle(r))).toBe(r);
    expect([100, 1344, 1345, 2349, 3100, NaN].map(clamp)).toEqual([500, 1340, 1350, 2350, 3000, 500]);
    expect(figure(4500)).toBe('3000+');
  });

  it('the open end stands alone, even one step from it', () => {
    expect(effortWindow(500)).toEqual({ from: 500, to: 520 });
    expect(effortWindow(1500)).toEqual({ from: 1480, to: 1520 });
    expect(effortWindow(2990)).toEqual({ from: 2970, to: 2990 });
    expect(effortWindow(3000)).toEqual({ from: 3000, to: Infinity });
  });

  it('a challenge starts from the settled personal number, only while there is room above it', () => {
    expect(stretchTarget(null, 0)).toBeNull();
    expect(stretchTarget(1400, 1)).toBeNull();
    expect(stretchTarget(3000, 0)).toBeNull();
    expect(stretchTarget(300, 0)).toBe(500);
    expect(stretchTarget(1400, 0)).toBe(1550);
    expect(stretchTarget(2950, 0)).toBe(3000);
  });
});

describe('the scale', () => {
  it('runs from where the lowest level’s stretch opens to 4000, which stands for all above it', () => {
    expect(AIM_LOW).toBe(scaleStart());
    expect(AIM_LOW).toBe(200);
    expect(AIM_LOW % AIM_STEP).toBe(0);
    expect(aimPlace(AIM_LOW)).toBe(0);
    expect(aimPlace(AIM_TOP)).toBe(1);
    expect(aimPlace(AIM_LOW - 50)).toBe(0);
    expect(aimPlace(9000)).toBe(1);
    expect(aimAngle(AIM_LOW)).toBe(0);
    expect(aimAngle(AIM_TOP)).toBe(180);
  });

  it('is logarithmic: a rating twice another is as far along wherever it lies, so the crowded low ratings have room', () => {
    const step = (from: number) => aimPlace(2 * from) - aimPlace(from);
    expect(step(200)).toBeCloseTo(step(400), 10);
    expect(step(400)).toBeCloseTo(step(1900), 10);
    let last = -1;
    for (let r = AIM_LOW; r <= AIM_TOP; r += AIM_STEP) {
      expect(aimPlace(r)).toBeGreaterThan(last);
      last = aimPlace(r);
    }
    // half the dial is under 850, Hard's median: on a linear scale it would be under 2090
    expect(aimPlace(850)).toBeCloseTo(0.5, 1);
    // every level's stretch has a fifth of the dial or more to be dragged in
    for (const level of LEVELS) {
      const [lo, hi] = stretchOf(level);
      expect(aimPlace(hi) - aimPlace(lo), level).toBeGreaterThan(0.2);
    }
  });

  it('gives back every ten it places', () => {
    for (let r = AIM_LOW; r <= AIM_TOP; r += AIM_STEP) expect(ratingAtPlace(aimPlace(r))).toBe(r);
    expect(ratingAtPlace(-1)).toBe(AIM_LOW);
    expect(ratingAtPlace(2)).toBe(AIM_TOP);
    for (let p = 0; p <= 1; p += 0.013) expect(ratingAtPlace(p) % AIM_STEP).toBe(0);
  });

  it('has its ticks at round ratings, the named ones far enough apart for their figures, the first at the scale’s start and the last at its end', () => {
    const ratings = AIM_TICKS.map((t) => t.rating);
    expect([...ratings].sort((a, b) => a - b)).toEqual(ratings);
    for (const r of ratings) {
      expect(r % 100).toBe(0);
      expect(r).toBeGreaterThanOrEqual(AIM_LOW);
      expect(r).toBeLessThanOrEqual(AIM_TOP);
    }
    expect(ratings[0]).toBe(AIM_LOW);
    expect(ratings[ratings.length - 1]).toBe(AIM_TOP);
    const named = AIM_TICKS.filter((t) => t.label).map((t) => t.rating);
    expect(named).toEqual([200, 300, 500, 1000, 2000, 4000]);
    // the figures stand around the track: 16 degrees of their circle is 35 units, wider than "1000"
    for (let i = 1; i < named.length; i++) expect(aimAngle(named[i]) - aimAngle(named[i - 1])).toBeGreaterThan(16);
  });

  it('stands every figure one distance from the track: beside it by the corner nearest the hub, the two ends’ under the ends of the track as mirror images', () => {
    const { cx, cy, r, band, figures, tick, knob, width, height } = AIM_DIAL;
    const edge = r + band / 2;
    // clear of the ticks, and of the knob standing at an end
    expect(figures).toBeGreaterThan(tick.gap + tick.long + 3);
    expect(cy + figures).toBeGreaterThanOrEqual(cy + knob + 2);
    const named = AIM_TICKS.filter((t) => t.label).map((t) => t.rating);
    const [first, last] = [figurePlace(named[0]), figurePlace(named[named.length - 1])];
    // the ends: hung under the ends of the track, the same way both
    expect(first).toEqual({ x: cx - r, y: cy + figures, anchor: 'middle', hang: true });
    expect(last).toEqual({ x: cx + r, y: cy + figures, anchor: 'middle', hang: true });
    expect(first.x - cx).toBe(-(last.x - cx));
    for (const rating of named.slice(1, -1)) {
      const at = figurePlace(rating);
      expect(at.hang).toBe(false);
      // on the circle the figures share, in line with its tick
      expect(Math.hypot(at.x - cx, at.y - cy)).toBeCloseTo(edge + figures, 6);
      const [tx, ty] = aimPoint(aimAngle(rating), edge + figures);
      expect(at.x).toBeCloseTo(tx, 6);
      expect(at.y).toBeCloseTo(ty, 6);
      // it grows away from the hub: leftward at the left, rightward at the right, both ways at the top
      expect(at.anchor).toBe(at.x < cx - 40 ? 'end' : at.x > cx + 40 ? 'start' : 'middle');
      // and has the room: the figure, 8 units a digit in a wide typeface, stays inside the drawing
      const wide = 8 * String(rating).length;
      expect(at.anchor === 'end' ? at.x - wide : at.x - wide / 2).toBeGreaterThanOrEqual(0);
      expect(at.anchor === 'start' ? at.x + wide : at.x + wide / 2).toBeLessThanOrEqual(width);
      expect(at.y - 12).toBeGreaterThanOrEqual(0);
    }
    expect(named.slice(1, -1).map((rating) => figurePlace(rating).anchor)).toEqual(['end', 'end', 'middle', 'start']);
    // the larger high-zoom labels need 18 units including descenders: the keyboard's ring is drawn around it
    expect(cy + figures + 18).toBeLessThanOrEqual(height);
  });
});

describe('what a level allows', () => {
  it('is its measured stretch, and the whole scale with no level chosen', () => {
    for (const level of LEVELS) expect(aimRange(level)).toEqual(stretchOf(level));
    expect(aimRange(null)).toEqual([AIM_LOW, AIM_TOP]);
    expect(aimRange('Hard')).toEqual([420, 1570]);
    expect(aimRange('Unfair')).toEqual([700, 1800]);
    expect(aimRange(null)).toEqual([200, 4000]);
  });

  it('a rating is held in tens and brought to the nearest end of the stretch', () => {
    expect(clampAim(700, 'Hard')).toBe(700);
    expect(clampAim(703, 'Hard')).toBe(700);
    expect(clampAim(705, 'Hard')).toBe(710);
    expect(clampAim(1900, 'Hard')).toBe(1570);
    expect(clampAim(100, 'Hard')).toBe(420);
    expect(clampAim(0, null)).toBe(200);
    expect(clampAim(190, null)).toBe(200);
    expect(clampAim(610, 'Unfair')).toBe(700);
    expect(clampAim(5000, null)).toBe(4000);
    expect(clampAim(5000, 'Extreme')).toBe(4000);
    expect(clampAim(NaN, 'Medium')).toBe(300);
    expect(clampAim(Infinity, 'Medium')).toBe(300);
  });

  it('a change of level keeps the rating where the new level allows it, and moves it to the nearest allowed where it does not', () => {
    // 800 is a rating of Medium, Hard and Unfair puzzles
    expect(levelsAt(800)).toEqual(['Medium', 'Hard', 'Unfair']);
    for (const level of ['Medium', 'Hard', 'Unfair'] as Level[]) expect(clampAim(800, level)).toBe(800);
    // 690 of Medium and Hard: Unfair's own begin where a search finds them, at 700
    expect(levelsAt(690)).toEqual(['Medium', 'Hard']);
    expect(clampAim(690, 'Unfair')).toBe(700);
    expect(clampAim(690, 'Easy')).toBe(500);
    expect(clampAim(690, 'Extreme')).toBe(1800);
    expect(clampAim(690, null)).toBe(690);
    expect(clampAim(3000, 'Unfair')).toBe(1800);
  });

  it('no impossible combination can be reached: by a number typed, by an angle of the dial, by steps of the keys', () => {
    for (const level of [...LEVELS, null]) {
      const [lo, hi] = aimRange(level);
      const inside = (r: number) => r >= lo && r <= hi && r % AIM_STEP === 0;
      for (let typed = -50; typed <= 12000; typed += 7) expect(inside(clampAim(typed, level)), `${level} ${typed}`).toBe(true);
      for (let deg = -20; deg <= 200; deg += 0.5) expect(inside(aimAtAngle(deg, level)), `${level} at ${deg}`).toBe(true);
      // the keys: tens and hundreds from either end never leave the stretch
      for (const by of [AIM_STEP, -AIM_STEP, 10 * AIM_STEP, -10 * AIM_STEP]) {
        let r = by > 0 ? lo : hi;
        for (let i = 0; i < 500; i++) {
          r = clampAim(r + by, level);
          expect(inside(r)).toBe(true);
        }
        expect(r).toBe(by > 0 ? hi : lo);
      }
    }
  });

  it('the dial’s angle names the rating under it, inside the stretch', () => {
    expect(aimAtAngle(aimAngle(700), null)).toBe(700);
    expect(aimAtAngle(aimAngle(700), 'Hard')).toBe(700);
    expect(aimAtAngle(0, 'Hard')).toBe(420);
    expect(aimAtAngle(180, 'Hard')).toBe(1570);
    expect(aimAtAngle(180, null)).toBe(AIM_TOP);
    expect(aimAtAngle(0, null)).toBe(AIM_LOW);
  });
});

describe('the dial’s geometry', () => {
  const box = { left: 0, top: 0, width: AIM_DIAL.width };

  it('a point of the screen names the angle from the hub, whatever its distance', () => {
    const { cx, cy } = AIM_DIAL;
    expect(angleOfPoint(cx - 80, cy - 0.0001, box)).toBeCloseTo(0, 2);
    expect(angleOfPoint(cx, cy - 30, box)).toBeCloseTo(90, 6);
    expect(angleOfPoint(cx, cy - 300, box)).toBeCloseTo(90, 6);
    expect(angleOfPoint(cx + 50, cy - 50, box)).toBeCloseTo(135, 6);
    // under the hub's line: the nearer end
    expect(angleOfPoint(cx - 40, cy + 20, box)).toBe(0);
    expect(angleOfPoint(cx + 40, cy + 20, box)).toBe(180);
    // and every point of the track gives back its own angle
    for (let deg = 1; deg < 180; deg += 7) {
      const [x, y] = aimPoint(deg);
      expect(angleOfPoint(x, y, box)).toBeCloseTo(deg, 6);
    }
  });

  it('follows the dial as it is drawn: at half the size and moved', () => {
    const drawn = { left: 40, top: 300, width: AIM_DIAL.width / 2 };
    const [x, y] = aimPoint(60);
    expect(angleOfPoint(40 + x / 2, 300 + y / 2, drawn)).toBeCloseTo(60, 6);
  });

  it('the ring a finger takes hold of is the track with a finger’s room either side, inside the dial’s box', () => {
    const path = gripPath();
    expect(path).toMatch(/^polygon\(.+\)$/);
    const points = path.slice(8, -1).split(', ').map((p) => p.split(' ').map((v) => parseFloat(v)));
    expect(points.length).toBeGreaterThan(30);
    for (const [x, y] of points) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(100);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(100);
    }
    // 44 px or more across at a phone's size (the dial 296 px wide)
    expect((2 * AIM_DIAL.grip * 296) / AIM_DIAL.width).toBeGreaterThanOrEqual(44);
    // it reaches a little under the two ends, where the knob stands at the lowest and the highest rating, and not down to the figures
    const foot = Math.max(...points.map(([, y]) => y));
    expect((foot / 100) * AIM_DIAL.height).toBeCloseTo(AIM_DIAL.cy + AIM_DIAL.foot, 1);
    expect(AIM_DIAL.foot).toBeGreaterThan(AIM_DIAL.knob);
    // the knob and the figures stay inside the drawing
    const { cx, cy, r, knob, height, width } = AIM_DIAL;
    expect(cy + knob).toBeLessThan(height);
    expect(cx - r - knob).toBeGreaterThan(0);
    expect(cx + r + knob).toBeLessThan(width);
  });
});

describe('the chart’s curves', () => {
  it.each(LEVELS)('%s: its measured spread on the dial’s scale, highest where most of its puzzles are', (level) => {
    const curve = spreadCurve(level);
    expect(curve).toHaveLength(CURVE_SLICES);
    for (const h of curve) {
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h).toBeLessThanOrEqual(1);
    }
    expect(Math.max(...curve)).toBe(1);
    const l = SPREAD.levels[level];
    const slice = (rating: number) => Math.min(CURVE_SLICES - 1, Math.floor(aimPlace(rating) * CURVE_SLICES));
    // the peak lies between the level's quartiles, give or take a slice
    const peak = curve.indexOf(1);
    expect(peak).toBeGreaterThanOrEqual(slice(l.percentiles['10']) - 1);
    expect(peak).toBeLessThanOrEqual(slice(l.percentiles['90']) + 1);
    // nothing is drawn where the level has no puzzle: outside its histogram's first and last bin (the smoothing reaches one slice out)
    curve.forEach((h, i) => {
      if (i < slice(l.from) - 1 || i > slice(l.from + l.counts.length * SPREAD.bin) + 1) expect(h, `slice ${i}`).toBe(0);
    });
    // and the median has about half the curve's area either side of it
    if (l.max <= AIM_TOP) {
      const total = curve.reduce((a, b) => a + b, 0);
      const before = curve.slice(0, slice(l.percentiles['50'])).reduce((a, b) => a + b, 0);
      expect(before / total).toBeGreaterThan(0.35);
      expect(before / total).toBeLessThan(0.6);
    }
  });

  it('Extreme runs out at the right edge, its ratings above the scale’s end not drawn; the others end inside it', () => {
    expect(spreadCurve('Extreme')[CURVE_SLICES - 1]).toBeGreaterThan(0.1);
    for (const level of ['Easy', 'Medium', 'Hard', 'Unfair'] as Level[]) expect(spreadCurve(level)[CURVE_SLICES - 1]).toBe(0);
  });
});
