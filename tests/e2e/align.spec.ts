/**
 * The controls beside the board, in a real browser (src/ui/styles.css,
 * .side-main): wider than 860 px the board and the column beside it start
 * on one line, and where the board is taller than the controls are of
 * themselves, the number keys take the difference, so the Assist box ends
 * on the board's foot, to the pixel (the owner, 1 December 2026: "Shouldn't
 * the Assist box be flush with the border of the board?"). In a short
 * window, whose board is the shorter, the controls keep their own size.
 * The keys' height follows the board alone: a hint panel opening, the
 * pause, another day's daily's note change nothing in them.
 */
import { test, expect, Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Daily } from '../../src/content/dailies';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const dailies: Daily[] = JSON.parse(new TextDecoder().decode(readFileSync('src/content/dailies.json')));
const OLD = dailies.find((d) => d.date === '2026-10-30')!;

/** side by side: laptops and desktops, one window as narrow as leaves the board less than its 640 px, and the widest */
const SIZES = [
  [995, 1000],
  [1024, 768],
  [1180, 820],
  [1280, 720],
  [1280, 800],
  [1366, 768],
  [1440, 900],
  [1536, 864],
  [1728, 1117],
  [1866, 873],
  [1920, 1080],
  [2560, 1440]
] as const;

const welcomed = () => localStorage.setItem('sudokui-welcomed', '1');

/**
 * the board's and the controls' edges, and the controls' own height: the
 * menu row and the controls as they stand without their reach to the
 * board's foot (measured with it lifted for a moment)
 */
const edges = (page: Page) =>
  page.evaluate(() => {
    const box = (sel: string) => document.querySelector(sel)!.getBoundingClientRect();
    const main = document.querySelector<HTMLElement>('.side-main')!;
    const reach = main.style.minHeight;
    main.style.minHeight = '0px';
    const own = main.getBoundingClientRect().height;
    main.style.minHeight = reach;
    const [board, menu, controls, assist, key] = ['svg.board', '.menu-row', '.controls', '.assist-zone', '.num-btn'].map(box);
    return {
      boardTop: board.top,
      boardBottom: board.bottom,
      board: board.height,
      menuTop: menu.top,
      top: Math.min(menu.top, controls.top),
      assistBottom: assist.bottom,
      height: main.getBoundingClientRect().height,
      own,
      key: { width: key.width, height: key.height }
    };
  });

type Edges = Awaited<ReturnType<typeof edges>>;

/** what is out of line at one size: empty when the tops meet, and the feet meet wherever the board is the taller */
function misaligned(e: Edges, size: string) {
  const wrong: string[] = [];
  if (Math.abs(e.top - e.boardTop) > 1) wrong.push(`${size}: the controls start at ${e.top}, the board at ${e.boardTop}`);
  if (e.board > e.own + 1) {
    if (Math.abs(e.assistBottom - e.boardBottom) > 1) wrong.push(`${size}: the Assist box ends at ${e.assistBottom}, the board at ${e.boardBottom}`);
  } else if (Math.abs(e.height - e.own) > 0.5) wrong.push(`${size}: the controls, ${e.own} px of themselves, are ${e.height} px beside a ${e.board} px board`);
  if (e.key.height > e.key.width + 0.5) wrong.push(`${size}: a key is taller (${e.key.height}) than wide (${e.key.width})`);
  return wrong;
}

const sameKey = (a: Edges['key'], b: Edges['key']) => Math.abs(a.width - b.width) <= 0.5 && Math.abs(a.height - b.height) <= 0.5;

async function openHint(page: Page) {
  await page.keyboard.press('KeyH');
  await page.getByRole('dialog', { name: 'Use Hint?' }).getByRole('button', { name: 'Use Hint' }).click();
  await expect(page.locator('.side > .hint-panel')).toBeVisible();
}

test.describe('the controls beside the board', () => {
  test.use({ viewport: { width: 1920, height: 1080 } });

  test('start with the board and, wherever the board is taller than the controls, end with it', async ({ page }) => {
    test.setTimeout(60_000);
    await page.addInitScript(welcomed);
    await page.goto(`/#p=${EASY}`);
    await expect(page.locator('svg.board')).toBeVisible();
    const wrong: string[] = [];
    let flush = 0;
    for (const [width, height] of SIZES) {
      await page.setViewportSize({ width, height });
      const e = await edges(page);
      if (e.board > e.own + 1) flush++;
      wrong.push(...misaligned(e, `${width} x ${height}`));
    }
    expect(wrong).toEqual([]);
    // the reach is put to the test: at a desk's sizes the board is the taller
    expect(flush).toBeGreaterThanOrEqual(5);
  });

  for (const [width, height] of [
    [1280, 800],
    [1920, 1080]
  ] as const) {
    test(`at ${width} x ${height} the keys keep their size as a hint opens, and while paused`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.addInitScript(welcomed);
      await page.goto(`/#p=${EASY}`);
      await expect(page.locator('svg.board')).toBeVisible();
      const before = await edges(page);
      await openHint(page);
      const hinted = await edges(page);
      expect(sameKey(hinted.key, before.key), `${JSON.stringify(before.key)} then ${JSON.stringify(hinted.key)}`).toBe(true);
      // below the controls (a tall window) the panel moves nothing: the box still ends on the board's foot
      if (height > 900) expect(misaligned(hinted, 'with a hint')).toEqual([]);
      await page.locator('.hint-panel').getByRole('button', { name: 'Close' }).click();
      await page.getByRole('button', { name: 'Pause game' }).click();
      await expect(page.locator('.pause-card')).toBeVisible();
      const paused = await edges(page);
      expect(sameKey(paused.key, before.key)).toBe(true);
      expect(misaligned(paused, 'paused')).toEqual([]);
    });
  }

  test('another day’s daily: its note leads the column, and the keys keep the size they have without it', async ({ page }) => {
    await page.addInitScript(welcomed);
    await page.goto(`/daily/${OLD.date}`);
    const note = page.locator('.side > .past-daily');
    await expect(note).toBeVisible();
    const noted = await edges(page);
    expect(Math.abs((await note.boundingBox())!.y - noted.boardTop)).toBeLessThanOrEqual(1);
    await note.getByRole('button', { name: 'Hide this note' }).click();
    await expect(note).toHaveCount(0);
    const plain = await edges(page);
    expect(plain.board).toBeGreaterThan(plain.own + 1);
    expect(misaligned(plain, 'without the note')).toEqual([]);
    expect(sameKey(noted.key, plain.key), `${JSON.stringify(noted.key)} then ${JSON.stringify(plain.key)}`).toBe(true);
  });
});

test.describe('an iPad on its side, 1180 x 820', () => {
  test.use({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true });

  test('its taller touch controls line up with the board, or keep their own size', async ({ page }) => {
    await page.addInitScript(welcomed);
    await page.goto(`/#p=${EASY}`);
    await expect(page.locator('svg.board')).toBeVisible();
    expect(misaligned(await edges(page), '1180 x 820')).toEqual([]);
  });
});

/** the footer's dots that start or end a line: each must sit on one line with the links either side of it */
const strayDots = (page: Page) =>
  page.evaluate(() => {
    const stray: string[] = [];
    const mid = (el: Element) => {
      const r = el.getBoundingClientRect();
      return (r.top + r.bottom) / 2;
    };
    for (const dot of document.querySelectorAll<HTMLElement>('.app-footer [aria-hidden="true"]')) {
      if (!dot.getClientRects().length || dot.textContent!.trim() !== '·') continue;
      const [before, after] = [dot.previousElementSibling, dot.nextElementSibling];
      const line = mid(dot);
      for (const side of [before, after]) {
        if (!side) continue;
        const r = side.getBoundingClientRect();
        if (line < r.top || line > r.bottom) stray.push(`a dot ${side === before ? 'starts' : 'ends'} a line, beside “${(side as HTMLElement).innerText.trim()}”`);
      }
    }
    return stray;
  });

for (const [name, use] of [
  ['the desktop’s column', { viewport: { width: 1866, height: 873 } }],
  ['a 320 px phone', { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true }],
  ['a 390 px phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }],
  ['a 430 px phone', { viewport: { width: 430, height: 932 }, hasTouch: true, isMobile: true }],
  ['a tablet', { viewport: { width: 768, height: 1024 }, hasTouch: true, isMobile: true }]
] as const) {
  test.describe(`the footer on ${name}`, () => {
    test.use(use);

    test('no line of its links starts or ends with a dot, in English, Norwegian and Spanish', async ({ page }) => {
      await page.addInitScript(welcomed);
      for (const path of ['/', '/nb/', '/es/']) {
        await page.goto(`${path}#p=${EASY}`);
        await expect(page.locator('svg.board')).toBeVisible();
        expect(await strayDots(page), path).toEqual([]);
      }
    });
  });
}

test.describe('a tablet held upright, 768 x 1024', () => {
  test.use({ viewport: { width: 768, height: 1024 }, hasTouch: true, isMobile: true });

  test('the controls under the board are no wider than the board', async ({ page }) => {
    await page.addInitScript(welcomed);
    await page.goto(`/#p=${EASY}`);
    await expect(page.locator('svg.board')).toBeVisible();
    const board = (await page.locator('svg.board').boundingBox())!;
    const pad = (await page.locator('.numpad').boundingBox())!;
    expect(pad.x).toBeGreaterThanOrEqual(board.x - 0.5);
    expect(pad.x + pad.width).toBeLessThanOrEqual(board.x + board.width + 0.5);
  });
});
