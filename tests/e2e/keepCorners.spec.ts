/**
 * "Corner marks keep their place" in a real browser, on the production
 * build (src/content/pencilLayout.ts, docs/pencil-marks.md): turned on in
 * Settings, a cell with centre marks keeps each corner mark at its digit's
 * own spot as other corner marks come and go, and its centre line where it
 * was; nothing in the cell touches anything else, the frames of a lit digit
 * included, in the fonts the browser has; off again, the cell is drawn as
 * it was before.
 */
import { test, expect, Page } from '@playwright/test';
import { encodePosition } from '../../src/state/positionCode';
import type { CellState } from '../../src/state/gameStore';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
/** an empty cell of EASY, r1c1 */
const CELL = 0;

async function open(page: Page, hash = `#p=${EASY}`) {
  await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
  await page.goto(`/${hash}`);
  await expect(page.locator('svg.board')).toBeVisible();
}

/** the middle of a cell, on the page */
const cellAt = async (page: Page, cell: number) => {
  const box = (await page.locator('svg.board').boundingBox())!;
  const u = box.width / 908;
  return { x: box.x + (4 + (cell % 9) * 100 + 50) * u, y: box.y + (4 + Math.floor(cell / 9) * 100 + 50) * u };
};
/** the cell selected, alone (a tap on the lone selected cell would take it off) */
const select = async (page: Page, cell: number) => {
  const where = `Row ${Math.floor(cell / 9) + 1}, column ${(cell % 9) + 1}:`;
  const status = page.locator('#board-status');
  if ((await status.textContent())?.startsWith(where)) return;
  const c = await cellAt(page, cell);
  await page.mouse.click(c.x, c.y);
  await expect(status).toContainText(where);
};

/** the marks a cell draws: each text, where it stands in the cell's own units, and its size */
const marksIn = (page: Page, cell: number) =>
  page.locator('svg.board').evaluate((svg, cell) => {
    const x0 = 4 + (cell % 9) * 100;
    const y0 = 4 + Math.floor(cell / 9) * 100;
    return [...svg.querySelectorAll('text')]
      .filter((t) => !t.closest('mask') && Number(t.getAttribute('font-size')) < 50)
      .map((t) => ({ text: t.textContent!, x: Number(t.getAttribute('x')) - x0, y: Number(t.getAttribute('y')) - y0, size: Number(t.getAttribute('font-size')) }))
      .filter((t) => t.x >= 0 && t.x < 100 && t.y >= 0 && t.y < 100)
      .map((t) => ({ ...t, x: Math.round(t.x * 100) / 100, y: Math.round(t.y * 100) / 100 }));
  }, cell);
const spotOf = (marks: { text: string; x: number; y: number }[], text: string) => {
  const m = marks.find((t) => t.text === text);
  return m && [m.x, m.y];
};

/**
 * How far apart the closest two things a cell draws are, in the board's
 * units: each digit's ink, as the browser's font draws it (measured on a
 * canvas in the same font, at 200 px, and scaled to the digit's size), and
 * each frame round a lit digit, its stroke and all; a frame and its own
 * digit aside, and the digits of one centre line beside each other and
 * beside its frame, which are the line's own design. Negative: two overlap
 */
const closest = (page: Page, cell: number) =>
  page.locator('svg.board').evaluate((svg, cell) => {
    const x0 = 4 + (cell % 9) * 100;
    const y0 = 4 + Math.floor(cell / 9) * 100;
    const inCell = (x: number, y: number) => x >= x0 && x < x0 + 100 && y >= y0 && y < y0 + 100;
    const ctx = document.createElement('canvas').getContext('2d')!;
    type Box = { x0: number; y0: number; x1: number; y1: number; text: number; frame: boolean };
    const boxes: Box[] = [];
    const texts = [...svg.querySelectorAll('text')].filter((t) => !t.closest('mask') && Number(t.getAttribute('font-size')) < 50 && inCell(Number(t.getAttribute('x')), Number(t.getAttribute('y'))));
    texts.forEach((t, ti) => {
      const size = Number(t.getAttribute('font-size'));
      const base = Number(t.getAttribute('y'));
      const spans = [...t.querySelectorAll('tspan')];
      [...t.textContent!].forEach((ch, i) => {
        const el = spans[i] ?? t;
        ctx.font = `${el.getAttribute('font-weight') ?? t.getAttribute('font-weight') ?? 400} 200px ${getComputedStyle(t).fontFamily}`;
        const m = ctx.measureText(ch);
        const k = size / 200;
        const x = t.getExtentOfChar(i).x;
        boxes.push({ x0: x - m.actualBoundingBoxLeft * k, x1: x + m.actualBoundingBoxRight * k, y0: base - m.actualBoundingBoxAscent * k, y1: base + m.actualBoundingBoxDescent * k, text: ti, frame: false });
      });
    });
    for (const r of svg.querySelectorAll('rect')) {
      if (r.closest('mask') || r.getAttribute('fill') !== 'none' || r.getAttribute('stroke') !== 'var(--accent)') continue;
      const b = r.getBBox();
      if (!inCell(b.x + b.width / 2, b.y + b.height / 2)) continue;
      const half = Number(r.getAttribute('stroke-width')) / 2;
      // the frame's own text: the one whose lit digit it holds
      const owner = boxes.find((o) => !o.frame && o.x0 >= b.x && o.x1 <= b.x + b.width && o.y0 >= b.y && o.y1 <= b.y + b.height);
      boxes.push({ x0: b.x - half, y0: b.y - half, x1: b.x + b.width + half, y1: b.y + b.height + half, text: owner ? owner.text : -1, frame: true });
    }
    let least = Infinity;
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const [a, b] = [boxes[i], boxes[j]];
        if (a.text === b.text) continue;
        least = Math.min(least, Math.max(a.x0 - b.x1, b.x0 - a.x1, a.y0 - b.y1, b.y0 - a.y1));
      }
    return { least, boxes: boxes.length, frames: boxes.filter((b) => b.frame).length };
  }, cell);

async function settingSwitch(page: Page) {
  await page.getByRole('button', { name: 'Settings' }).click();
  const dialog = page.getByRole('dialog', { name: 'Settings' });
  return dialog.getByRole('switch', { name: 'Corner marks keep their place' });
}

test.describe('Corner marks keep their place', () => {
  test('on, the corner marks of a cell with centre marks stay put as others come and go, and off the cell is drawn as before', async ({ page }) => {
    await open(page);
    const status = page.locator('#board-status');
    await select(page, CELL);
    // centre marks 3 and 6, then corner marks 2 and 7
    await page.keyboard.press('Control+Digit3');
    await page.keyboard.press('Control+Digit6');
    await page.keyboard.press('Shift+Digit2');
    await page.keyboard.press('Shift+Digit7');
    await expect(status).toContainText('Row 1, column 1: empty, corner marks 2 7, centre marks 3 6.');
    // off, the default: round the edge in order, so a 1 put in moves the 2 and the 7 on
    const before = await marksIn(page, CELL);
    await page.keyboard.press('Shift+Digit1');
    const moved = await marksIn(page, CELL);
    expect(spotOf(moved, '2')).not.toEqual(spotOf(before, '2'));
    expect(spotOf(moved, '7')).not.toEqual(spotOf(before, '7'));
    await page.keyboard.press('Shift+Digit1');
    await expect.poll(() => marksIn(page, CELL)).toEqual(before);

    // on in Settings, with the frame round a lit digit's mark beside it
    const toggle = await settingSwitch(page);
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await expect(page.getByRole('dialog', { name: 'Settings' }).getByText('In a cell that also has centre marks, each corner mark stays at its digit’s own spot')).toBeVisible();
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Settings' })).toHaveCount(0);

    const kept = await marksIn(page, CELL);
    expect(kept.map((t) => t.text)).toEqual(['2', '7', '36']);
    const [two, seven, line] = [spotOf(kept, '2'), spotOf(kept, '7'), spotOf(kept, '36')];
    // 2 in the top row's middle, 7 at the bottom left, the line between
    expect(two![0]).toBe(50);
    expect(seven![0]).toBe(21);
    expect(two![1]).toBeLessThan(line![1]);
    expect(line![1]).toBeLessThan(seven![1]);

    // corner marks come and go, each in its own spot: the others never move, nor does the line
    await select(page, CELL);
    const steps: [string, string][] = [
      ['Shift+Digit1', '1'],
      ['Shift+Digit5', '5'],
      ['Shift+Digit9', '9'],
      ['Shift+Digit4', '4'],
      ['Shift+Digit6', '6'],
      ['Shift+Digit1', '-1'],
      ['Shift+Digit5', '-5'],
      ['Shift+Digit2', '-2']
    ];
    const spots = new Map<string, number[]>([
      ['2', two!],
      ['7', seven!]
    ]);
    for (const [key, what] of steps) {
      await page.keyboard.press(key);
      const now = await marksIn(page, CELL);
      if (what.startsWith('-')) {
        expect(spotOf(now, what.slice(1)), `after taking out ${what.slice(1)}`).toBeUndefined();
        spots.delete(what.slice(1));
      } else spots.set(what, spotOf(now, what)!);
      for (const [d, at] of spots) expect(spotOf(now, d), `${d} after ${what}`).toEqual(at);
      expect(spotOf(now, '36'), `the line after ${what}`).toEqual(line);
    }
    // the 5 sits between 4 and 6, directly above the line
    await page.keyboard.press('Shift+Digit5');
    const row = await marksIn(page, CELL);
    expect([spotOf(row, '4')![1], spotOf(row, '6')![1]]).toEqual([spotOf(row, '5')![1], spotOf(row, '5')![1]]);
    expect(spotOf(row, '5')![0]).toBe(50);
    expect(spotOf(row, '5')![1]).toBeLessThan(line![1]);

    // a centre mark comes and goes: the corner marks stay where they are
    const corners = (await marksIn(page, CELL)).filter((t) => t.text.length === 1);
    await page.keyboard.press('Control+Digit8');
    expect((await marksIn(page, CELL)).filter((t) => t.text.length === 1)).toEqual(corners);
    await page.keyboard.press('Control+Digit8');

    // kept on the device, with the other settings
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-settings-v1')!).state.keepCorners)).toBe(true);

    // off again: the cell's marks back round the edge, as before the setting
    await select(page, CELL);
    for (const key of ['Shift+Digit4', 'Shift+Digit5', 'Shift+Digit6', 'Shift+Digit9', 'Shift+Digit2']) await page.keyboard.press(key);
    await expect(status).toContainText('Row 1, column 1: empty, corner marks 2 7, centre marks 3 6.');
    const toggleAgain = await settingSwitch(page);
    await toggleAgain.click();
    await expect(toggleAgain).toHaveAttribute('aria-checked', 'false');
    await page.keyboard.press('Escape');
    await expect.poll(() => marksIn(page, CELL)).toEqual(before);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-settings-v1')!).state.keepCorners)).toBe(false);
  });

  test('nothing in a full cell touches anything else, a lit digit’s frames included, and the frames sit on that digit', async ({ page }) => {
    // r1c1 with all nine corner marks and all nine centre marks, r1c2 with all nine corner marks and a line of four
    const cells: CellState[] = [...EASY].map((c) => ({ given: c !== '.', value: c === '.' ? 0 : Number(c), corner: 0, center: 0, excluded: 0, colors: [] }));
    cells[0] = { ...cells[0], corner: 0x1ff, center: 0x1ff };
    cells[1] = { ...cells[1], corner: 0x1ff, center: 0b011110000 };
    await page.addInitScript(() =>
      localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { keepCorners: true, frameHighlights: true }, version: 2 }))
    );
    await open(page, `#s=${encodePosition(cells, false)}`);
    for (const lit of [0, 5, 6, 8]) {
      if (lit) await select(page, [...EASY].indexOf(String(lit)));
      else await page.keyboard.press('Escape');
      for (const cell of [0, 1]) {
        // a frame round the corner mark, and one round the digit in the line when it holds it
        const inLine = cell === 0 || [5, 6, 7, 8].includes(lit);
        await expect.poll(async () => (await closest(page, cell)).frames, `lit ${lit} in cell ${cell}`).toBe(lit ? (inLine ? 2 : 1) : 0);
        const { least, boxes } = await closest(page, cell);
        expect(boxes).toBeGreaterThanOrEqual(cell === 0 ? 18 : 13);
        expect(least, `lit ${lit} in cell ${cell}`).toBeGreaterThan(0.5);
      }
    }
  });
});
