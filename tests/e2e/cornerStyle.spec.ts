/**
 * "Corner marks", a choice of three, in a real browser, on the production
 * build (src/content/pencilLayout.ts CornerStyle, docs/pencil-marks.md):
 * the choice in Settings on a phone, three equal options, each a drawing
 * of a cell and a name, chosen by keys and kept across a reload; the board
 * in each choice, corner marks alone and beside a centre mark; a hint over
 * cells with corner marks drawing them on the 3×3 grid in every choice;
 * and the picture a player shares following the choice.
 */
import { test, expect, Page } from '@playwright/test';
import { encodePosition } from '../../src/state/positionCode';
import type { CellState } from '../../src/state/gameStore';
import { candidateLists } from '../../src/content/textGrid';
import { gameOnBoard } from './ready';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const SETTINGS = 'sudokui-settings-v1';

async function open(page: Page, hash = `#p=${EASY}`, settings: Record<string, unknown> = {}) {
  await page.addInitScript(
    ([key, settings]) => {
      localStorage.setItem('sudokui-welcomed', '1');
      // once: a reload keeps what the page itself stored
      if (!sessionStorage.getItem('seeded')) {
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem(key, JSON.stringify({ state: { confirmAssist: false, ...settings }, version: 3 }));
      }
    },
    [SETTINGS, settings] as const
  );
  await page.goto(`/${hash}`);
  await gameOnBoard(page);
}

/** the middle of a cell, on the page */
const cellAt = async (page: Page, cell: number) => {
  const box = (await page.locator('svg.board').boundingBox())!;
  const u = box.width / 908;
  return { x: box.x + (4 + (cell % 9) * 100 + 50) * u, y: box.y + (4 + Math.floor(cell / 9) * 100 + 50) * u };
};

/** the cell selected, alone (a click on the lone selected cell would take it off) */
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

/** the choice's three options in the open Settings dialog */
const options = (page: Page) =>
  page.getByRole('dialog', { name: 'Settings' }).getByRole('group', { name: 'Corner marks', exact: true }).getByRole('button');

async function choose(page: Page, name: string) {
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.locator('[data-section="pencil"]').click();
  const option = options(page).filter({ hasText: name });
  await option.click();
  await expect(option).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Settings' })).toHaveCount(0);
}

/** the 3×3 place of a digit, the board's own (src/ui/boardLayout.ts candX, candY) */
const grid = (d: number) => [22 + ((d - 1) % 3) * 28, 30 + Math.floor((d - 1) / 3) * 28];
/** Corners first: the corners, then the middle of the top and of the bottom (PERIMETER) */
const PERIMETER = [[21, 30], [79, 30], [21, 92], [79, 92], [50, 30], [50, 92]];
/** Two rows: each digit's own spot (keptSpot) */
const kept = (d: number) => (d <= 5 ? [[14, 32, 50, 68, 86][d - 1], 27] : [[15, 38.5, 61.5, 85][d - 6], 93]);

test.describe('the choice in Settings, on a phone', () => {
  test.use({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });

  test('three equal options of 44 px and more, 3×3 chosen at first, the chosen one marked without changing its size, chosen by keys and kept across a reload', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.locator('[data-section="pencil"]').click();
    const all = options(page);
    await expect(all.locator('span')).toHaveText(['3×3', 'Corners first', 'Two rows']);
    await expect(all.nth(0)).toHaveAttribute('aria-pressed', 'true');
    await expect(all.nth(1)).toHaveAttribute('aria-pressed', 'false');
    await expect(all.nth(2)).toHaveAttribute('aria-pressed', 'false');
    await all.nth(0).scrollIntoViewIfNeeded();
    const boxes = async () => Promise.all([0, 1, 2].map(async (k) => (await all.nth(k).boundingBox())!));
    const before = await boxes();
    for (const b of before) expect(b.height).toBeGreaterThanOrEqual(44);
    // equal, side by side on one line, inside the dialog
    expect(new Set(before.map((b) => Math.round(b.width))).size).toBe(1);
    expect(new Set(before.map((b) => Math.round(b.y))).size).toBe(1);
    for (const b of before) expect(b.x + b.width).toBeLessThanOrEqual(360 - 16);
    // each holds its drawing, a cell with the corner marks 1, 3, 5 and 8
    for (let k = 0; k < 3; k++) await expect(all.nth(k).locator('svg.corner-sample text')).toHaveText(['1', '3', '5', '8']);
    await page.screenshot({ path: test.info().outputPath('settings-phone.png') });
    // by keys: Tab to Corners first and Space, then Shift+Tab... to Two rows and Enter
    await all.nth(0).focus();
    await page.keyboard.press('Tab');
    await expect(all.nth(1)).toBeFocused();
    await page.keyboard.press('Space');
    await expect(all.nth(1)).toHaveAttribute('aria-pressed', 'true');
    await expect(all.nth(0)).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.press('Tab');
    await expect(all.nth(2)).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(all.nth(2)).toHaveAttribute('aria-pressed', 'true');
    await expect(all.nth(1)).toHaveAttribute('aria-pressed', 'false');
    // the chosen one is the same size as before
    expect((await boxes()).map((b) => [b.x, b.y, b.width, b.height].map(Math.round))).toEqual(before.map((b) => [b.x, b.y, b.width, b.height].map(Math.round)));
    await page.screenshot({ path: test.info().outputPath('settings-phone-two-rows.png') });
    expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).state.cornerStyle, SETTINGS)).toBe('twoRows');
    // kept across a reload
    await page.reload();
    await gameOnBoard(page);
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.locator('[data-section="pencil"]').click();
    await expect(options(page).nth(2)).toHaveAttribute('aria-pressed', 'true');
    await expect(options(page).nth(0)).toHaveAttribute('aria-pressed', 'false');
  });

  // a name that wraps to two lines (Coins d’abord at 360 px, Corners first
  // at 320) does not push its own drawing up or down: the three drawings
  // stand on one top line, and so do the names under them
  const NAMED = { en: 'Settings', nb: 'Innstillinger', es: 'Ajustes', de: 'Einstellungen', fr: 'Paramètres' } as const;
  for (const [lang, width] of [['fr', 360], ['nb', 360], ['es', 360], ['de', 360], ['en', 320]] as const) {
    test(`the three drawings, and the three names, each on one line, in ${lang} at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 780 });
      await open(page, `#p=${EASY}`, { lang });
      await page.getByRole('button', { name: NAMED[lang] }).first().click();
      await page.locator('[data-section="pencil"]').click();
      const choice = page.getByRole('dialog', { name: NAMED[lang] }).locator('.corner-choice');
      await choice.scrollIntoViewIfNeeded();
      const tops = async (sel: string) => Promise.all([0, 1, 2].map(async (k) => (await choice.locator(sel).nth(k).boundingBox())!.y));
      const drawings = await tops('svg.corner-sample');
      const names = await tops('button > span');
      for (const y of [...drawings.slice(1)]) expect(Math.abs(y - drawings[0]), lang).toBeLessThanOrEqual(1);
      for (const y of [...names.slice(1)]) expect(Math.abs(y - names[0]), lang).toBeLessThanOrEqual(1);
      // The new full-width panel can fit all labels. Also exercise a
      // narrow label column so the alignment is checked with wrapping.
      await page.addStyleTag({ content: '.corner-choice button > span {max-width: 5em}' });
      for (const sel of ['svg.corner-sample', 'button > span']) {
        const y = await tops(sel);
        expect(Math.max(...y) - Math.min(...y), lang).toBeLessThanOrEqual(1);
      }
      const lines = await choice.locator('button > span').evaluateAll((spans) => spans.map((s) => Math.round(s.getBoundingClientRect().height / parseFloat(getComputedStyle(s).lineHeight))));
      expect(Math.max(...lines), lang).toBeGreaterThan(1);
    });
  }
});

test('centre marks stay in one line from four through nine and after the last corner disappears', async ({ page }) => {
  await open(page);
  await select(page, 0);
  for (let d = 1; d <= 9; d++) {
    await page.keyboard.press(`Control+Digit${d}`);
    if (d < 4) continue;
    const marks = await marksIn(page, 0);
    expect(marks.map((m) => m.text)).toEqual(['123456789'.slice(0, d)]);
    expect(marks[0].x).toBe(50);
    if (d === 5) {
      await page.keyboard.press('Shift+Digit9');
      const mixed = await marksIn(page, 0);
      expect(mixed.map((m) => m.text)).toEqual(['9', '12345']);
      expect(mixed[1]).toEqual(marks[0]);
      await page.keyboard.press('Shift+Digit9');
      expect(await marksIn(page, 0)).toEqual(marks);
    }
  }
});

test('Fill once writes long centre lines in cells with and without corner marks', async ({ page }) => {
  // r4c8 and r4c9 have identical candidates. Only r4c9 has a corner 3.
  const cells: CellState[] = [...EASY].map((c, i) => ({
    given: c !== '.', value: Number(c) || 0, corner: i === 35 ? 1 << 2 : 0, center: 0, excluded: 0, colors: []
  }));
  await open(page, `#s=${encodePosition(cells, false)}`, { materializeLayer: 'center' });
  await page.getByRole('button', { name: 'Fill once', exact: true }).click();
  const alone = await marksIn(page, 34);
  const mixed = await marksIn(page, 35);
  expect(alone.map((m) => m.text)).toEqual(['34567']);
  expect(mixed.map((m) => m.text)).toEqual(['3', '34567']);
  expect(mixed[1]).toEqual(alone[0]);
  expect((await marksIn(page, 37)).map((m) => m.text)).toEqual(['123459']);
});

test.describe('the board in each choice', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('corner marks alone and beside a centre mark: 3×3 as ever, and with Corners first and Two rows never in the middle, nor moved by the centre mark', async ({ page }) => {
    await open(page);
    const status = page.locator('#board-status');
    const c = await cellAt(page, 0);
    await page.mouse.click(c.x, c.y);
    for (const d of [1, 3, 5, 8]) await page.keyboard.press(`Shift+Digit${d}`);
    await expect(status).toContainText('Row 1, column 1: empty, corner marks 1 3 5 8.');
    const want: Record<string, number[][]> = {
      '3×3': [1, 3, 5, 8].map(grid),
      'Corners first': PERIMETER.slice(0, 4),
      'Two rows': [1, 3, 5, 8].map(kept)
    };
    for (const name of ['Corners first', 'Two rows', '3×3']) {
      await choose(page, name);
      const alone = await marksIn(page, 0);
      expect(alone.map((t) => t.text)).toEqual(['1', '3', '5', '8']);
      expect(alone.map((t) => [t.x, t.y]), name).toEqual(want[name]);
      await select(page, 0);
      await page.keyboard.press('Control+Digit6');
      await expect(status).toContainText('centre marks 6.');
      const beside = await marksIn(page, 0);
      expect(beside.map((t) => t.text)).toEqual(['1', '3', '5', '8', '6']);
      // the 3×3 takes them round the edge beside the line; the other two leave them where they were
      expect(beside.slice(0, 4).map((t) => [t.x, t.y]), name).toEqual(name === '3×3' ? PERIMETER.slice(0, 4) : want[name]);
      await page.screenshot({ path: test.info().outputPath(`board-${name.replace(/\W+/g, '-')}.png`), clip: { x: c.x - 80, y: c.y - 80, width: 300, height: 160 } });
      await page.keyboard.press('Control+Digit6');
      await expect(status).toContainText('Row 1, column 1: empty, corner marks 1 3 5 8.');
      await page.keyboard.press('Escape');
    }
  });

  test('a hint over cells with corner marks draws them on the 3×3 grid in every choice, and every other cell by the choice', async ({ page }) => {
    // every empty cell holds its candidates as corner marks
    const cells: CellState[] = [...EASY].map((ch) => ({ given: ch !== '.', value: ch === '.' ? 0 : Number(ch), corner: 0, center: 0, excluded: 0, colors: [] }));
    const cands = candidateLists(cells, true, 'unknown');
    cells.forEach((cell, i) => (cell.corner = cands[i]));
    const empty = cells.flatMap((cell, i) => (cell.value ? [] : [i]));
    await open(page, `#s=${encodePosition(cells, false)}`);
    await page.getByRole('button', { name: 'Hint', exact: true }).click();
    // the marks are the candidates left: hints read them so
    await page.getByRole('button', { name: /^They are my remaining candidates/ }).click();
    await page.getByRole('button', { name: 'Show me' }).click();
    await expect(page.locator('.hint-panel')).toBeVisible();
    const drawn = async () => Object.fromEntries(await Promise.all(empty.map(async (i) => [i, await marksIn(page, i)] as const)));
    const atGrid = (marks: { text: string; x: number; y: number; size: number }[]) =>
      marks.length > 0 && marks.every((t) => t.size === 23 && t.text.length === 1 && grid(Number(t.text))[0] === t.x && grid(Number(t.text))[1] === t.y);
    const by: Record<string, Record<number, { text: string; x: number; y: number; size: number }[]>> = {};
    for (const name of ['3×3', 'Corners first', 'Two rows']) {
      await page.getByRole('button', { name: 'Settings' }).click();
      await page.locator('[data-section="pencil"]').click();
      await options(page).filter({ hasText: name }).click();
      await page.keyboard.press('Escape');
      await expect(page.locator('.hint-panel')).toBeVisible();
      by[name] = await drawn();
      await page.screenshot({ path: test.info().outputPath(`hint-${name.replace(/\W+/g, '-')}.png`) });
    }
    // the cells the hint marks: on the 3×3 grid with Corners first and Two rows too, and the same as with 3×3
    const marked = empty.filter((i) => atGrid(by['Two rows'][i]));
    expect(marked.length).toBeGreaterThan(0);
    for (const i of marked) {
      expect(by['Corners first'][i], `r${Math.floor(i / 9) + 1}c${(i % 9) + 1}`).toEqual(by['3×3'][i]);
      expect(by['Two rows'][i]).toEqual(by['3×3'][i]);
    }
    expect(empty.filter((i) => atGrid(by['Corners first'][i]))).toEqual(marked);
    // and every other cell by the choice: 3×3 on the grid, the others not
    const rest = empty.filter((i) => !marked.includes(i));
    expect(rest.length).toBeGreaterThan(30);
    for (const i of rest) {
      expect(atGrid(by['3×3'][i])).toBe(true);
      expect(by['Two rows'][i].every((t) => t.size === 19)).toBe(true);
      expect(by['Corners first'][i].every((t) => t.size === 21 || t.size === 19)).toBe(true);
    }
  });
});

test.describe('the picture a player shares', () => {
  test.use({ viewport: { width: 1280, height: 900 } });

  test('follows the choice, as the board does', async ({ page }) => {
    await open(page);
    const c = await cellAt(page, 0);
    await page.mouse.click(c.x, c.y);
    for (const d of [1, 3, 5, 8]) await page.keyboard.press(`Shift+Digit${d}`);
    await page.keyboard.press('Escape');
    /** the classes and places of r1c1's marks in the picture, in the picture's own cell units */
    const pictured = async () => {
      await page.locator('.menu-row button', { hasText: 'Share' }).click();
      const modal = page.getByRole('dialog', { name: 'Share this puzzle' });
      await modal.getByRole('radio', { name: 'My position', exact: true }).check();
      await modal.getByRole('radio', { name: 'Picture', exact: true }).check();
      const src = (await modal.locator('.share-image-preview').getAttribute('src'))!;
      const svg = decodeURIComponent(src.replace(/^data:image\/svg\+xml;utf8,/, ''));
      await page.keyboard.press('Escape');
      await expect(modal).toHaveCount(0);
      return [...svg.replace(/<mask [\s\S]*?<\/mask>/g, '').matchAll(/<text x="([\d.]+)" y="([\d.]+)" class="(cc|ce|ck)"[^>]*>(\d)<\/text>/g)]
        .filter((m) => Number(m[1]) < 84 && Number(m[2]) < 84)
        .map((m) => [m[4], m[3], Math.round(((Number(m[1]) - 24) / 0.6) * 10) / 10, Math.round(((Number(m[2]) - 24) / 0.6) * 10) / 10]);
    };
    const pics: Record<string, (string | number)[][]> = {};
    for (const name of ['3×3', 'Corners first', 'Two rows']) {
      await choose(page, name);
      pics[name] = await pictured();
    }
    expect(pics['3×3'].map((m) => m.slice(0, 2))).toEqual([1, 3, 5, 8].map((d) => [String(d), 'cc']));
    expect(pics['Corners first']).toEqual([1, 3, 5, 8].map((d, k) => [String(d), 'ce', ...PERIMETER[k]]));
    expect(pics['Two rows']).toEqual([1, 3, 5, 8].map((d) => [String(d), 'ck', ...kept(d)]));
  });
});
