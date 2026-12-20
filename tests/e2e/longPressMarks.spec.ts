/**
 * A long press on a placed digit, or the double click that does the same,
 * lights that digit's pencil marks, framed with "Frame highlighted pencil
 * marks" on, whatever "Highlight matching digits" says, until the
 * selection changes (src/ui/Grid.tsx trackDigits; docs/highlighting.md).
 * A player found that with matching digits off a long press lit only the
 * placed digits, and the frame had nothing to frame. With matching digits
 * on, nothing changed: a plain tap on the digit lights them as ever.
 */
import { test, expect, Page } from '@playwright/test';
import { gameOnBoard } from './ready';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
/** a given 5 (r2c6), and the two cells that hold a 5 as a pencil mark: r1c1 a corner mark, r1c2 a centre mark */
const FIVE = [...EASY].indexOf('5');
const MARKED = [0, 1];

async function open(page: Page, settings: Record<string, unknown>) {
  await page.addInitScript(
    (settings) => {
      localStorage.setItem('sudokui-welcomed', '1');
      localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: settings, version: 3 }));
    },
    { frameHighlights: true, ...settings }
  );
  await page.goto(`/#p=${EASY}`);
  await gameOnBoard(page, EASY);
}

const cellAt = async (page: Page, cell: number) => {
  const box = (await page.locator('svg.board').boundingBox())!;
  const u = box.width / 908;
  return { x: box.x + (4 + (cell % 9) * 100 + 50) * u, y: box.y + (4 + Math.floor(cell / 9) * 100 + 50) * u };
};

/** in a cell: the lit pencil marks' digits (the accent's ink; a centre line lights its digit in a tspan) and the frames round them */
const lit = (page: Page, cell: number) =>
  page.locator('svg.board').evaluate((svg, cell) => {
    const x0 = 4 + (cell % 9) * 100;
    const y0 = 4 + Math.floor(cell / 9) * 100;
    const inside = (x: number, y: number) => x >= x0 && x < x0 + 100 && y >= y0 && y < y0 + 100;
    const texts = [...svg.querySelectorAll('text')].filter((t) => !t.closest('mask') && Number(t.getAttribute('font-size')) < 50 && inside(Number(t.getAttribute('x')), Number(t.getAttribute('y'))));
    const digits = texts.flatMap((t) => [t, ...t.querySelectorAll('tspan')]).filter((e) => e.getAttribute('fill') === 'var(--accent)').map((e) => e.textContent);
    const frames = [...svg.querySelectorAll('rect[fill="none"][stroke="var(--accent)"]')].filter((r) => {
      const b = (r as SVGGraphicsElement).getBBox();
      return inside(b.x + b.width / 2, b.y + b.height / 2);
    }).length;
    return { digits, frames };
  }, cell);

async function marks(page: Page) {
  const status = page.locator('#board-status');
  for (const [cell, keys] of [[MARKED[0], ['Shift+Digit5', 'Shift+Digit1']], [MARKED[1], ['Control+Digit5', 'Control+Digit7']]] as const) {
    const c = await cellAt(page, cell);
    await page.mouse.click(c.x, c.y);
    for (const key of keys) await page.keyboard.press(key);
  }
  await expect(status).toContainText('Row 1, column 2: empty, centre marks 5 7.');
  await page.keyboard.press('Escape');
}

async function longPress(page: Page, cell: number) {
  const c = await cellAt(page, cell);
  await page.mouse.move(c.x, c.y);
  await page.mouse.down();
  // the board's long press is 500 ms
  await page.waitForTimeout(700);
  await page.mouse.up();
}

test.use({ viewport: { width: 1280, height: 800 } });

test.describe('a long press on a digit, with Highlight matching digits off', () => {
  test('lights and frames that digit’s pencil marks, corner and centre, until the selection changes; a double click does the same; a plain tap, as before, does not', async ({ page }) => {
    await open(page, { highlightSameDigit: false });
    await marks(page);
    const status = page.locator('#board-status');
    const none = { digits: [], frames: 0 };
    // a plain tap on the 5: no pencil mark lit, as before
    const five = await cellAt(page, FIVE);
    await page.mouse.click(five.x, five.y);
    await expect(status).toContainText('Row 2, column 6: 5, given.');
    for (const cell of MARKED) expect(await lit(page, cell)).toEqual(none);
    await page.keyboard.press('Escape');
    await expect(status).toHaveText('No cell selected.');
    // (a press soon after the click would be its second click: the browser's double click)
    await page.waitForTimeout(800);
    // held: every 5 selected, and its pencil marks lit and framed
    await longPress(page, FIVE);
    await expect(status).toContainText('cells selected.');
    for (const cell of MARKED) await expect.poll(() => lit(page, cell)).toEqual({ digits: ['5'], frames: 1 });
    await page.screenshot({ path: test.info().outputPath('long-press-off.png'), clip: { x: five.x - 600, y: five.y - 200, width: 700, height: 260 } });
    // the selection changes: the light goes
    const other = await cellAt(page, 2 * 9 + 0);
    await page.mouse.click(other.x, other.y);
    await expect(status).toContainText('Row 3, column 1');
    for (const cell of MARKED) await expect.poll(() => lit(page, cell)).toEqual(none);
    // a double click is the same gesture
    await page.mouse.dblclick(five.x, five.y);
    await expect(status).toContainText('cells selected.');
    for (const cell of MARKED) await expect.poll(() => lit(page, cell)).toEqual({ digits: ['5'], frames: 1 });
    await page.keyboard.press('Escape');
    await expect(status).toHaveText('No cell selected.');
    for (const cell of MARKED) await expect.poll(() => lit(page, cell)).toEqual(none);
  });

  test('with the frames off, lights them without a frame', async ({ page }) => {
    await open(page, { highlightSameDigit: false, frameHighlights: false });
    await marks(page);
    await longPress(page, FIVE);
    for (const cell of MARKED) await expect.poll(() => lit(page, cell)).toEqual({ digits: ['5'], frames: 0 });
  });
});

test.describe('with Highlight matching digits on, as before', () => {
  test('a tap lights and frames the digit’s pencil marks, and so does a long press', async ({ page }) => {
    await open(page, { highlightSameDigit: true });
    await marks(page);
    const five = await cellAt(page, FIVE);
    await page.mouse.click(five.x, five.y);
    for (const cell of MARKED) await expect.poll(() => lit(page, cell)).toEqual({ digits: ['5'], frames: 1 });
    await page.keyboard.press('Escape');
    for (const cell of MARKED) await expect.poll(() => lit(page, cell)).toEqual({ digits: [], frames: 0 });
    await longPress(page, FIVE);
    for (const cell of MARKED) await expect.poll(() => lit(page, cell)).toEqual({ digits: ['5'], frames: 1 });
  });
});

test.describe('the frame’s switch in Settings', () => {
  test('stands under Highlight matching digits as a part of it, says a long press frames too, and is never disabled', async ({ page }) => {
    await open(page, { highlightSameDigit: false });
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.locator('[data-section="highlights"]').click();
    const dialog = page.getByRole('dialog', { name: 'Settings' });
    const matching = dialog.locator('label.setting-row', { hasText: 'Highlight matching digits' });
    const frame = dialog.locator('label.setting-row.sub', { hasText: 'Frame highlighted pencil marks' });
    await expect(frame).toContainText('A long press on a digit on the board lights them up and frames them, even with matching digits off');
    await expect(frame.getByRole('switch')).toBeEnabled();
    await expect(frame.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
    const [m, f] = [(await matching.boundingBox())!, (await frame.boundingBox())!];
    // right under it, and indented
    expect(f.y).toBeGreaterThanOrEqual(m.y + m.height - 1);
    expect(f.y).toBeLessThan(m.y + m.height + 8);
    expect(f.x).toBeGreaterThan(m.x + 8);
    await frame.scrollIntoViewIfNeeded();
    await page.screenshot({ path: test.info().outputPath('settings-frame.png') });
  });
});
