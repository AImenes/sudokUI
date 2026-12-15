/**
 * One digit into selected cells that share a row, column or box, in a real
 * browser (the owner's choice of 11 December 2026, option A; the store's
 * side is tests/digitGuard.test.ts). In Digit mode a number key let go a
 * moment before its hold made a corner mark would put one digit into
 * cells that can never all hold it, and charge a mistake for each wrong
 * one: it places nothing, and the notice, said like every other, tells how
 * a corner mark is made. Held, the key puts the corner marks in. Cells that
 * share nothing (Multi) take the digit as before. From the keyboard, where
 * a held key makes no corner mark, the notice points to Shift and to
 * Corner mode; a screen reader's click, which comes with no press and no
 * key, goes by the device. On a short phone the notice stands clear of the
 * keys it says to hold (src/ui/toastPlace.ts).
 */
import { test, expect, Page } from '@playwright/test';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
/** r5c4, r5c5 and r5c6, empty in EASY, one row of box 5; they take 5, 6 and 4 */
const BOX5 = [39, 40, 41];
/** r1c1, r5c4 and r9c8, empty, sharing no row, column or box; they take 4, 5 and 8 */
const SCATTERED = [0, 39, 79];

const HOLD = "These cells share a row, column or box, so one digit can't go in all of them. Meant a corner mark? Press and hold the number.";
const KEYS = "These cells share a row, column or box, so one digit can't go in all of them. Meant a corner mark? Hold Shift as you press the number, or switch to Corner (X).";

async function open(page: Page) {
  await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
  await page.goto(`/#p=${EASY}`);
  await expect(page.locator('svg.board')).toBeVisible();
}

const cellBox = async (page: Page, cell: number) => {
  const box = (await page.locator('svg.board').boundingBox())!;
  const size = box.width / 9;
  return { x: box.x + ((cell % 9) + 0.5) * size, y: box.y + (Math.floor(cell / 9) + 0.5) * size };
};

/** the cells' digits and corner marks as the game was saved, and the game's mistakes as counted */
const saved = (page: Page, cells: number[]) =>
  page.evaluate((cells) => {
    const game = JSON.parse(localStorage.getItem('sudokui-game-v1') ?? '{}').state ?? {};
    const stats = JSON.parse(localStorage.getItem('sudokui-stats-v1') ?? '{}').state ?? {};
    type Cell = { value: number; corner: number };
    return {
      values: cells.map((i) => (game.cells as Cell[])[i].value),
      corners: cells.map((i) => (game.cells as Cell[])[i].corner),
      errors: (stats.game?.errors ?? 0) as number
    };
  }, cells);

/** the toast, and the live region a screen reader hears it from */
const notice = (page: Page) => page.getByRole('status').filter({ hasText: 'share a row, column or box' });

/** a finger that lands on the first cell and goes straight on to the last
 *  (the landing and the first move back to back, inside the board's 100 ms
 *  rest), selecting them and the cells between */
async function touchDrag(page: Page, first: number, last: number) {
  const cdp = await page.context().newCDPSession(page);
  const from = await cellBox(page, first);
  const to = await cellBox(page, last);
  await Promise.all([
    cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] }),
    cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: (from.x + to.x) / 2, y: from.y }] })
  ]);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [to] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await cdp.detach();
}

type Box = { x: number; y: number; width: number; height: number };
const meets = (a: Box, b: Box) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

/** the toast's box once its slide in has ended, and the boxes of the number keys */
const boxes = (page: Page) =>
  page.evaluate(async () => {
    const toast = document.querySelector<HTMLElement>('.toast')!;
    await Promise.all(toast.getAnimations().map((a) => a.finished));
    const box = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height };
    };
    return { toast: box(toast), keys: [...document.querySelectorAll('.num-btn')].map(box), view: innerHeight };
  });

test.describe('phone, 390 x 844', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('three cells of one box: a brief tap on a number places nothing and counts no mistake, and says to hold it; held, it puts the corner marks in', async ({ page }) => {
    await open(page);
    const status = page.locator('#board-status');
    const cdp = await page.context().newCDPSession(page);
    // a finger that lands on r5c4 and goes straight on to r5c6 (the landing
    // and the first move back to back, inside the board's 100 ms rest)
    const from = await cellBox(page, BOX5[0]);
    const to = await cellBox(page, BOX5[2]);
    await Promise.all([
      cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] }),
      cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: (from.x + to.x) / 2, y: from.y }] })
    ]);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [to] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(status).toHaveText('3 cells selected.');
    const before = await saved(page, BOX5);
    expect(before.values).toEqual([0, 0, 0]);
    // a brief tap, let go well before the hold: 5 is right in r5c4 only
    const five = page.locator('.num-btn', { hasText: /^5$/ });
    const key = (await five.boundingBox())!;
    const at = { x: key.x + key.width / 2, y: key.y + key.height / 2 };
    await page.touchscreen.tap(at.x, at.y);
    await expect(notice(page)).toHaveText(HOLD);
    await expect(page.locator('.toast')).toHaveText(HOLD);
    expect(await saved(page, BOX5)).toEqual(before);
    await expect(status).toHaveText('3 cells selected.');
    await expect(page.getByRole('button', { name: /^Undo/ })).toBeDisabled();
    // held: the corner marks go in, and still no mistake
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
    await expect(page.locator('.num-btn.held-corner')).toHaveText('5');
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(page.locator('.num-btn.held-corner')).toHaveCount(0);
    await expect.poll(async () => (await saved(page, BOX5)).corners).toEqual([16, 16, 16]);
    expect(await saved(page, BOX5)).toEqual({ values: [0, 0, 0], corners: [16, 16, 16], errors: before.errors });
  });

  test('Multi with scattered cells: a tap on a number puts it into every one, each judged; a cell added beside one of them, and nothing goes in', async ({ page }) => {
    await open(page);
    const status = page.locator('#board-status');
    await page.locator('.mode-btn.multi').tap();
    await expect(page.locator('svg.board')).toHaveAttribute('data-multiselect', 'true');
    for (const cell of SCATTERED) {
      const c = await cellBox(page, cell);
      await page.touchscreen.tap(c.x, c.y);
    }
    await expect(status).toHaveText('3 cells selected.');
    const before = await saved(page, SCATTERED);
    await page.locator('.num-btn', { hasText: /^4$/ }).tap();
    // right in r1c1, a mistake in r5c4 and in r9c8
    await expect.poll(async () => (await saved(page, SCATTERED)).values).toEqual([4, 4, 4]);
    expect((await saved(page, SCATTERED)).errors).toBe(before.errors + 2);
    await expect(notice(page)).toHaveCount(0);
    // r5c5 shares row 5 and box 5 with r5c4
    const c = await cellBox(page, 40);
    await page.touchscreen.tap(c.x, c.y);
    await expect(status).toHaveText('4 cells selected.');
    const now = await saved(page, [...SCATTERED, 40]);
    await page.locator('.num-btn', { hasText: /^6$/ }).tap();
    await expect(notice(page)).toHaveText(HOLD);
    expect(await saved(page, [...SCATTERED, 40])).toEqual(now);
  });
});

// on a short phone the number keys stand at the foot of the screen, where
// the toast does: the notice that says to hold one of them must not hide them
for (const [width, height, name] of [
  [375, 553, 'an iPhone SE in Safari'],
  [360, 560, 'a small Android phone in its browser']
] as const)
  test.describe(`${name}, ${width} x ${height}`, () => {
    // no service worker: its "ready to play offline" bar would take the
    // foot of the screen, over the keys, once the toast had gone
    test.use({ viewport: { width, height }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });

    test('the notice stands clear of the number keys it says to hold, and of the cells selected, and keeps clear as the page scrolls', async ({ page }) => {
      await open(page);
      await touchDrag(page, BOX5[0], BOX5[2]);
      await expect(page.locator('#board-status')).toHaveText('3 cells selected.');
      const key = (await page.locator('.num-btn', { hasText: /^5$/ }).boundingBox())!;
      await page.touchscreen.tap(key.x + key.width / 2, key.y + key.height / 2);
      await expect(notice(page)).toHaveText(HOLD);
      const at = await boxes(page);
      for (const k of at.keys) expect(meets(at.toast, k), 'the toast covers a number key').toBe(false);
      expect(at.toast.y).toBeGreaterThanOrEqual(0);
      for (const cell of BOX5) {
        const c = await cellBox(page, cell);
        expect(meets(at.toast, { x: c.x - 1, y: c.y - 1, width: 2, height: 2 }), 'the toast covers a cell selected').toBe(false);
      }
      // the page (its own scroller, .layout) scrolled to its foot: the
      // keys move up, and the toast still covers none of them
      const scroller = page.locator('.layout');
      await scroller.evaluate((el) => el.scrollTo(0, el.scrollHeight));
      await expect.poll(() => scroller.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
      await page.waitForTimeout(100);
      const then = await boxes(page);
      for (const k of then.keys) expect(meets(then.toast, k), 'the toast covers a number key').toBe(false);
      expect(then.toast.y + then.toast.height).toBeLessThanOrEqual(then.view);
    });
  });

test.describe('phone, 390 x 844, a screen reader', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('a click on a key on screen that comes with no press and no key (a screen reader’s) gets the words for the screen; Enter on the key, from a keyboard, the keyboard’s', async ({ page }) => {
    await open(page);
    await touchDrag(page, BOX5[0], BOX5[2]);
    await expect(page.locator('#board-status')).toHaveText('3 cells selected.');
    const before = await saved(page, BOX5);
    await page.locator('.num-btn', { hasText: /^5$/ }).dispatchEvent('click');
    await expect(notice(page)).toHaveText(HOLD);
    await page.locator('.num-btn', { hasText: /^6$/ }).focus();
    await page.keyboard.press('Enter');
    await expect(notice(page)).toHaveText(KEYS);
    // Space presses a key that Tab brought focus to (shortcutKeys.ts)
    await page.keyboard.press('Tab');
    await expect(page.locator('.num-btn', { hasText: /^7$/ })).toBeFocused();
    await page.locator('.num-btn', { hasText: /^5$/ }).dispatchEvent('click');
    await expect(notice(page)).toHaveText(HOLD);
    await page.keyboard.press('Space');
    await expect(notice(page)).toHaveText(KEYS);
    // and a screen reader's click again, after the keys
    await page.locator('.num-btn', { hasText: /^5$/ }).dispatchEvent('click');
    await expect(notice(page)).toHaveText(HOLD);
    expect(await saved(page, BOX5)).toEqual(before);
  });
});

test.describe('desktop, 1280 x 800', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('from the keyboard the notice points to Shift and Corner mode, and Shift puts the corner marks in; the key on screen clicked says to hold it', async ({ page }) => {
    await open(page);
    const status = page.locator('#board-status');
    const a = await cellBox(page, BOX5[0]);
    const b = await cellBox(page, BOX5[2]);
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move(b.x, b.y, { steps: 2 });
    await page.mouse.up();
    await expect(status).toHaveText('3 cells selected.');
    const before = await saved(page, BOX5);
    await page.keyboard.press('5');
    await expect(notice(page)).toHaveText(KEYS);
    expect(await saved(page, BOX5)).toEqual(before);
    // the key on screen, clicked: a pointer, whose hold makes a corner mark
    await page.locator('.num-btn', { hasText: /^6$/ }).click();
    await expect(notice(page)).toHaveText(HOLD);
    // and pressed with Enter: the keyboard's
    await page.locator('.num-btn', { hasText: /^4$/ }).focus();
    await page.keyboard.press('Enter');
    await expect(notice(page)).toHaveText(KEYS);
    // a screen reader's click on a computer (one in browse mode): no press
    // and no key reach the page, and the keyboard's words fit it
    await page.locator('.num-btn', { hasText: /^6$/ }).click();
    await expect(notice(page)).toHaveText(HOLD);
    await page.locator('.num-btn', { hasText: /^7$/ }).dispatchEvent('click');
    await expect(notice(page)).toHaveText(KEYS);
    expect(await saved(page, BOX5)).toEqual(before);
    await expect(status).toHaveText('3 cells selected.');
    // Shift held: Corner mode while held
    await page.keyboard.press('Shift+Digit5');
    await expect.poll(async () => (await saved(page, BOX5)).corners).toEqual([16, 16, 16]);
    expect(await saved(page, BOX5)).toEqual({ values: [0, 0, 0], corners: [16, 16, 16], errors: before.errors });
  });
});

test('the Info dialog says what Digit mode does with several cells: nothing goes in when two that can be written in share a row, column or box', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'How to play, modes and shortcuts' }).click();
  const dialog = page.getByRole('dialog', { name: 'How to play sudokUI' });
  // under Entry modes, a part of the help that opens on a tap: its first point
  const point = dialog.locator('.help-part', { has: page.getByRole('heading', { name: 'Entry modes', exact: true }) }).locator('.help-points li').first();
  await expect(point).toBeHidden();
  // (the part's own button, in its heading: a chip under the title has the same name and goes to it)
  await dialog.getByRole('heading', { name: 'Entry modes', exact: true }).getByRole('button', { name: 'Entry modes', exact: true }).click();
  await expect(point).toBeVisible();
  await expect(point).toHaveText(
    'Digit places big numbers: the digit goes into every selected cell you can write in, but if two of those share a row, column or box, nothing goes in.'
  );
});
