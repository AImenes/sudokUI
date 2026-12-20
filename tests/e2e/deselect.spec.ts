/**
 * Deselecting, in a real browser on the production build
 * (src/ui/emptySpace.ts, src/ui/App.tsx; docs/controls.md).
 *
 * A tap on any empty space outside the board clears the selection: the
 * blank of the top bar, the gaps between and around the controls, the
 * Assist box's background, the page's margin, on a phone, where the board
 * has next to no margin of its own, and at a desk. Never a tap on a
 * control, on the board, in a dialog or on words that can be selected,
 * and never a scroll or a drag: the finger must lift within the slop of
 * where it landed.
 *
 * Chromium hands a touch that lands just beside something pressable to
 * that thing, as Chrome on Android does: between two buttons a finger
 * presses one of them, so the gaps between the controls are tried with a
 * mouse, at a desk, and a phone's places are the ones a finger can reach:
 * the top bar's blank, the strips round the board, words that do nothing.
 */
import { test, expect, Page, Locator } from '@playwright/test';
import { gameOnBoard } from './ready';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';

async function open(page: Page, path = '/') {
  await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
  await page.goto(`${path}#p=${EASY}`);
  await gameOnBoard(page, EASY);
}

const cellBox = async (page: Page, cell: number) => {
  const box = (await page.locator('svg.board').boundingBox())!;
  const size = box.width / 9;
  return { x: box.x + ((cell % 9) + 0.5) * size, y: box.y + (Math.floor(cell / 9) + 0.5) * size };
};
const status = (page: Page) => page.locator('#board-status');
const box = async (el: Locator) => (await el.boundingBox())!;

/** what lies under a point: its tag and class, and whether it is in a control */
const under = (page: Page, at: { x: number; y: number }) =>
  page.evaluate(({ x, y }) => {
    const el = document.elementFromPoint(x, y)!;
    return {
      is: `${el.tagName.toLowerCase()}.${typeof el.className === 'string' ? el.className.trim().split(/\s+/)[0] : ''}`,
      control: !!el.closest('button, a, input, select, textarea, label, summary')
    };
  }, at);

/** a phone's empty places, by name: a point in each, with what lies under it */
async function emptyPlaces(page: Page) {
  const topbar = await box(page.locator('.topbar'));
  const meta = await box(page.locator('.game-meta'));
  const right = await box(page.locator('.topbar-right'));
  const note = await box(page.locator('.zone-note').first());
  const board = await box(page.locator('svg.board'));
  return [
    { name: 'the blank of the top bar', at: { x: (meta.x + meta.width + right.x) / 2, y: topbar.y + topbar.height / 2 }, is: 'header.topbar' },
    { name: 'the page’s margin beside the board', at: { x: board.x / 2, y: board.y + board.height / 2 }, is: 'main.layout' },
    { name: 'the strip between the top bar and the board', at: { x: board.x + board.width / 2, y: board.y - 5 }, is: 'main.layout' },
    { name: 'the strip under the board', at: { x: board.x + board.width / 2, y: board.y + board.height + 4 }, is: 'main.layout' },
    { name: 'words in the Assist box that do nothing', at: { x: note.x + note.width / 2, y: note.y + note.height / 2 }, is: 'span.zone-note' }
  ];
}

test.describe('phone, 390 x 844: deselecting', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('a tap on any empty space outside the board clears the selection, and puts down an armed digit', async ({ page }) => {
    await open(page);
    const cell = await cellBox(page, 40);
    for (const place of await emptyPlaces(page)) {
      await page.touchscreen.tap(cell.x, cell.y);
      await expect(status(page), place.name).toContainText('Row 5, column 5');
      // the place is what it is said to be, and no control
      expect(await under(page, place.at), place.name).toEqual({ is: place.is, control: false });
      await page.touchscreen.tap(place.at.x, place.at.y);
      await expect(status(page), place.name).toHaveText('No cell selected.');
    }
    // a digit armed with nothing selected is put down by the same tap, as Escape puts it down
    const [gap] = await emptyPlaces(page);
    await page.locator('.num-btn').nth(4).tap();
    await expect(page.locator('.num-btn.armed')).toHaveCount(1);
    await page.touchscreen.tap(gap.at.x, gap.at.y);
    await expect(page.locator('.num-btn.armed')).toHaveCount(0);
  });

  test('a multi-selection goes in one tap on empty space, and Multi stays on', async ({ page }) => {
    await open(page);
    const multi = page.locator('.mode-btn.multi');
    await multi.tap();
    for (const c of [0, 10, 20, 30]) {
      const at = await cellBox(page, c);
      await page.touchscreen.tap(at.x, at.y);
    }
    await expect(status(page)).toHaveText('4 cells selected.');
    const margin = (await emptyPlaces(page))[1];
    await page.touchscreen.tap(margin.at.x, margin.at.y);
    await expect(status(page)).toHaveText('No cell selected.');
    await expect(multi).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('svg.board')).toHaveAttribute('data-multiselect', 'true');
  });

  test('a tap on a control does what the control does and leaves the selection', async ({ page }) => {
    await open(page);
    const cell = await cellBox(page, 40);
    await page.touchscreen.tap(cell.x, cell.y);
    await expect(status(page)).toContainText('Row 5, column 5');
    // a button that acts on something else: the eye hides the marks
    const eye = page.getByRole('button', { name: 'Hide marks', exact: true });
    await eye.tap();
    await expect(eye).toHaveAttribute('aria-pressed', 'true');
    await expect(status(page)).toContainText('Row 5, column 5');
    // a button that can do nothing now: Undo, with nothing to take back
    const undo = page.locator('.edit-row button').first();
    await expect(undo).toBeDisabled();
    const u = await box(undo);
    await page.touchscreen.tap(u.x + u.width / 2, u.y + u.height / 2);
    await expect(status(page)).toContainText('Row 5, column 5');
    // the Assist box's fold, and a mode
    await page.locator('.zone-fold').tap();
    await expect(page.locator('.assist-zone')).toHaveClass(/folded/);
    await page.locator('.mode-btn').nth(1).tap();
    await expect(page.locator('.mode-btn').nth(1)).toHaveAttribute('aria-pressed', 'true');
    await expect(status(page)).toContainText('Row 5, column 5');
    // the board itself: another cell is selected, not none
    const other = await cellBox(page, 44);
    await page.touchscreen.tap(other.x, other.y);
    await expect(status(page)).toContainText('Row 5, column 9');
  });

  test('a scroll or a drag that starts on empty space leaves the selection; a tap that wobbles within the slop clears it', async ({ page }) => {
    await open(page);
    const cdp = await page.context().newCDPSession(page);
    const scrolled = () => page.locator('.layout').evaluate((el) => el.scrollTop);
    const cell = await cellBox(page, 40);
    await page.touchscreen.tap(cell.x, cell.y);
    await expect(status(page)).toContainText('Row 5, column 5');
    // a finger on words that do nothing, pushed up: the page scrolls under it
    const gap = (await emptyPlaces(page))[4];
    expect(await under(page, gap.at)).toEqual({ is: 'span.zone-note', control: false });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [gap.at] });
    for (const dy of [30, 60, 90, 120]) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: gap.at.x, y: gap.at.y - dy }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect.poll(scrolled).toBeGreaterThan(20);
    await expect(status(page)).toContainText('Row 5, column 5');
    // the lifted finger leaves the page gliding on: put back once it is at rest, or the glide carries it off again
    await expect
      .poll(async () => {
        const was = await scrolled();
        await page.waitForTimeout(150);
        return (await scrolled()) === was;
      })
      .toBe(true);
    await expect(status(page)).toContainText('Row 5, column 5');
    await page.locator('.layout').evaluate((el) => el.scrollTo(0, 0));
    await expect.poll(scrolled).toBe(0);
    // sideways, where the page has nowhere to go: a drag, not a tap, though it ends on empty space
    const bar = (await emptyPlaces(page))[0];
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: bar.at.x - 12, y: bar.at.y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: bar.at.x - 6, y: bar.at.y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: bar.at.x, y: bar.at.y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    expect(await under(page, bar.at)).toEqual({ is: 'header.topbar', control: false });
    await expect(status(page)).toContainText('Row 5, column 5');
    // a thumb that wobbles 6 px as it taps is still tapping (the slop is 10)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [bar.at] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: bar.at.x, y: bar.at.y + 6 }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(status(page)).toHaveText('No cell selected.');
  });

  test('a tap in a dialog, on its blank or on its backdrop, leaves the selection', async ({ page }) => {
    await open(page);
    const cell = await cellBox(page, 40);
    await page.touchscreen.tap(cell.x, cell.y);
    await expect(status(page)).toContainText('Row 5, column 5');
    await page.getByRole('button', { name: 'Settings' }).tap();
    const settings = page.getByRole('dialog', { name: 'Settings' });
    await expect(settings).toBeVisible();
    // The heading fills the remaining width. Tap between its last
    // painted letter and the language selector, clear of either control.
    const blank = await settings.getByRole('heading', { name: 'Settings' }).evaluate((heading) => {
      const range = document.createRange();
      range.selectNodeContents(heading);
      const text = range.getBoundingClientRect();
      const language = heading.parentElement!.querySelector('.pref-language')!.getBoundingClientRect();
      return { x: (text.right + language.left) / 2, y: text.top + text.height / 2 };
    });
    expect((await under(page, blank)).control).toBe(false);
    await page.touchscreen.tap(blank.x, blank.y);
    await expect(settings).toBeVisible();
    // Settings fills the phone. Restart has an exposed backdrop,
    // where a tap should only close the dialog.
    await settings.getByRole('button', { name: 'Done', exact: true }).tap();
    await expect(settings).toHaveCount(0);
    await expect(status(page)).toContainText('Row 5, column 5');
    await page.locator('.menu-row').getByRole('button', { name: 'Restart' }).tap();
    const restart = page.getByRole('dialog', { name: 'Restart puzzle?' });
    await expect(restart).toBeVisible();
    const modal = await box(restart);
    expect(modal.y, 'room above the dialog for a tap on its backdrop').toBeGreaterThan(8);
    await page.touchscreen.tap(modal.x + modal.width / 2, modal.y / 2);
    await expect(restart).toHaveCount(0);
    await expect(status(page)).toContainText('Row 5, column 5');
  });
});

test.describe('laptop, 1280 x 800: deselecting', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('a click on empty space clears the selection; a drag, another button, a control or words to read do not', async ({ page }) => {
    await open(page);
    const cell = await cellBox(page, 40);
    const select = async () => {
      await page.mouse.click(cell.x, cell.y);
      await expect(status(page)).toContainText('Row 5, column 5');
    };
    const board = await box(page.locator('svg.board'));
    const side = await box(page.locator('.side'));
    const topbar = await box(page.locator('.topbar'));
    const brand = await box(page.locator('.brand'));
    const meta = await box(page.locator('.game-meta'));
    const modes = await box(page.locator('.mode-row'));
    const pad = await box(page.locator('.numpad'));
    const four = await box(page.locator('.num-btn').nth(3));
    const five = await box(page.locator('.num-btn').nth(4));
    const zone = await box(page.locator('.assist-zone'));
    const between = { x: (board.x + board.width + side.x) / 2, y: board.y + board.height / 2 };
    // the room between the board and the controls, the top bar's blank,
    // the margin, and the gaps between and around the controls
    for (const [what, at, is] of [
      ['between the board and the controls', between, 'main.layout'],
      ['the blank of the top bar', { x: (brand.x + brand.width + meta.x) / 2, y: topbar.y + topbar.height / 2 }, 'header.topbar'],
      ['the margin', { x: board.x / 2, y: board.y + board.height / 2 }, 'main.layout'],
      ['the gap between the modes and the number keys', { x: modes.x + modes.width / 2, y: (modes.y + modes.height + pad.y) / 2 }, 'div.controls'],
      ['the gap between two number keys', { x: (four.x + four.width + five.x) / 2, y: four.y + four.height / 2 }, 'div.numpad'],
      // Sample the inset above the title. The tool buttons now extend
      // to the sides of the box to line up with the edit controls.
      ['the Assist box’s background', { x: zone.x + zone.width / 2, y: zone.y + 4 }, 'div.assist-zone']
    ] as const) {
      await select();
      expect(await under(page, at), what).toEqual({ is, control: false });
      await page.mouse.click(at.x, at.y);
      await expect(status(page), what).toHaveText('No cell selected.');
    }
    // a drag across empty space is no click
    await select();
    await page.mouse.move(between.x, between.y);
    await page.mouse.down();
    await page.mouse.move(between.x, between.y + 40, { steps: 4 });
    await page.mouse.up();
    await expect(status(page)).toContainText('Row 5, column 5');
    // nor is the other mouse button
    await page.mouse.click(between.x, between.y, { button: 'right' });
    await expect(status(page)).toContainText('Row 5, column 5');
    // a control does its own work: the eye
    await page.getByRole('button', { name: 'Hide marks', exact: true }).click();
    await expect(status(page)).toContainText('Row 5, column 5');
    // a hint's explanation can be selected, to copy or look up a word: a click on its words is the reader's
    await page.getByRole('button', { name: /Hint/ }).first().click();
    await page.getByRole('button', { name: 'Use Hint' }).click();
    const words = page.locator('.hint-panel .hint-body p').first();
    await expect(words).toBeVisible();
    await expect(status(page)).toContainText('Row 5, column 5');
    const w = await box(words);
    await page.mouse.click(w.x + 12, w.y + w.height / 2);
    await expect(status(page)).toContainText('Row 5, column 5');
    // Escape, as ever
    await page.locator('svg.board').focus();
    await page.keyboard.press('Escape');
    await expect(status(page)).toHaveText('No cell selected.');
  });
});
