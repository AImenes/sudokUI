import { afterEach, describe, expect, it, vi } from 'vitest';
import { BIT_SECONDS, showPlan, paletteOf, startShow } from '../src/ui/celebrate';

/** a canvas as the show uses one: its size, and a context that counts what is drawn */
function fakeCanvas(width = 900, height = 700, context = true) {
  const drawn = { rects: 0, lines: 0, clears: 0, colors: new Set<string>() };
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    globalAlpha: 1,
    lineWidth: 1,
    lineCap: 'butt',
    setTransform: () => {},
    clearRect: () => void drawn.clears++,
    fillRect() {
      drawn.rects++;
      drawn.colors.add(String(this.fillStyle));
    },
    beginPath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    stroke() {
      drawn.lines++;
      drawn.colors.add(String(this.strokeStyle));
    }
  };
  const canvas = { clientWidth: width, clientHeight: height, width: 0, height: 0, getContext: () => (context ? ctx : null) };
  return { canvas: canvas as unknown as HTMLCanvasElement, drawn };
}

/** frames by hand: each call of run() plays the frame waiting, at the time given */
function frames() {
  let waiting: ((now: number) => void) | null = null;
  let asked = 0;
  vi.stubGlobal('requestAnimationFrame', (f: (now: number) => void) => {
    waiting = f;
    return ++asked;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {
    waiting = null;
  });
  return {
    run(now: number) {
      const f = waiting;
      waiting = null;
      f?.(now);
    },
    pending: () => waiting !== null
  };
}

/** the same numbers every run */
const seeded = () => {
  let s = 12345;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

afterEach(() => vi.unstubAllGlobals());

describe('the win screen’s show', () => {
  it('fires its volleys and rockets, rains, bursts, then ends by itself and clears the canvas', () => {
    const f = frames();
    const { canvas, drawn } = fakeCanvas();
    const palette = paletteOf('dark');
    const { launches, volleys, rainUntil } = showPlan('Extreme', false);
    const show = startShow(canvas, palette, seeded());
    expect(show.running()).toBe(true);
    expect(canvas.width).toBe(900);
    let t = 0;
    let peak = 0;
    let sparks = 0;
    // sixty frames a second until it stops; it must, well inside the longest a piece may live
    for (; show.running() && t < (rainUntil + BIT_SECONDS + 2) * 60; t++) {
      const before = { rects: drawn.rects, lines: drawn.lines };
      f.run((t * 1000) / 60);
      peak = Math.max(peak, drawn.rects - before.rects);
      sparks = Math.max(sparks, drawn.lines - before.lines);
    }
    expect(show.running()).toBe(false);
    expect(f.pending()).toBe(false);
    // it lasted past its last rocket, and not past what a piece may live
    expect(t / 60).toBeGreaterThan(launches[launches.length - 1][0]);
    expect(t / 60).toBeLessThan(rainUntil + BIT_SECONDS + 1);
    // confetti by the hundred at once, and a burst's sparks as lines
    expect(peak).toBeGreaterThan(200);
    expect(sparks).toBeGreaterThan(50);
    expect(volleys).toHaveLength(3);
    // only the look's colours
    for (const c of drawn.colors) expect(palette).toContain(c);
    expect(drawn.colors.size).toBeGreaterThan(3);
  });

  it('makes fewer pieces on a phone, stops when told, and is nothing without a canvas to draw on or frames to ask for', () => {
    const f = frames();
    const wide = fakeCanvas(1280, 800);
    const phone = fakeCanvas(390, 844);
    const a = startShow(wide.canvas, paletteOf(undefined), seeded());
    f.run(0);
    f.run(16);
    a.stop();
    expect(a.running()).toBe(false);
    expect(f.pending()).toBe(false);
    const b = startShow(phone.canvas, paletteOf(undefined), seeded());
    f.run(0);
    f.run(16);
    b.stop();
    // the first volley, drawn in the second frame
    expect(phone.drawn.rects).toBeGreaterThan(40);
    expect(phone.drawn.rects).toBeLessThan(wide.drawn.rects);
    // stopping twice is nothing
    b.stop();
    expect(startShow(fakeCanvas(900, 700, false).canvas, paletteOf('dark')).running()).toBe(false);
    expect(startShow(fakeCanvas(0, 0).canvas, paletteOf('dark')).running()).toBe(false);
    expect(startShow(fakeCanvas().canvas, []).running()).toBe(false);
    vi.unstubAllGlobals();
    vi.stubGlobal('requestAnimationFrame', undefined);
    expect(startShow(fakeCanvas().canvas, paletteOf('dark')).running()).toBe(false);
  });

  for (const smooth of [true, false]) {
    it(`plays five different rhythms and leaves no pending frames (smooth = ${smooth})`, () => {
      const f = frames();
      const levels = ['Easy', 'Medium', 'Hard', 'Unfair', 'Extreme'] as const;
      const counts = [];
      for (const level of levels) {
        const { launches, rainUntil, volleys } = showPlan(level, smooth);
        counts.push(launches.length);
        const { canvas, drawn } = fakeCanvas(390, 844);
        const show = startShow(canvas, paletteOf('charcoal', smooth), seeded(), smooth, level);
        let frame = 0;
        for (; frame < 360 && show.running(); frame++) f.run(frame * 1000 / 60);
        expect(drawn.lines).toBeGreaterThan(launches.length * 100);
        expect(frame / 60).toBeGreaterThan(launches[launches.length - 1][0] + 0.65);
        expect(show.running()).toBe(false);
        expect(f.pending()).toBe(false);
        if (smooth) expect(rainUntil).toBe(0);
        if (level === 'Easy') {
          expect(volleys).toHaveLength(0);
          expect(drawn.rects).toBe(0);
          expect(drawn.colors).toEqual(new Set(['#f2c776', '#fff1c8']));
        }
      }
      expect(counts).toEqual([1, 2, 3, 5, 7]);
    });
  }

  it('wears snow, gold, berries and spruce at Christmas and a rainbow otherwise', () => {
    expect(paletteOf('christmas')).toEqual(['#e6eeea', '#f2c75c', '#d4455f', '#4fa37d']);
    expect(paletteOf('dark')).toHaveLength(7);
    expect(paletteOf('light')).toEqual(paletteOf(undefined));
  });
});

it('uses a short, lighter show on Smoothened Charcoal and stops asking for frames', () => {
  const f = frames();
  const { canvas, drawn } = fakeCanvas();
  const palette = paletteOf('charcoal', true);
  const show = startShow(canvas, palette, seeded(), true);
  f.run(0);
  expect(drawn.rects).toBe(40);
  const firstFrame = drawn.rects;
  f.run(16);
  expect(drawn.rects - firstFrame).toBe(40);
  for (let frame = 2; frame <= 300 && show.running(); frame++) f.run(frame * 1000 / 60);
  expect(drawn.lines).toBeGreaterThan(50);
  expect(drawn.colors.has('#f2c776')).toBe(true);
  expect([...drawn.colors].every(colour => palette.includes(colour))).toBe(true);
  expect(show.running()).toBe(false);
  expect(f.pending()).toBe(false);
});
