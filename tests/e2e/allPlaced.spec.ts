/**
 * A number key with all nine of its digit on the board (a player's
 * suggestion of 4 December 2026; src/ui/Controls.tsx, styles.css
 * .num-btn.all-placed): the ninth copy, given or the player's, marks the
 * key with a dot under a muted digit and says so in its name; the key
 * still enters digits, by a tap and from the keyboard; taking a copy off
 * (Undo, Erase) or placing a tenth takes the mark away. In Corner and
 * Centre mode the key keeps it, in Colour mode, where the keys are
 * colours, there is none; a held key, its digit in the corner, shows no
 * dot until it is let go. The key keeps its size, and the dot clears the
 * digit and the Christmas stitch on the narrowest phone, in a short window
 * and beside the board where the keys give. The help (the ⓘ in the top
 * bar) says what the dot is.
 */
import { test, expect, Page, Locator } from '@playwright/test';
import { gameOnBoard } from './ready';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const SOLUTION = '483921657967345821251876493548132976729564138136798245372689514814253769695417382';
/** EASY's open cells whose solution is a 2: four of them, beside its five given 2s */
const TWOS = [...SOLUTION].flatMap((d, i) => (d === '2' && EASY[i] === '.' ? [i] : []));
/** an open cell whose solution is no 2: r1c1 */
const OTHER = 0;
/** EASY with those four 2s given as well: the 2 key is marked from the start */
const DONE2 = [...EASY].map((c, i) => (TWOS.includes(i) ? '2' : c)).join('');

async function open(page: Page, puzzle = EASY) {
  await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
  await page.goto(`/#p=${puzzle}`);
  await gameOnBoard(page, puzzle);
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

/** what the key draws: its dot (the ::after's content), its digit's ink against the theme's muted ink, and its box */
const drawn = (k: Locator) =>
  k.evaluate((el) => {
    const dot = getComputedStyle(el, '::after');
    const probe = document.createElement('span');
    probe.style.color = 'var(--muted)';
    document.body.append(probe);
    const muted = getComputedStyle(probe).color;
    probe.remove();
    const r = el.getBoundingClientRect();
    return { dot: dot.content !== 'none' && dot.content !== 'normal', muted: getComputedStyle(el).color === muted, width: r.width, height: r.height };
  });

/**
 * The room above and below the dot, in px: up to the foot of the digit's
 * ink (the baseline, where an empty inline block stands, and the font's
 * own measure of the glyph below it) and down to the inner edge of the
 * Christmas stitch (styles.css: 7% inside the key's padding box, 1.3 px
 * wide). The dot is the ::after's border, its centre at its top (it is
 * moved up and left by half its size), which is read from the padding box.
 */
const dotRoom = (k: Locator) =>
  k.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    const dot = getComputedStyle(el, '::after');
    const probe = document.createElement('span');
    probe.style.cssText = 'display:inline-block;width:0;height:0';
    el.append(probe);
    const baseline = probe.getBoundingClientRect().bottom - r.top;
    probe.remove();
    const pen = document.createElement('canvas').getContext('2d')!;
    pen.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    const inkFoot = baseline + pen.measureText(el.textContent!.trim()).actualBoundingBoxDescent;
    const edge = parseFloat(s.borderTopWidth);
    const stitch = edge + 0.93 * (r.height - 2 * edge) - 0.65;
    const radius = parseFloat(dot.borderTopWidth);
    const centre = edge + parseFloat(dot.top);
    const across = parseFloat(dot.left) + edge;
    return { toDigit: centre - radius - inkFoot, toStitch: stitch - centre - radius, centred: Math.abs(across - r.width / 2), radius };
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
      expect(marked.dot && marked.muted).toBe(true);
      // the same size as a plain key beside it
      const plain = await drawn(key(page, 3));
      expect(plain.dot || plain.muted).toBe(false);
      expect(marked.width).toBeCloseTo(plain.width, 1);
      expect(marked.height).toBeCloseTo(plain.height, 1);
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
      expect((await drawn(two)).dot).toBe(false);
    });

    test('Corner and Centre mode keep the mark, Colour mode shows none, a held key shows no dot, and the keyboard enters a marked key', async ({ page }) => {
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
      expect((await drawn(two)).dot).toBe(false);
      await press(page.locator('.mode-btn', { hasText: 'Digit' }), touch);
      await expect(two).toHaveClass(/all-placed/);
      // held in Digit mode, the key shows its digit in the corner, as the
      // mark it is about to enter, and no dot; let go, the dot is back
      await pick(page, 1, touch);
      const at = (await two.boundingBox())!;
      await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
      await page.mouse.down();
      await expect(two).toHaveClass(/held-corner/);
      await expect(two).toHaveClass(/all-placed/);
      expect((await drawn(two)).dot).toBe(false);
      await page.mouse.up();
      await expect(status).toHaveText('Row 1, column 2: empty, corner marks 2.');
      await expect(two).not.toHaveClass(/held-corner/);
      expect((await drawn(two)).dot).toBe(true);
      await page.keyboard.press('KeyW');
      // from the keyboard: the marked key focused, Enter puts a 2 in the selected cell
      await pick(page, OTHER, touch);
      await expect(status).toHaveText('Row 1, column 1: empty.');
      await two.focus();
      await page.keyboard.press('Enter');
      await expect(status).toHaveText('Row 1, column 1: 2.');
    });
  });
}

/* the dot's room, where the keys are smallest for their digit: the
   narrowest phones, a short window's 40 px keys, and beside the board at
   1536 x 730, where the keys give 60 px; the 2 is marked from the start */
for (const size of [
  { name: 'a 320 px phone', use: { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true } },
  { name: 'a 360 px phone', use: { viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true } },
  { name: 'a 390 px phone', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
  { name: 'a phone on its side', use: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true } },
  { name: '1280 x 800', use: { viewport: { width: 1280, height: 800 } } },
  { name: '1536 x 730', use: { viewport: { width: 1536, height: 730 } } }
]) {
  test.describe(`the dot under a marked key, ${size.name}`, () => {
    test.use(size.use);

    test('clears the digit and the stitch by 2 px or more, centred under the digit', async ({ page }) => {
      await open(page, DONE2);
      const two = key(page, 2);
      await expect(two).toHaveClass(/all-placed/);
      await expect(page.locator('.num-btn.all-placed')).toHaveCount(1);
      const room = await dotRoom(two);
      expect(room.radius, 'the dot is 4 px across or more').toBeGreaterThanOrEqual(2);
      expect(room.toDigit, 'room above the dot, to the digit').toBeGreaterThanOrEqual(2);
      expect(room.toStitch, 'room below the dot, to the stitch').toBeGreaterThanOrEqual(2);
      expect(room.centred).toBeLessThan(0.5);
    });
  });
}

test.describe('the help says what the dot is', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('its list of the buttons, the first thing in it, has a line for the number keys: a count, not a check', async ({ page }) => {
    await open(page, DONE2);
    await page.getByRole('button', { name: 'How to play, modes and shortcuts' }).click();
    const dialog = page.getByRole('dialog', { name: 'How to play sudokUI' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { level: 4 }).first()).toHaveText('What the buttons do');
    // the keys' own group of the legend: one entry, drawn as a key and a key with the dot
    const keys = dialog.getByRole('group', { name: 'Number keys', exact: true }).locator('.legend-entry');
    await expect(keys).toHaveCount(1);
    await expect(keys.locator('.legend-name')).toHaveText('Number keys');
    await expect(keys.locator('.key-copy .num-btn')).toHaveText(['4', '5']);
    const dot = keys.locator('.key-copy .num-btn.all-placed');
    await expect(dot).toHaveCount(1);
    expect(await dot.evaluate((k) => parseFloat(getComputedStyle(k, '::after').borderTopWidth))).toBeGreaterThanOrEqual(2);
    expect(await keys.locator('.key-copy .num-btn').first().evaluate((k) => getComputedStyle(k, '::after').content)).toBe('none');
    // what the dot is, in the entry's line; that it only counts, on a tap of the entry
    await expect(keys.locator('.legend-line')).toHaveText('A dot under a key’s digit: all nine of that digit are on the board.');
    await expect(keys.locator('.legend-line')).toBeVisible();
    await expect(keys.locator('.legend-more')).toBeHidden();
    await keys.getByRole('button', { name: 'Number keys', exact: true }).click();
    await expect(keys.locator('.legend-more p').first()).toBeVisible();
    await expect(keys.locator('.legend-more p').first()).toHaveText('It counts them, and does not check that they are right.');
  });
});
