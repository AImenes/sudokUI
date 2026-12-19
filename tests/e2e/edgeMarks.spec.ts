/**
 * Corner marks beside centre marks with the choice 3×3 (as Corners first
 * draws them too; the settings stored as the old switch "Corner marks keep
 * their place" off, read as 3×3), in a real browser, on the production build
 * (src/content/pencilLayout.ts, docs/pencil-marks.md): up to six corner
 * marks stand round the edge, over and under the centre line; seven or
 * more would stand beside it too, where a line of three digits or more
 * runs, so they take the two rows a kept cell has. For every count of
 * corner marks with every count of centre marks, nothing a cell draws
 * touches anything else of it, in the fonts the browser has, at a phone's
 * cell and at a desk's, the frame of a lit digit included.
 */
import { test, expect, Page } from '@playwright/test';
import { encodePosition } from '../../src/state/positionCode';
import type { CellState } from '../../src/state/gameStore';
import { closest } from './cellInk';
import { gameOnBoard } from './ready';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const EMPTY = [...EASY].flatMap((c, i) => (c === '.' ? [i] : []));

/** the first `n` digits, as a mask: corner marks fill their places in digit order */
const first = (n: number) => (1 << n) - 1;
/** the last `n` digits: the widest a line of `n` is in a face whose 1 is narrow */
const last = (n: number) => first(n) << (9 - n);

/** every count of corner marks with every count of centre marks, in two boards: a cell each */
const PAIRS = Array.from({ length: 81 }, (_, k) => ({ corner: Math.floor(k / 9) + 1, centre: (k % 9) + 1 }));
const BOARDS = [PAIRS.filter((p) => p.corner <= 5), PAIRS.filter((p) => p.corner > 5)];

async function open(page: Page, pairs: typeof PAIRS, frames: boolean) {
  const cells: CellState[] = [...EASY].map((c) => ({ given: c !== '.', value: c === '.' ? 0 : Number(c), corner: 0, center: 0, excluded: 0, colors: [] }));
  pairs.forEach((p, k) => (cells[EMPTY[k]] = { ...cells[EMPTY[k]], corner: first(p.corner), center: last(p.centre) }));
  await page.addInitScript((frames) => {
    localStorage.setItem('sudokui-welcomed', '1');
    localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { keepCorners: false, frameHighlights: frames }, version: 2 }));
  }, frames);
  await page.goto(`/#s=${encodePosition(cells, false)}`);
  await gameOnBoard(page);
  await expect(page.locator('.topbar .game-meta .level-badge')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  // the second board is the same puzzle, opened by its hash in the same page: the first board's
  // game stays on until the position's puzzle is rated (docs/import.md), so wait for its marks
  await expect
    .poll(async () => {
      const c = await closest(page, EMPTY[0]);
      return c.boxes - c.frames;
    })
    .toBe(pairs[0].corner + pairs[0].centre);
}

/** the pairs whose cell draws two things closer than `least` board units (a cell is 100), with how close */
async function tooClose(page: Page, pairs: typeof PAIRS, least: number) {
  const out: string[] = [];
  for (const [k, p] of pairs.entries()) {
    const c = await closest(page, EMPTY[k]);
    // every corner mark is drawn, a ninth too, and the line's every digit
    expect(c.boxes - c.frames, `${p.corner} corner marks and ${p.centre} centre marks`).toBe(p.corner + p.centre);
    if (c.least < least) out.push(`${p.corner} corner, ${p.centre} centre: ${c.least.toFixed(1)}`);
  }
  return out;
}

const SIZES = [
  { name: 'a 360 px phone', use: { viewport: { width: 360, height: 780 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } },
  { name: 'a desk, 1280 x 800', use: { viewport: { width: 1280, height: 800 } } }
];

for (const size of SIZES)
  test.describe(`corner marks beside centre marks, the setting off, on ${size.name}`, () => {
    test.use(size.use);

    test('no count of corner marks with any count of centre marks draws one thing over another', async ({ page }) => {
      for (const pairs of BOARDS) {
        await open(page, pairs, false);
        // in the board's units: the closest any two come is two digits of a row of five, in a cell of nine
        // corner marks, 7.5 in Inter and 7.0 in DejaVu Sans; round the edge, a mark of the top row over
        // the line, 8.6 and 8.3; seven and eight in their rows, 11.6 and 11.3 (docs/pencil-marks.md).
        // Before the rows, a seventh and an eighth stood up to 10.6 into a line of four digits or more
        expect(await tooClose(page, pairs, 6.9)).toEqual([]);
      }
    });

    test('nor with a digit lit and framed, each digit in turn', async ({ page }) => {
      test.setTimeout(120_000);
      for (const pairs of BOARDS) {
        await open(page, pairs, true);
        for (let lit = 1; lit <= 9; lit++) {
          const at = [...EASY].indexOf(String(lit));
          const board = (await page.locator('svg.board').boundingBox())!;
          const u = board.width / 908;
          await page.mouse.click(board.x + (4 + (at % 9) * 100 + 50) * u, board.y + (4 + Math.floor(at / 9) * 100 + 50) * u);
          await expect(page.locator('#board-status')).toContainText(`Row ${Math.floor(at / 9) + 1}, column ${(at % 9) + 1}:`);
          // a frame round the lit digit wherever a cell holds it, in its corner marks or its line or both
          const frames = pairs.reduce((n, p) => n + (lit <= p.corner ? 1 : 0) + (lit > 9 - p.centre ? 1 : 0), 0);
          await expect.poll(() => page.locator('svg.board rect[fill="none"][stroke="var(--accent)"]').count(), `frames with ${lit} lit`).toBe(frames);
          // a frame stands closer to its neighbours than a digit does, and clear of them: 2.6 at the least here,
          // the frame of the edge's top middle over the frame of the same digit in a line of six
          expect(await tooClose(page, pairs, 2.5), `with ${lit} lit`).toEqual([]);
        }
      }
    });
  });
