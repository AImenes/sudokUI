/**
 * Where the toast stands (src/ui/toastPlace.ts): at the foot of the screen,
 * unless it would hide a number key the player can see. On a short phone
 * (an iPhone SE in Safari, 375 x 553) the keys stand at the foot, where the
 * toast does, and the notice of a press that put nothing in says to hold
 * one of them; the page's own measure is tests/e2e/digitGuard.spec.ts.
 */
import { describe, it, expect } from 'vitest';
import { clearOfKeys, Span } from '../src/ui/toastPlace';

/** nine keys in a row, 39 px wide, from x = 10 */
const row = (top: number, bottom: number): Span[] =>
  Array.from({ length: 9 }, (_, k) => ({ top, bottom, left: 10 + k * 40, right: 49 + k * 40 }));

describe('the toast and the number keys', () => {
  it('375 x 553: a toast of three lines over the keys moves up, to 8 px above them', () => {
    const toast = { top: 448, bottom: 527, left: 20, right: 355 };
    const lift = clearOfKeys(toast, row(480, 527), 553);
    expect(lift).toBe(527 - 472);
    expect(toast.bottom - lift).toBe(480 - 8);
  });

  it('a toast clear of the keys, above them or beside them, stays where it is', () => {
    expect(clearOfKeys({ top: 600, bottom: 680, left: 20, right: 355 }, row(480, 527), 740)).toBe(0);
    // the keys in a column of their own, the toast under the board
    expect(clearOfKeys({ top: 700, bottom: 760, left: 200, right: 600 }, row(650, 780).map((k) => ({ ...k, left: k.left + 700, right: k.right + 700 })), 800)).toBe(0);
    expect(clearOfKeys({ top: 448, bottom: 527, left: 20, right: 355 }, [], 553)).toBe(0);
  });

  it('with no room above the keys, it goes below them; with room on neither side, it stays at the foot', () => {
    // the keys scrolled near the top of a short screen
    expect(clearOfKeys({ top: 60, bottom: 120, left: 20, right: 355 }, row(40, 90), 400)).toBe(60 - 98);
    // 160 x 320: the toast taller than the room on either side
    expect(clearOfKeys({ top: 102, bottom: 294, left: 8, right: 152 }, row(163, 207), 320)).toBe(0);
  });

  it('a pad of rows moves the toast above the top row, not onto the row above the one it covered', () => {
    const pad = [...row(300, 340), ...row(345, 385), ...row(390, 430)];
    const lift = clearOfKeys({ top: 400, bottom: 460, left: 20, right: 355 }, pad, 500);
    expect(460 - lift).toBe(292);
  });
});
