/**
 * The Multi switch, in a real browser on the production build
 * (src/ui/Controls.tsx, src/ui/styles.css; docs/controls.md).
 *
 * Multi is a switch, not a fifth mode: it looks unlike the four, is
 * pressed or not, and on with cells selected it says how many, with a ✕
 * that clears them in one tap and leaves Multi on; a double tap on the ✕
 * does not switch Multi off; and no mode moves as the count comes and
 * goes, at 320, 360 and 412 px and on a tablet, in the three languages.
 * The markup's side is tests/multiSwitch.test.ts.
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

test.describe('phone, 390 x 844: the Multi switch', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  for (const buttonStyle of ['regular', 'smooth'] as const) {
    test(`${buttonStyle}: Multi stays distinct from the four modes, off and on`, async ({ page }) => {
      await page.addInitScript((buttonStyle) => {
        localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { buttonStyle, theme: 'charcoal', themePicked: true }, version: 3 }));
      }, buttonStyle);
      await open(page);
      await expect(page.locator('html')).toHaveAttribute('data-buttons', buttonStyle);
      const multi = page.locator('.mode-btn.multi');
      const look = (el: Locator) =>
        el.evaluate((b) => {
          const s = getComputedStyle(b);
          return { fill: s.backgroundColor, edge: s.borderTopColor };
        });
      const knob = async () => (await box(page.locator('.multi-knob'))).x - (await box(page.locator('.multi-track'))).x;
      const clear = 'rgba(0, 0, 0, 0)';
      // Off, with its own track and the knob at the left.
      await expect(multi).toBeVisible();
      await expect(multi).toHaveAttribute('aria-pressed', 'false');
      await expect(multi.locator('.multi-word')).toHaveText('Multi');
      await expect(page.locator('.multi-track')).toBeVisible();
      expect(await page.locator('.multi-switch').evaluate(el => getComputedStyle(el, '::before').content)).toBe('none');
      expect(await look(multi)).toEqual({ fill: clear, edge: clear });
      // Regular draws a border around each mode. Smoothened gives them
      // one shared background and borders only the active mode.
      const modes = page.locator('.mode-row > .mode-btn');
      await expect(modes).toHaveCount(4);
      if (buttonStyle === 'smooth') expect((await look(page.locator('.mode-row'))).fill).not.toBe(clear);
      for (const k of [0, 1, 2, 3]) {
        const { edge } = await look(modes.nth(k));
        if (buttonStyle === 'smooth' && k !== 0) expect(edge, `mode ${k + 1}`).toBe(clear);
        else expect(edge, `mode ${k + 1}`).not.toBe(clear);
      }
      expect(await knob()).toBe(2);
      const trackOff = await page.locator('.multi-track').evaluate((el) => getComputedStyle(el).backgroundColor);
      // the track stands under the word, inside the row's own height
      const word = await box(multi.locator('.multi-word'));
      const track = await box(page.locator('.multi-track'));
      const row = await box(page.locator('.mode-row'));
      expect(track.y).toBeGreaterThanOrEqual(word.y + word.height);
      expect(track.y + track.height).toBeLessThanOrEqual(row.y + row.height);
      expect(row.height).toBe(40);
      // on: pressed, the knob across, the track in another colour, the dashed
      // ring the board wears; still not filled as the mode in use is
      await multi.tap();
      await expect(multi).toHaveAttribute('aria-pressed', 'true');
      expect(await knob()).toBe(14);
      expect(await page.locator('.multi-track').evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(trackOff);
      expect(await look(multi)).toEqual({ fill: clear, edge: clear });
      const inUse = await look(page.locator('.mode-row > .mode-btn.active'));
      expect(inUse.fill).not.toBe(clear);
      const ring = (el: Locator) => el.evaluate((b) => getComputedStyle(b).outlineStyle);
      expect(await ring(page.locator('.multi-switch'))).toBe('dashed');
      expect(await ring(page.locator('svg.board'))).toBe('dashed');
      // the mode in use is still the one mode in use
      await expect(page.locator('.mode-row .mode-btn.active')).toHaveCount(1);
      await expect(page.locator('.mode-row .mode-btn.active')).toHaveText(/Digit/);
      // off again: the ring goes with it
      await multi.tap();
      await expect(multi).toHaveAttribute('aria-pressed', 'false');
      expect(await ring(page.locator('.multi-switch'))).toBe('none');
      expect(await knob()).toBe(2);
    });
  }

  test('on with cells selected it says how many, and its ✕ clears them in one tap and leaves Multi on', async ({ page }) => {
    await open(page);
    const multi = page.locator('.mode-btn.multi');
    const clear = page.locator('.multi-clear');
    const tapCell = async (c: number) => {
      const at = await cellBox(page, c);
      await page.touchscreen.tap(at.x, at.y);
    };
    // a cell selected with Multi off: nothing is counted
    await tapCell(40);
    await expect(status(page)).toContainText('Row 5, column 5');
    await expect(clear).toHaveCount(0);
    await tapCell(40);
    await expect(status(page)).toHaveText('No cell selected.');
    // on, with nothing selected: no count yet
    await multi.tap();
    await expect(multi).toHaveAttribute('aria-pressed', 'true');
    await expect(clear).toHaveCount(0);
    // one cell, then three
    await tapCell(0);
    await expect(clear).toBeVisible();
    await expect(clear.locator('.multi-count')).toHaveText('1');
    await expect(clear).toHaveAttribute('aria-label', 'Clear the selection: 1 cell');
    await tapCell(10);
    await tapCell(20);
    await expect(clear.locator('.multi-count')).toHaveText('3');
    await expect(clear).toHaveText('3✕');
    await expect(page.getByRole('button', { name: 'Clear the selection: 3 cells' })).toBeVisible();
    // the switch is still there beside it, pressed, named by its word
    await expect(multi).toBeVisible();
    await expect(multi).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('button', { name: /^Multi/ })).toHaveCount(1);
    // a cell taken out is counted out
    await tapCell(10);
    await expect(clear.locator('.multi-count')).toHaveText('2');
    await expect(status(page)).toHaveText('2 cells selected.');
    // one tap on the ✕: nothing selected, Multi still on, the count gone
    await clear.tap();
    await expect(status(page)).toHaveText('No cell selected.');
    await expect(clear).toHaveCount(0);
    await expect(multi).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('svg.board')).toHaveAttribute('data-multiselect', 'true');
    // and the next taps select anew
    await tapCell(30);
    await tapCell(31);
    await expect(clear.locator('.multi-count')).toHaveText('2');
    // Multi off: the selection stays, as before, and the count goes
    await multi.tap();
    await expect(multi).toHaveAttribute('aria-pressed', 'false');
    await expect(clear).toHaveCount(0);
    await expect(status(page)).toHaveText('2 cells selected.');
  });

  test('a double tap on the ✕ clears and does not switch Multi off; a tap on the switch after it does', async ({ page }) => {
    await open(page);
    const multi = page.locator('.mode-btn.multi');
    const clear = page.locator('.multi-clear');
    await multi.tap();
    for (const c of [0, 10]) {
      const at = await cellBox(page, c);
      await page.touchscreen.tap(at.x, at.y);
    }
    await expect(clear.locator('.multi-count')).toHaveText('2');
    const x = await box(clear);
    const at = { x: x.x + x.width / 2, y: x.y + x.height / 2 };
    // the second tap lands where the ✕ was, which is the switch's place again
    await page.touchscreen.tap(at.x, at.y);
    await page.touchscreen.tap(at.x, at.y);
    await expect(status(page)).toHaveText('No cell selected.');
    await expect(clear).toHaveCount(0);
    expect(await under(page, at)).toEqual({ is: 'button.mode-btn', control: true });
    await expect(multi).toHaveAttribute('aria-pressed', 'true');
    // the same spot, once the half second has passed, is the switch's
    await page.waitForTimeout(600);
    await page.touchscreen.tap(at.x, at.y);
    await expect(multi).toHaveAttribute('aria-pressed', 'false');
    // and a tap elsewhere on the switch straight after the ✕ is the switch's at once
    await multi.tap();
    const cell = await cellBox(page, 0);
    await page.touchscreen.tap(cell.x, cell.y);
    await expect(clear).toBeVisible();
    const again = await box(clear);
    await page.touchscreen.tap(again.x + again.width / 2, again.y + again.height / 2);
    await expect(clear).toHaveCount(0);
    const whole = await box(multi);
    await page.touchscreen.tap(whole.x + 8, whole.y + whole.height / 2);
    await expect(multi).toHaveAttribute('aria-pressed', 'false');
  });

  test('from the keyboard the ✕ hands the focus to the switch, and Enter held down does not switch Multi off', async ({ page }) => {
    await open(page);
    const multi = page.locator('.mode-btn.multi');
    const clear = page.locator('.multi-clear');
    await multi.tap();
    const at = await cellBox(page, 0);
    await page.touchscreen.tap(at.x, at.y);
    await expect(clear).toBeVisible();
    await clear.focus();
    // Enter, and its repeat while the key is held
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    await expect(status(page)).toHaveText('No cell selected.');
    await expect(clear).toHaveCount(0);
    await expect(multi).toBeFocused();
    await expect(multi).toHaveAttribute('aria-pressed', 'true');
  });
});

for (const { name, width, height, scale } of [
  { name: '320 px', width: 320, height: 568, scale: 2 },
  { name: '360 px', width: 360, height: 740, scale: 3 },
  { name: '412 px', width: 412, height: 915, scale: 2.625 },
  { name: 'a tablet, 820 x 1180', width: 820, height: 1180, scale: 2 }
]) {
  test.describe(`the Multi switch at ${name}`, () => {
    test.use({ viewport: { width, height }, deviceScaleFactor: scale, hasTouch: true, isMobile: true });

    for (const path of ['/', '/nb/', '/es/']) {
      test(`${path}: no mode moves as the count comes and goes, and the switch and its ✕ are each a finger's target inside the row`, async ({ page }) => {
        await open(page, path);
        const places = () =>
          page.evaluate(() =>
            [...document.querySelectorAll('.mode-row > *, .numpad, .edit-row')].map((el) => {
              const b = el.getBoundingClientRect();
              return [b.x, b.y, b.width, b.height].map((v) => Math.round(v * 100) / 100);
            })
          );
        const multi = page.locator('.mode-btn.multi');
        const clear = page.locator('.multi-clear');
        const off = await places();
        // five places on one line: the four modes and the switch
        expect(off.slice(0, 5).every((p) => p[1] === off[0][1] && p[3] === off[0][3]), JSON.stringify(off)).toBe(true);
        await multi.tap();
        await expect(multi).toHaveAttribute('aria-pressed', 'true');
        expect(await places(), 'Multi on').toEqual(off);
        for (const c of [0, 10, 20]) {
          const at = await cellBox(page, c);
          await page.touchscreen.tap(at.x, at.y);
        }
        await expect(clear.locator('.multi-count')).toHaveText('3');
        expect(await places(), 'three cells selected').toEqual(off);
        // every cell of the board: the widest count there is
        await page.locator('svg.board').focus();
        await page.keyboard.press('Control+a');
        await expect(clear.locator('.multi-count')).toHaveText('81');
        expect(await places(), '81 cells selected').toEqual(off);
        // the two halves fill the switch's place between them, each a finger's target (24 px at least)
        const place = await box(page.locator('.multi-switch'));
        const half = await box(multi);
        const x = await box(clear);
        for (const [what, b] of [['the switch', half], ['the ✕', x]] as const) {
          expect(b.width, what).toBeGreaterThanOrEqual(24);
          expect(b.height, what).toBeGreaterThanOrEqual(40);
          expect(b.x, what).toBeGreaterThanOrEqual(place.x - 0.01);
          expect(b.x + b.width, what).toBeLessThanOrEqual(place.x + place.width + 0.01);
        }
        // (a browser lays out in sixty-fourths of a pixel)
        expect(Math.abs(half.x + half.width - x.x)).toBeLessThan(0.02);
        expect(Math.abs(half.width - x.width)).toBeLessThan(0.02);
        // nothing clipped or run over: the count and the ✕ inside their half, the track inside its
        const inside = async (el: Locator, outer: { x: number; y: number; width: number; height: number }, what: string) => {
          const b = await box(el);
          expect(b.x, what).toBeGreaterThanOrEqual(outer.x);
          expect(b.x + b.width, what).toBeLessThanOrEqual(outer.x + outer.width);
          expect(b.y, what).toBeGreaterThanOrEqual(outer.y);
          expect(b.y + b.height, what).toBeLessThanOrEqual(outer.y + outer.height);
        };
        await inside(clear.locator('.multi-count'), x, 'the count');
        await inside(clear.locator('.multi-x'), x, 'the ✕ sign');
        await inside(page.locator('.multi-track'), half, 'the track');
        expect(await clear.evaluate((el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)).toBe(true);
        // the page is no wider for it
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth && document.querySelector('.layout')!.scrollWidth <= window.innerWidth)).toBe(true);
        // cleared: as it was with Multi on
        await clear.tap();
        await expect(clear).toHaveCount(0);
        expect(await places(), 'cleared').toEqual(off);
      });
    }
  });
}

/**
 * A short phone has no free place for a toast: at the foot it would hide
 * the number keys, so it stands above them (src/ui/toastPlace.ts), which on
 * a 320 x 568 screen is the mode row. Multi's own notice stood there, over
 * the switch just pressed and the count and ✕ of the cells then selected.
 * With Multi on the switch is kept clear as the keys are, and the notice
 * goes at the first cell selected.
 */
test.describe('phone, 320 x 568: the toast and the Multi switch', () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });

  /** the toast's box once its slide in has ended, with the boxes it must not cover */
  const boxes = (page: Page) =>
    page.evaluate(async () => {
      const toast = document.querySelector<HTMLElement>('.toast')!;
      await Promise.all(toast.getAnimations().map((a) => a.finished));
      const box = (el: Element) => {
        const r = el.getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height };
      };
      return { toast: box(toast), multi: box(document.querySelector('.multi-switch')!), keys: [...document.querySelectorAll('.num-btn')].map(box), board: box(document.querySelector('svg.board')!), view: innerHeight };
    });
  const meets = (a: { x: number; y: number; width: number; height: number }, b: { x: number; y: number; width: number; height: number }) =>
    a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

  for (const [path, on, none] of [
    ['/', 'Multi-select on', 'No cell selected.'],
    ['/nb/', 'Flervalg på', 'Ingen rute valgt.'],
    ['/es/', 'Multiselección activada', 'Ninguna casilla seleccionada.']
  ] as const)
    test(`Multi's notice stands clear of the switch and of the number keys, and goes at the first cell selected, so the count and the ✕ are in sight (${path})`, async ({ page }) => {
      await open(page, path);
      const toast = page.locator('.toast');
      const multi = page.locator('.mode-btn.multi');
      await multi.tap();
      await expect(multi).toHaveAttribute('aria-pressed', 'true');
      await expect(toast).toContainText(on);
      const at = await boxes(page);
      // on the screen, and over neither the switch just pressed nor a number key
      expect(at.toast.y).toBeGreaterThanOrEqual(0);
      expect(at.toast.y + at.toast.height).toBeLessThanOrEqual(at.view);
      expect(meets(at.toast, at.multi), `the toast (${Math.round(at.toast.y)} to ${Math.round(at.toast.y + at.toast.height)}) covers the Multi switch (${Math.round(at.multi.y)} to ${Math.round(at.multi.y + at.multi.height)})`).toBe(false);
      for (const k of at.keys) expect(meets(at.toast, k), 'the toast covers a number key').toBe(false);
      // the switch is seen on: nothing lies over it
      const sw = await box(multi);
      expect((await under(page, { x: sw.x + sw.width / 2, y: sw.y + sw.height / 2 })).control).toBe(true);
      // a first cell tapped (the toast takes no touches, wherever it stands): the notice has been read, and goes
      const first = await cellBox(page, 4 * 9 + 1);
      await page.touchscreen.tap(first.x, first.y);
      await expect(page.locator('.multi-clear .multi-count')).toHaveText('1');
      await expect(toast).toHaveCount(0);
      // a second: the switch says 2 over its ✕, with nothing over it, and one tap clears them and leaves Multi on
      const second = await cellBox(page, 4 * 9 + 2);
      await page.touchscreen.tap(second.x, second.y);
      const clear = page.locator('.multi-clear');
      await expect(clear.locator('.multi-count')).toHaveText('2');
      await expect(toast).toHaveCount(0);
      const c = await box(clear);
      expect((await under(page, { x: c.x + c.width / 2, y: c.y + c.height / 2 })).is).toMatch(/multi-(clear|count|x)/);
      await clear.tap();
      await expect(page.locator('.multi-clear')).toHaveCount(0);
      await expect(status(page)).toHaveText(none);
      await expect(multi).toHaveAttribute('aria-pressed', 'true');
    });

  test('another notice that comes while Multi is on with cells selected stands clear of the count and the ✕ too', async ({ page }) => {
    await open(page);
    const multi = page.locator('.mode-btn.multi');
    await multi.tap();
    for (const cell of [4 * 9 + 1, 4 * 9 + 2]) {
      const c = await cellBox(page, cell);
      await page.touchscreen.tap(c.x, c.y);
    }
    await expect(page.locator('.multi-count')).toHaveText('2');
    await expect(page.locator('.toast')).toHaveCount(0);
    // Swap with nothing to swap says so, in the toast
    await page.locator('.edit-row button.swap-btn').tap();
    await expect(page.locator('.toast')).toContainText('No marks to swap');
    const at = await boxes(page);
    expect(meets(at.toast, at.multi), 'the toast covers the count and the ✕').toBe(false);
    for (const k of at.keys) expect(meets(at.toast, k), 'the toast covers a number key').toBe(false);
    expect(at.toast.y).toBeGreaterThanOrEqual(0);
    expect(at.toast.y + at.toast.height).toBeLessThanOrEqual(at.view);
  });
});

test.describe('laptop, 1280 x 800: the Multi switch', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('the Multi switch is for fingers: at a desk M switches it with no switch on the page', async ({ page }) => {
    await open(page);
    await expect(page.locator('.multi-switch')).toBeHidden();
    await page.locator('svg.board').focus();
    await page.keyboard.press('m');
    await expect(page.locator('svg.board')).toHaveAttribute('data-multiselect', 'true');
    await expect(page.locator('.multi-switch')).toBeHidden();
    await expect(page.locator('.mode-row > .mode-btn')).toHaveCount(4);
  });
});
