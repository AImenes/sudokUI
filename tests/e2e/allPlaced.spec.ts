/**
 * A number key with all nine of its digit on the board (a player's
 * suggestion of 4 December 2026; src/ui/Controls.tsx, styles.css
 * .num-btn.all-placed): the ninth copy, given or the player's, marks the
 * key with a tick and a muted digit and says so in its name; the key
 * still enters digits, by a tap and from the keyboard; taking a copy off
 * (Undo, Erase) or placing a tenth takes the mark away. In Corner and
 * Centre mode the key keeps it, in Colour mode, where the keys are
 * colours, there is none. Beside the board and on a phone, the key keeps
 * its size and the tick stays inside it.
 */
import { test, expect, Page, Locator } from '@playwright/test';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const SOLUTION = '483921657967345821251876493548132976729564138136798245372689514814253769695417382';
/** EASY's open cells whose solution is a 2: four of them, beside its five given 2s */
const TWOS = [...SOLUTION].flatMap((d, i) => (d === '2' && EASY[i] === '.' ? [i] : []));
/** an open cell whose solution is no 2: r1c1 */
const OTHER = 0;

async function open(page: Page) {
  await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
  await page.goto(`/#p=${EASY}`);
  await expect(page.locator('svg.board')).toBeVisible();
}

/** a press on the board's cell, a tap on a touch screen */
async function pick(page: Page, cell: number, touch: boolean) {
  const box = (await page.locator('svg.board').boundingBox())!;
  const size = box.width / 9;
  const x = box.x + ((cell % 9) + 0.5) * size;
  const y = box.y + (Math.floor(cell / 9) + 0.5) * size;
  if (touch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

const key = (page: Page, d: number) => page.locator('.num-btn').nth(d - 1);
const press = (k: Locator, touch: boolean) => (touch ? k.tap() : k.click());

/** what the key draws: its tick (the ::after's content), its digit's ink against the theme's muted ink, and its box */
const drawn = (k: Locator) =>
  k.evaluate((el) => {
    const tick = getComputedStyle(el, '::after');
    const probe = document.createElement('span');
    probe.style.color = 'var(--muted)';
    document.body.append(probe);
    const muted = getComputedStyle(probe).color;
    probe.remove();
    const r = el.getBoundingClientRect();
    return { tick: tick.content !== 'none' && tick.content !== 'normal', muted: getComputedStyle(el).color === muted, width: r.width, height: r.height };
  });

/** the tick's corners all inside the key (the ::after cannot be measured as a box: its offsets are read from the key) */
const tickInside = (k: Locator) =>
  k.evaluate((el) => {
    const s = getComputedStyle(el, '::after');
    const r = el.getBoundingClientRect();
    const top = parseFloat(s.top);
    const right = parseFloat(s.right);
    const w = parseFloat(s.width) + parseFloat(s.borderRightWidth);
    const h = parseFloat(s.height) + parseFloat(s.borderBottomWidth);
    // rotated 45 degrees about its centre: it reaches out by half its diagonal
    const reach = Math.hypot(w, h) / 2;
    const cx = r.width - right - w / 2;
    const cy = top + h / 2;
    return cx - reach >= 0 && cx + reach <= r.width && cy - reach >= 0 && cy + reach <= r.height;
  });

for (const layout of [
  { name: 'beside the board', use: { viewport: { width: 1280, height: 800 } }, touch: false },
  { name: 'on a phone', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, touch: true }
]) {
  test.describe(`a number key with all nine of its digit on the board, ${layout.name}`, () => {
    test.use(layout.use);
    const { touch } = layout;

    test('the ninth 2 marks the key; it still enters a 2; a tenth, Undo and Erase take the mark away', async ({ page }) => {
      await open(page);
      const status = page.locator('#board-status');
      const two = key(page, 2);
      // the first three of the four: eight 2s, no mark
      for (const cell of TWOS.slice(0, 3)) {
        await pick(page, cell, touch);
        await press(two, touch);
      }
      await expect(two).not.toHaveClass(/all-placed/);
      await expect(two).not.toHaveAttribute('aria-label');
      // the ninth, five given and four the player's
      await pick(page, TWOS[3], touch);
      await press(two, touch);
      await expect(two).toHaveClass(/all-placed/);
      await expect(page.getByRole('button', { name: '2, all nine placed' })).toBeVisible();
      await expect(page.locator('.num-btn.all-placed')).toHaveCount(1);
      const marked = await drawn(two);
      expect(marked.tick && marked.muted).toBe(true);
      // the same size as a plain key beside it, and the tick inside it
      const plain = await drawn(key(page, 3));
      expect(plain.tick || plain.muted).toBe(false);
      expect(marked.width).toBeCloseTo(plain.width, 1);
      expect(marked.height).toBeCloseTo(plain.height, 1);
      expect(await tickInside(two)).toBe(true);
      // still a key: a tenth 2 goes in, and ten is a repeat, not done
      await pick(page, OTHER, touch);
      await press(two, touch);
      await expect(status).toHaveText('Row 1, column 1: 2.');
      await expect(two).not.toHaveClass(/all-placed/);
      // Undo takes the tenth back: nine again
      await press(page.locator('.action-row button', { hasText: 'Undo' }), touch);
      await expect(status).toHaveText('Row 1, column 1: empty.');
      await expect(two).toHaveClass(/all-placed/);
      // Erase on one of the player's 2s: eight
      await pick(page, TWOS[0], touch);
      await press(page.locator('.action-row button', { hasText: 'Erase' }), touch);
      await expect(two).not.toHaveClass(/all-placed/);
      expect((await drawn(two)).tick).toBe(false);
    });

    test('Corner and Centre mode keep the mark, Colour mode shows none, and the keyboard enters a marked key', async ({ page }) => {
      await open(page);
      const status = page.locator('#board-status');
      const two = key(page, 2);
      for (const cell of TWOS) {
        await pick(page, cell, touch);
        await press(two, touch);
      }
      await expect(two).toHaveClass(/all-placed/);
      for (const mode of ['Corner', 'Centre']) {
        await press(page.locator('.mode-btn', { hasText: mode }), touch);
        await expect(two).toHaveClass(/all-placed/);
        await expect(two).toHaveAttribute('aria-label', '2, all nine placed');
      }
      await press(page.locator('.mode-btn', { hasText: 'Colour' }), touch);
      await expect(page.locator('.num-btn.all-placed')).toHaveCount(0);
      await expect(two).toHaveAttribute('aria-label', 'Colour 2, orange');
      expect((await drawn(two)).tick).toBe(false);
      await press(page.locator('.mode-btn', { hasText: 'Digit' }), touch);
      await expect(two).toHaveClass(/all-placed/);
      // from the keyboard: the marked key focused, Enter puts a 2 in the selected cell
      await pick(page, OTHER, touch);
      await expect(status).toHaveText('Row 1, column 1: empty.');
      await two.focus();
      await page.keyboard.press('Enter');
      await expect(status).toHaveText('Row 1, column 1: 2.');
    });
  });
}
