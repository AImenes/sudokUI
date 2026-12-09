/**
 * The Import dialog shows a pasted puzzle's level and HoDoKu rating before
 * it is loaded (src/ui/importRating.ts; suggested by a player's video, who
 * pasted puzzles only to read their rating), in a real browser: the line
 * under the box says what the top bar says once the puzzle is loaded, for
 * an f-puzzles link and for the 81 characters, and for a player without
 * uniqueness the figure without it, marked as the top bar marks it; it
 * names no technique; an earlier paste's rating never shows under a later
 * one; "Rating…" shows while a slow one is worked out; an edit that leaves
 * the same puzzle keeps the line; Load's refusal takes the line's place;
 * closed without loading, the game on the board is as it was, no start
 * counted, and the one thing sent is a line per puzzle rated, the level
 * shown and nothing of the puzzle, once while the page is open; the line
 * keeps its room, so the Load button never moves under the pointer, on a
 * 320 px phone in the light and the dark theme; and with the difficulty
 * hidden there is no line at all.
 *
 * Once a figure shows, and only then, a quiet link at the far end of
 * Load's row saves the rating gauge as a picture for a video's thumbnail
 * (src/ui/gaugeImage.ts): a PNG made on the device, of the size the app
 * makes it, transparent, the level and the figure the line shows; one
 * share line of its own kind and nothing more; offline it still saves and
 * nothing is sent; the Share dialog's footer tick takes sudokui.app off
 * it too; and nothing in the dialog moves as it appears. The link is as
 * wide as its words, on one line beside Load in each language at 320 px,
 * so a tap that just misses Load saves nothing and counts nothing. On a
 * phone zoomed to 150% or 200%, where its words no longer fit beside Load,
 * it takes a line of its own under Load, its words whole, and Load and the
 * line still stay where they were. On a
 * phone whose share sheet takes files it hands the picture to the sheet,
 * straight from the tap, as the board's picture goes; and where the
 * browser cannot make the picture there is no link at all.
 */
import { test, expect, Page, Download, Locator } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { gaugeSvg, GAUGE_SCALE, type GaugePicture } from '../../src/ui/gaugeImage';
import { svgSize } from '../../src/content/boardImage';
import { parseGrid, gridToString } from '../../src/engine/board';
import { solve, countSolutions } from '../../src/engine/bruteForce';
import { compressToBase64 } from '../../src/content/lzString';
import { TECHS } from '../../src/engine/ratings';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
/** a Hard puzzle (rated 1348 when written) */
const HARD = '...6..9.1..95....4....4985..241....5....3....9....546..7549....3....12..1.2..3...';
/** the Washington Post puzzle of November 2026: Unfair 1322 with uniqueness, Extreme 2226 without */
const WAPO = '.4......1...7.5...9...3.........15.6.....2..8.79......4.2....3...53..8...9..4...7';
/** AI Escargot: the worker takes about a second over it */
const ESCARGOT = '1....7.9..3..2...8..96..5....53..9...1..8...26....4...3......1..4......7..7...3..';
/** givens taken away from EASY until a second solution appears: Load refuses it */
const SEVERAL = (() => {
  let p = EASY;
  for (let i = 0; countSolutions(parseGrid(p)!, 2) < 2; i++) if (p[i] !== '.') p = p.slice(0, i) + '.' + p.slice(i + 1);
  return p;
})();
const PLAIN_NOTE = 'Rated without uniqueness techniques, as you play.';

/** an f-puzzles link to a classic, its payload as f-puzzles' export writes it */
const fpuzzlesLink = (puzzle: string) =>
  `https://www.f-puzzles.com/?load=${compressToBase64(
    JSON.stringify({
      size: 9,
      title: 'Pasted to read its rating',
      grid: Array.from({ length: 9 }, (_, r) =>
        Array.from({ length: 9 }, (_, c) => {
          const ch = puzzle[r * 9 + c];
          return ch === '.' ? {} : { value: Number(ch), given: true };
        })
      )
    })
  )}`;

const RATED = /^(Easy|Medium|Hard|Unfair|Extreme) · HoDoKu \d+$/;

const dialog = (page: Page) => page.getByRole('dialog', { name: 'Import a puzzle' });
const line = (page: Page) => dialog(page).locator('.import-rating');
const badge = (page: Page) => page.locator('.game-meta .level-badge');
const score = (page: Page) => page.locator('.game-meta .score-btn strong');

const welcomed = () => localStorage.setItem('sudokui-welcomed', '1');

/** the quiet link that saves the gauge as a picture */
const save = (page: Page) => dialog(page).getByRole('button', { name: 'Save as a picture' });
const SAVE_CONTROL = '.import-save';

/** the control's box and its words' box, and how many lines its words take: a control as wide as its words, and no wider */
const hugOf = (page: Page) =>
  page.locator(SAVE_CONTROL).evaluate((el) => {
    const r = el.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(el);
    const words = range.getBoundingClientRect();
    const lines = new Set([...range.getClientRects()].map((x) => Math.round(x.top))).size;
    return { left: r.left, right: r.right, wordsLeft: words.left, wordsRight: words.right, lines };
  });

/** every request to the app's API from now on, answered here so nothing reaches a server, and the lines sent to the counting route */
async function watchApi(page: Page) {
  const calls: string[] = [];
  const lines: Record<string, unknown>[] = [];
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    calls.push(url.pathname);
    if (url.pathname === '/api/t') lines.push(...JSON.parse(route.request().postData() ?? '[]'));
    await route.fulfill({ status: 204 });
  });
  return { calls, lines };
}

/** a rating shown, as the counting route gets it: the level and where the app ran, nothing else */
const ratedLine = (band: string) => ({ event: 'rated', band, bucket: 0, standalone: false, version: expect.any(String), source: 'tab' });

/** the PNG a download holds: its size, and the alpha of its four corners */
async function pngOf(download: Download) {
  const bytes = readFileSync((await download.path())!);
  expect([...bytes.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const png = PNG.sync.read(bytes);
  const alpha = (x: number, y: number) => png.data[(y * png.width + x) * 4 + 3];
  const w = png.width - 1;
  const h = png.height - 1;
  let drawn = 0;
  for (let i = 3; i < png.data.length; i += 4) if (png.data[i] > 0) drawn++;
  return { width: png.width, height: png.height, corners: [alpha(0, 0), alpha(w, 0), alpha(0, h), alpha(w, h)], drawn: drawn / (png.width * png.height) };
}

/** the picture's size in pixels, as the app makes it for a line */
function sizeOf(p: GaugePicture) {
  const { width, height } = svgSize(gaugeSvg(p));
  return { width: Math.round(width * GAUGE_SCALE), height: Math.round(height * GAUGE_SCALE) };
}

async function openImport(page: Page) {
  await page.locator('.menu-row button', { hasText: 'Import' }).click();
  await expect(dialog(page)).toBeVisible();
}

/** every text the rating line shows from now on, as the page draws it, with what the box held at that moment */
async function watchLine(page: Page) {
  await line(page).evaluate((el) => {
    const seen: { box: string; line: string }[] = ((window as any).__lineTexts = []);
    const box = el.closest('.modal')!.querySelector('textarea')!;
    new MutationObserver(() => seen.push({ box: box.value, line: el.textContent ?? '' })).observe(el, { subtree: true, childList: true, characterData: true });
  });
  return () => page.evaluate(() => (window as any).__lineTexts as { box: string; line: string }[]);
}

/** the game as it is saved: what it is and its board */
const savedGame = (page: Page) =>
  page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('sudokui-game-v1') ?? '{}').state ?? {};
    return JSON.stringify({ info: state.info, cells: state.cells, setAside: state.setAside, custom: state.custom });
  });

test('the line shows the level and rating the top bar shows once loaded, from an f-puzzles link and from the 81 characters', async ({ page }) => {
  await page.addInitScript(welcomed);
  await page.goto(`/#p=${EASY}`);
  await expect(page.locator('svg.board')).toBeVisible();
  for (const text of [fpuzzlesLink(HARD), WAPO]) {
    await openImport(page);
    await expect(line(page)).toHaveAttribute('aria-live', 'polite');
    await expect(line(page)).toBeEmpty();
    await dialog(page).locator('textarea').fill(text);
    await expect(line(page)).toHaveText(RATED, { timeout: 15_000 });
    const [level, figure] = (await line(page).textContent())!.split(' · HoDoKu ');
    await dialog(page).getByRole('button', { name: 'Load puzzle' }).click();
    await expect(dialog(page)).toBeHidden();
    await expect(badge(page)).toHaveText(level);
    await expect(score(page)).toHaveText(figure);
    await expect(page.locator('.game-meta .rating-pending')).toHaveCount(0);
  }
  // the Washington Post's, as the board has it with uniqueness
  await expect(badge(page)).toHaveText('Unfair');
  await expect(score(page)).toHaveText('1322');
});

test('for a player without uniqueness, the figure without it, as the board shows it', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('sudokui-welcomed', '1');
    if (!localStorage.getItem('sudokui-settings-v1')) localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { useUniqueness: false }, version: 2 }));
  });
  await page.goto(`/#p=${EASY}`);
  await expect(page.locator('svg.board')).toBeVisible();
  await openImport(page);
  await dialog(page).locator('textarea').fill(WAPO);
  // not HoDoKu's own figure (HoDoKu says 1322): marked as the top bar
  // marks it, the note in the title and for a screen reader
  await expect(line(page)).toHaveText(`Extreme · HoDoKu 2226* ${PLAIN_NOTE}`, { timeout: 15_000 });
  await expect(line(page).locator('.rating-own')).toHaveText('*');
  await expect(line(page).locator('.rating-own')).toHaveAttribute('aria-hidden', 'true');
  await expect(line(page)).toHaveAttribute('title', PLAIN_NOTE);
  await dialog(page).getByRole('button', { name: 'Load puzzle' }).click();
  await expect(dialog(page)).toBeHidden();
  await expect(badge(page)).toHaveText('Extreme');
  await expect(score(page)).toHaveText('2226');
  await expect(page.locator('.game-meta .score-btn .rating-own')).toHaveText('*');
  await expect(page.locator('.game-meta .score-btn')).toHaveAttribute('title', /^Rated without uniqueness techniques, as you play\. /);
  // a puzzle whose path takes no uniqueness step: HoDoKu's figure, unmarked
  await openImport(page);
  await dialog(page).locator('textarea').fill(EASY);
  await expect(line(page)).toHaveText(RATED, { timeout: 15_000 });
  await expect(line(page).locator('.rating-own')).toHaveCount(0);
  await expect(line(page)).not.toHaveAttribute('title');
});

test('closed without loading, the game is as it was: no start counted, a line per puzzle rated and nothing else sent, no technique named, no earlier paste shown', async ({ page }) => {
  // every request to the app's API, answered here so nothing reaches a server
  const { calls, lines } = await watchApi(page);
  await page.addInitScript(welcomed);
  await page.goto(`/#p=${EASY}`);
  await expect(page.locator('svg.board')).toBeVisible();
  // a game under way: its first move, whose start line goes after a second
  const cell = EASY.indexOf('.');
  const solution = gridToString(solve(parseGrid(EASY)!)!);
  const box = (await page.locator('svg.board').boundingBox())!;
  const size = box.width / 9;
  await page.mouse.click(box.x + ((cell % 9) + 0.5) * size, box.y + (Math.floor(cell / 9) + 0.5) * size);
  await page.keyboard.press(`Digit${solution[cell]}`);
  await expect.poll(() => lines.filter((l) => l.event === 'started').length).toBe(1);
  await expect.poll(() => savedGame(page)).toContain(`"value":${solution[cell]}`);
  const before = await savedGame(page);
  const [chipLevel, chipScore] = [await badge(page).textContent(), await score(page).textContent()];
  const sent = calls.length;
  const linesBefore = lines.length;

  await openImport(page);
  const shown = await watchLine(page);
  const box2 = dialog(page).locator('textarea');
  const link = fpuzzlesLink(HARD);
  await box2.fill(link);
  await expect(line(page)).toHaveText(RATED, { timeout: 15_000 });
  const hard = (await line(page).textContent())!;
  const wapo = 'Unfair · HoDoKu 1322';
  expect(hard).not.toBe(wapo);
  // nothing in the dialog names a technique, or says more than the level and the figure
  const words = await dialog(page).innerText();
  for (const tech of Object.values(TECHS)) expect(words, tech.name).not.toContain(tech.name);
  // pastes over pastes, some while the one before is still being rated:
  // whenever the line shows a rating, it is the rating of what the box holds
  // at that moment, never an earlier paste's
  await box2.fill(WAPO);
  await page.waitForTimeout(350);
  await box2.fill(link);
  await page.waitForTimeout(350);
  await box2.fill(WAPO);
  await page.waitForTimeout(50);
  await box2.fill(link);
  await box2.fill(WAPO);
  await expect(line(page)).toHaveText(wapo, { timeout: 15_000 });
  await page.waitForTimeout(1500);
  await expect(line(page)).toHaveText(wapo);
  const ratingOf: Record<string, string> = { [link]: hard, [WAPO]: wapo };
  for (const s of (await shown()).filter((s) => RATED.test(s.line))) expect(s.line, `under ${s.box.slice(0, 40)}…`).toBe(ratingOf[s.box]);
  // a puzzle the worker takes a second over says it is rating meanwhile, with no control to save a picture and nothing counted yet
  await box2.fill(ESCARGOT);
  await expect(line(page)).toHaveText('Rating…', { timeout: 5_000 });
  await expect(line(page)).toHaveAttribute('aria-busy', 'true');
  await expect(dialog(page).locator(SAVE_CONTROL)).toHaveCount(0);
  await expect(line(page)).toHaveText(RATED, { timeout: 15_000 });
  await expect(line(page)).not.toHaveAttribute('aria-busy');
  const escargot = (await line(page).textContent())!.split(' · ')[0];

  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
  // a moment for anything that would go: a start line waits a second for company
  await page.waitForTimeout(1500);
  // the one thing sent: a line for each puzzle rated, once each however often it was pasted, with the level shown and
  // nothing of the puzzle
  expect(calls.slice(sent).every((c) => c === '/api/t')).toBe(true);
  expect(lines.slice(linesBefore)).toEqual([ratedLine(hard.split(' · ')[0]), ratedLine('Unfair'), ratedLine(escargot)]);
  for (const what of [EASY, HARD, WAPO, ESCARGOT, 'HoDoKu', 'score', 'f-puzzles', 'puzzle']) expect(JSON.stringify(lines.slice(linesBefore))).not.toContain(what);
  expect(lines.filter((l) => l.event === 'started')).toHaveLength(1);
  expect(await savedGame(page)).toBe(before);
  await expect(badge(page)).toHaveText(chipLevel!);
  await expect(score(page)).toHaveText(chipScore!);
  await expect(page.locator('.set-aside')).toHaveCount(0);
});

for (const theme of ['light', 'dark'] as const) {
  test.describe(`on a 320 px phone, in the ${theme} theme`, () => {
    test.use({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true });

    test('the line fits on its one line, reads clearly, and the Load button stays where it was as it fills', async ({ page }) => {
      await page.addInitScript((theme) => {
        localStorage.setItem('sudokui-welcomed', '1');
        localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { theme, themePicked: true }, version: 2 }));
      }, theme);
      await page.goto(`/#p=${EASY}`);
      await expect(page.locator('svg.board')).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await openImport(page);
      const load = dialog(page).getByRole('button', { name: 'Load puzzle' });
      const scan = dialog(page).getByRole('heading', { name: 'Scan a photo' });
      const at = await load.boundingBox();
      const scanAt = await scan.boundingBox();
      const empty = (await line(page).boundingBox())!;
      await expect(dialog(page).locator(SAVE_CONTROL)).toHaveCount(0);
      await dialog(page).locator('textarea').fill(WAPO);
      await expect(line(page)).toHaveText('Unfair · HoDoKu 1322', { timeout: 15_000 });
      await expect(save(page)).toBeVisible();
      // the line, Load and what follows Load stay where they were as the line fills and the control comes
      expect(await load.boundingBox()).toEqual(at);
      expect(await scan.boundingBox()).toEqual(scanAt);
      const full = (await line(page).boundingBox())!;
      expect(full).toEqual(empty);
      // the control: on Load's row, after it, inside the dialog, no taller than Load, smaller words, no fill, muted
      // ink that reads at 4.5:1 or better, so the note, the box and Load come first to the eye
      const quiet = await save(page).evaluate((el) => {
        const loadEl = el.parentElement!.querySelector('button')!;
        const modal = el.closest('.modal')!;
        const r = el.getBoundingClientRect();
        const l = loadEl.getBoundingClientRect();
        const m = modal.getBoundingClientRect();
        const cs = getComputedStyle(el);
        const ls = getComputedStyle(loadEl);
        const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
        const lum = (c: string) => {
          const [r, g, b] = rgb(c).map((v) => {
            const s = v / 255;
            return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const a = lum(cs.color);
        const b = lum(getComputedStyle(modal).backgroundColor);
        return {
          afterLoad: loadEl.compareDocumentPosition(el) === Node.DOCUMENT_POSITION_FOLLOWING,
          besideLoad: r.left >= l.right && r.top >= l.top - 1 && r.bottom <= l.bottom + 1,
          inside: r.left >= m.left && r.right <= m.right,
          smaller: parseFloat(cs.fontSize) < parseFloat(ls.fontSize),
          fill: cs.backgroundColor,
          underlined: cs.textDecorationLine.includes('underline'),
          contrast: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05),
          sideways: modal.scrollWidth > modal.clientWidth || document.documentElement.scrollWidth > window.innerWidth
        };
      });
      expect(quiet).toMatchObject({ afterLoad: true, besideLoad: true, inside: true, smaller: true, fill: 'rgba(0, 0, 0, 0)', underlined: true, sideways: false });
      expect(quiet.contrast).toBeGreaterThanOrEqual(4.5);
      // as wide as its words and no wider, on one line
      const hug = await hugOf(page);
      expect(hug.lines).toBe(1);
      expect(hug.wordsLeft - hug.left).toBeLessThanOrEqual(1);
      expect(hug.right - hug.wordsRight).toBeLessThanOrEqual(1);
      // one line, inside the dialog, nothing scrolling sideways
      const fit = await line(page).evaluate((el) => {
        const modal = el.closest('.modal')!;
        const lineHeight = parseFloat(getComputedStyle(el).lineHeight);
        const r = el.getBoundingClientRect();
        const m = modal.getBoundingClientRect();
        return { lines: Math.round(r.height / lineHeight), inside: r.left >= m.left && r.right <= m.right, sideways: modal.scrollWidth > modal.clientWidth || document.documentElement.scrollWidth > window.innerWidth };
      });
      expect(fit).toEqual({ lines: 1, inside: true, sideways: false });
      // its muted ink against the dialog's panel reads at 4.5:1 or better
      const contrast = await line(page).evaluate((el) => {
        const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
        const lum = (c: string) => {
          const [r, g, b] = rgb(c).map((v) => {
            const s = v / 255;
            return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const a = lum(getComputedStyle(el).color);
        const b = lum(getComputedStyle(el.closest('.modal')!).backgroundColor);
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      });
      expect(contrast).toBeGreaterThanOrEqual(4.5);
    });
  });
}

for (const { lang, root, menu, title, label } of [
  { lang: 'Norwegian', root: '/nb/', menu: 'Importer', title: 'Importer en oppgave', label: 'Lagre bilde' },
  { lang: 'Spanish', root: '/es/', menu: 'Importar', title: 'Importar un sudoku', label: 'Guardar imagen' }
]) {
  test.describe(`on a 320 px phone, in ${lang}`, () => {
    test.use({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true });

    test("the link's words fit on one line beside Load, the link as wide as they are, and nothing moves as it comes", async ({ page }) => {
      await watchApi(page);
      await page.addInitScript(welcomed);
      await page.goto(`${root}#p=${EASY}`);
      await expect(page.locator('svg.board')).toBeVisible();
      await page.locator('.menu-row button', { hasText: menu }).click();
      const modal = page.getByRole('dialog', { name: title });
      await expect(modal).toBeVisible();
      const load = modal.locator('.hint-actions button').first();
      const scan = modal.locator('h4.setting-group');
      const rating = modal.locator('.import-rating');
      const at = { load: await load.boundingBox(), scan: await scan.boundingBox(), line: await rating.boundingBox() };
      await modal.locator('textarea').fill(WAPO);
      await expect(rating).toHaveText(/ · HoDoKu 1322$/, { timeout: 15_000 });
      const control = modal.getByRole('button', { name: label });
      await expect(control).toBeVisible();
      expect(await load.boundingBox()).toEqual(at.load);
      expect(await scan.boundingBox()).toEqual(at.scan);
      expect(await rating.boundingBox()).toEqual(at.line);
      const hug = await hugOf(page);
      expect(hug.lines).toBe(1);
      expect(hug.wordsLeft - hug.left).toBeLessThanOrEqual(1);
      expect(hug.right - hug.wordsRight).toBeLessThanOrEqual(1);
      // after Load, inside the dialog, nothing scrolling sideways
      const l = (await load.boundingBox())!;
      const m = (await modal.boundingBox())!;
      expect(hug.left).toBeGreaterThan(l.x + l.width);
      expect(hug.right).toBeLessThanOrEqual(m.x + m.width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    });
  });
}

/**
 * Where Load's row, the line and the link are, from the box's top and the
 * dialog's left edge, so a dialog that scrolls as the box is filled reads
 * the same; and whether anything runs past the box's right edge, which is
 * the dialog's content edge
 */
const rowOf = (modal: Locator) =>
  modal.evaluate((m) => {
    const box = m.querySelector('textarea')!.getBoundingClientRect();
    const at = (el: Element | null) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: Math.round((r.left - box.left) * 10) / 10, y: Math.round((r.top - box.top) * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, right: r.right };
    };
    const link = m.querySelector('.import-save');
    let lines = 0;
    if (link) {
      const range = document.createRange();
      range.selectNodeContents(link);
      lines = new Set([...range.getClientRects()].map((x) => Math.round(x.top))).size;
    }
    const [load, line] = [at(m.querySelector('.import-actions > button')), at(m.querySelector('.import-rating'))];
    return { load, line, link: at(link), lines, edge: box.right, sideways: document.documentElement.scrollWidth > window.innerWidth };
  });

// a phone zoomed to 200% and to 150% (Chrome's and Safari's page zoom lay
// the page out this narrow): the line takes two lines' room, the link a
// line of its own under Load, never a word broken, and nothing Load's
// pointer is on moves as they come or as the link says it saved
for (const width of [180, 240]) {
  for (const { lang, root, menu, title, label, saved } of [
    { lang: 'English', root: '/', menu: 'Import', title: 'Import a puzzle', label: 'Save as a picture', saved: '✓ Saved' },
    { lang: 'Norwegian', root: '/nb/', menu: 'Importer', title: 'Importer en oppgave', label: 'Lagre bilde', saved: '✓ Lagret' },
    { lang: 'Spanish', root: '/es/', menu: 'Importar', title: 'Importar un sudoku', label: 'Guardar imagen', saved: '✓ Guardada' }
  ]) {
    test.describe(`on a phone zoomed to ${width} px, in ${lang}`, () => {
      test.use({ viewport: { width, height: Math.round(width * 2.05) }, hasTouch: true, isMobile: true });

      test('Load and the line stay where they were as the rating and the link come, the link whole and inside the dialog', async ({ page }) => {
        const { lines } = await watchApi(page);
        await page.addInitScript(() => {
          localStorage.setItem('sudokui-welcomed', '1');
          // the longest figure a level shows: without uniqueness, marked
          localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { useUniqueness: false }, version: 2 }));
        });
        await page.goto(`${root}#p=${EASY}`);
        await expect(page.locator('svg.board')).toBeVisible();
        await page.locator('.menu-row button', { hasText: menu }).click();
        const modal = page.getByRole('dialog', { name: title });
        await expect(modal).toBeVisible();
        const before = await rowOf(modal);
        // Load inside the dialog, even where its words take two lines
        expect(before.load!.right).toBeLessThanOrEqual(before.edge + 0.5);
        expect(before.sideways).toBe(false);
        await modal.locator('textarea').fill(WAPO);
        await expect(modal.locator('.import-rating')).toHaveText(/ · HoDoKu 2226\*/, { timeout: 15_000 });
        const control = modal.getByRole('button', { name: label });
        await expect(control).toBeVisible();
        const after = await rowOf(modal);
        expect(after.load).toEqual(before.load);
        expect(after.line).toEqual(before.line);
        // the link: its words whole, on one line, as wide as they are, after
        // Load (beside it, or on a line of its own under it), inside the dialog
        expect(after.lines).toBe(1);
        const hug = await hugOf(page);
        expect(hug.wordsLeft - hug.left).toBeLessThanOrEqual(1);
        expect(hug.right - hug.wordsRight).toBeLessThanOrEqual(1);
        const link = after.link!;
        const l = after.load!;
        expect(link.x >= l.x + l.w || link.y >= l.y + l.h).toBe(true);
        expect(link.right).toBeLessThanOrEqual(after.edge + 0.5);
        expect(after.sideways).toBe(false);
        // saved: the link says so in the room its words had, and nothing moves
        const [download] = await Promise.all([page.waitForEvent('download'), control.click()]);
        expect(download.suggestedFilename()).toBe('sudokui-rating-extreme-2226.png');
        await expect(modal.getByRole('button', { name: saved })).toBeVisible();
        const done = await rowOf(modal);
        expect(done.load).toEqual(before.load);
        expect(done.line).toEqual(before.line);
        expect(done.link).toEqual(link);
        await expect(control).toBeVisible({ timeout: 4_000 });
        expect((await rowOf(modal)).link).toEqual(link);
        await expect.poll(() => lines.map((x) => x.event)).toEqual(['rated', 'shared']);
      });
    });
  }
}

for (const { name, use } of [
  { name: 'a click on a computer', use: { viewport: { width: 1280, height: 800 } } },
  { name: 'a tap on a phone', use: { viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true } }
]) {
  test.describe(name, () => {
    test.use(use);

    test('that just misses Load, between it and the link, saves nothing and counts nothing; the link itself still saves', async ({ page }) => {
      const { lines } = await watchApi(page);
      await page.addInitScript(welcomed);
      await page.goto(`/#p=${EASY}`);
      await expect(page.locator('svg.board')).toBeVisible();
      await openImport(page);
      await dialog(page).locator('textarea').fill(WAPO);
      await expect(line(page)).toHaveText('Unfair · HoDoKu 1322', { timeout: 15_000 });
      await expect(save(page)).toBeVisible();
      await expect.poll(() => lines.length).toBe(1);
      const downloads: Download[] = [];
      page.on('download', (d) => downloads.push(d));
      const l = (await dialog(page).getByRole('button', { name: 'Load puzzle' }).boundingBox())!;
      const hug = await hugOf(page);
      expect(hug.wordsLeft - hug.left).toBeLessThanOrEqual(1);
      expect(hug.left - (l.x + l.width)).toBeGreaterThan(60);
      const y = l.y + l.height / 2;
      // a pointer just past Load's edge and just short of the link's words;
      // a finger, which the browser steers onto a target within its reach,
      // a little further from each
      const reach = use.hasTouch ? 24 : 2;
      for (const x of [l.x + l.width + reach, l.x + l.width + reach + 8, (l.x + l.width + hug.left) / 2, hug.left - reach - 1]) {
        if (use.hasTouch) await page.touchscreen.tap(x, y);
        else await page.mouse.click(x, y);
      }
      await page.waitForTimeout(1500);
      expect(downloads).toEqual([]);
      expect(lines).toEqual([ratedLine('Unfair')]);
      await expect(dialog(page)).toBeVisible();
      await expect(line(page)).toHaveText('Unfair · HoDoKu 1322');
      // the link's own words save, once
      const [download] = await Promise.all([page.waitForEvent('download'), use.hasTouch ? save(page).tap() : save(page).click()]);
      expect(download.suggestedFilename()).toBe('sudokui-rating-unfair-1322.png');
      await expect.poll(() => lines.length).toBe(2);
      expect(lines[1]).toEqual({ ...ratedLine('Unfair'), event: 'shared', what: 'gauge', via: 'save' });
    });
  });
}

test.describe('on a phone whose share sheet takes files', () => {
  test.use({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });

  test('the link hands the PNG to the sheet straight from the tap, as the board picture goes, counted as shared through the sheet; a closed sheet counts nothing', async ({ page }) => {
    const { lines } = await watchApi(page);
    await page.addInitScript(() => {
      localStorage.setItem('sudokui-welcomed', '1');
      const w = window as any;
      w.__shared = [];
      w.__closeSheet = false;
      Object.defineProperty(navigator, 'canShare', { value: (d: ShareData) => !!d?.files?.length, configurable: true });
      Object.defineProperty(navigator, 'share', {
        value: (d: ShareData) => {
          // a sheet opens only while the tap still counts: a picture made after it would be refused
          if ((navigator as any).userActivation?.isActive === false) return Promise.reject(new DOMException('the tap no longer counts', 'NotAllowedError'));
          if (w.__closeSheet) return Promise.reject(new DOMException('closed', 'AbortError'));
          for (const f of d.files ?? []) void createImageBitmap(f).then((b) => w.__shared.push({ name: f.name, type: f.type, width: b.width, height: b.height }));
          return Promise.resolve();
        },
        configurable: true
      });
    });
    await page.goto(`/#p=${EASY}`);
    await expect(page.locator('svg.board')).toBeVisible();
    expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
    await openImport(page);
    await dialog(page).locator('textarea').fill(WAPO);
    await expect(line(page)).toHaveText('Unfair · HoDoKu 1322', { timeout: 15_000 });
    const share = dialog(page).getByRole('button', { name: 'Share as a picture' });
    await expect(share).toBeVisible();
    await expect(save(page)).toHaveCount(0);
    const downloads: Download[] = [];
    page.on('download', (d) => downloads.push(d));
    await share.tap();
    const size = sizeOf({ level: 'Unfair', score: 1322, line: 'Unfair · HoDoKu 1322', site: true });
    await expect.poll(() => page.evaluate(() => (window as any).__shared)).toEqual([{ name: 'sudokui-rating-unfair-1322.png', type: 'image/png', ...size }]);
    await expect.poll(() => lines.length).toBe(2);
    expect(lines).toEqual([ratedLine('Unfair'), { ...ratedLine('Unfair'), event: 'shared', what: 'gauge', via: 'sheet' }]);
    // the sheet closed without a choice: nothing saved behind the player's back, nothing counted
    await page.evaluate(() => ((window as any).__closeSheet = true));
    await share.tap();
    await page.waitForTimeout(1500);
    expect(lines).toHaveLength(2);
    expect(downloads).toEqual([]);
    await expect(share).toBeVisible();
  });
});

test('where the browser cannot make the picture, there is no link at all: nothing moves and only the rating is counted', async ({ page }) => {
  const { lines } = await watchApi(page);
  await page.addInitScript(() => {
    localStorage.setItem('sudokui-welcomed', '1');
    HTMLCanvasElement.prototype.toBlob = function (callback: BlobCallback) {
      setTimeout(() => callback(null));
    };
  });
  await page.goto(`/#p=${EASY}`);
  await expect(page.locator('svg.board')).toBeVisible();
  await openImport(page);
  const load = dialog(page).getByRole('button', { name: 'Load puzzle' });
  const scan = dialog(page).getByRole('heading', { name: 'Scan a photo' });
  const at = { load: await load.boundingBox(), scan: await scan.boundingBox() };
  await dialog(page).locator('textarea').fill(WAPO);
  await expect(line(page)).toHaveText('Unfair · HoDoKu 1322', { timeout: 15_000 });
  await page.waitForTimeout(1500);
  await expect(dialog(page).locator(SAVE_CONTROL)).toHaveCount(0);
  await expect(dialog(page).locator('.dialog-error')).toHaveCount(0);
  expect(await load.boundingBox()).toEqual(at.load);
  expect(await scan.boundingBox()).toEqual(at.scan);
  expect(lines).toEqual([ratedLine('Unfair')]);
});

test("an edit that leaves the same puzzle keeps the line, and Load's refusal takes its place", async ({ page }) => {
  await page.addInitScript(welcomed);
  await page.goto(`/#p=${EASY}`);
  await expect(page.locator('svg.board')).toBeVisible();
  await openImport(page);
  const box = dialog(page).locator('textarea');
  const load = dialog(page).getByRole('button', { name: 'Load puzzle' });
  const at = await load.boundingBox();
  await box.fill(WAPO);
  await expect(line(page)).toHaveText('Unfair · HoDoKu 1322', { timeout: 15_000 });
  // a space and a line break after the paste: the same puzzle, so the line
  // stays as it is, never blank, never "Rating…" again
  const shown = await watchLine(page);
  await box.press('End');
  await box.pressSequentially(' ');
  await box.press('Enter');
  await page.waitForTimeout(800);
  expect(await shown()).toEqual([]);
  await expect(line(page)).toHaveText('Unfair · HoDoKu 1322');
  // a puzzle Load refuses: no line, and Load's reason in its place, no gap
  // above it, the Load button where it was
  await box.fill(SEVERAL);
  await page.waitForTimeout(800);
  await expect(line(page)).toBeEmpty();
  await expect(dialog(page).locator(SAVE_CONTROL)).toHaveCount(0);
  await load.click();
  await expect(line(page)).toHaveText('The puzzle has more than one solution.');
  await expect(line(page)).toHaveClass(/dialog-error/);
  await expect(dialog(page).locator(SAVE_CONTROL)).toHaveCount(0);
  await expect(dialog(page).locator('.dialog-error')).toHaveCount(1);
  expect(await load.boundingBox()).toEqual(at);
  // the box changed: the reason goes, and the line comes back for the puzzle
  await box.fill(WAPO);
  await expect(dialog(page).locator('.dialog-error')).toHaveCount(0);
  await expect(line(page)).toHaveText('Unfair · HoDoKu 1322', { timeout: 15_000 });
  expect(await load.boundingBox()).toEqual(at);
});

test('with the difficulty hidden while playing, there is no line, no picture to save and nothing counted, and the note does not promise one', async ({ page }) => {
  const { lines } = await watchApi(page);
  await page.addInitScript(() => {
    localStorage.setItem('sudokui-welcomed', '1');
    localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { hideRating: true }, version: 2 }));
  });
  await page.goto(`/#p=${EASY}`);
  await expect(page.locator('svg.board')).toBeVisible();
  await openImport(page);
  await expect(dialog(page)).not.toContainText('before you load it');
  await dialog(page).locator('textarea').fill(WAPO);
  await page.waitForTimeout(1500);
  await expect(line(page)).toHaveCount(0);
  await expect(dialog(page)).not.toContainText('HoDoKu 1322');
  await expect(dialog(page).locator(SAVE_CONTROL)).toHaveCount(0);
  expect(lines.filter((l) => l.event === 'rated')).toEqual([]);
});

test('saves the rating gauge as a PNG made on the device, counted as one share of its own kind and nothing more; the game is untouched', async ({ page }) => {
  const { calls, lines } = await watchApi(page);
  await page.addInitScript(welcomed);
  await page.goto(`/#p=${EASY}`);
  await expect(page.locator('svg.board')).toBeVisible();
  const before = await savedGame(page);
  const [chipLevel, chipScore] = [await badge(page).textContent(), await score(page).textContent()];
  await openImport(page);
  const load = dialog(page).getByRole('button', { name: 'Load puzzle' });
  // nothing new before a puzzle is pasted
  await expect(dialog(page).locator(SAVE_CONTROL)).toHaveCount(0);
  const at = { load: await load.boundingBox(), line: await line(page).boundingBox() };
  await dialog(page).locator('textarea').fill(WAPO);
  await expect(line(page)).toHaveText('Unfair · HoDoKu 1322', { timeout: 15_000 });
  await expect(save(page)).toBeVisible();
  // the line and Load did not move as the line filled and the control came
  expect(await load.boundingBox()).toEqual(at.load);
  expect(await line(page).boundingBox()).toEqual(at.line);
  // the rating shown is counted: one line, the level and where the app ran
  await expect.poll(() => lines.length).toBe(1);
  expect(lines).toEqual([ratedLine('Unfair')]);
  const [download] = await Promise.all([page.waitForEvent('download'), save(page).click()]);
  expect(download.suggestedFilename()).toBe('sudokui-rating-unfair-1322.png');
  const png = await pngOf(download);
  // the size the app makes it, at least 1200 pixels wide; transparent round the gauge
  const size = sizeOf({ level: 'Unfair', score: 1322, line: 'Unfair · HoDoKu 1322', site: true });
  expect({ width: png.width, height: png.height }).toEqual(size);
  expect(png.width).toBeGreaterThanOrEqual(1200);
  expect(png.corners).toEqual([0, 0, 0, 0]);
  expect(png.drawn).toBeGreaterThan(0.1);
  expect(png.drawn).toBeLessThan(0.6);
  await expect(dialog(page).getByRole('button', { name: '✓ Saved' })).toBeVisible();
  // the control is back to its words a moment later, where it was
  await expect(save(page)).toBeVisible({ timeout: 4_000 });
  // one share line, of its own kind, saved, with the level: nothing else, then nothing more
  await expect.poll(() => lines.length).toBe(2);
  await page.waitForTimeout(1500);
  expect(lines).toEqual([ratedLine('Unfair'), { ...ratedLine('Unfair'), event: 'shared', what: 'gauge', via: 'save' }]);
  for (const what of [WAPO, '1322', 'png', 'svg', 'HoDoKu']) expect(JSON.stringify(lines)).not.toContain(what);
  expect(calls.every((c) => c === '/api/t')).toBe(true);
  // the game on the board as it was: nothing loaded, no start counted
  expect(await load.boundingBox()).toEqual(at.load);
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
  await page.waitForTimeout(1500);
  expect(await savedGame(page)).toBe(before);
  await expect(badge(page)).toHaveText(chipLevel!);
  await expect(score(page)).toHaveText(chipScore!);
  expect(lines.filter((l) => l.event === 'started')).toEqual([]);
  expect(lines).toHaveLength(2);
});

test('for a player without uniqueness, the picture carries the figure the line shows, marked, and its name says the figure', async ({ page }) => {
  await watchApi(page);
  await page.addInitScript(() => {
    localStorage.setItem('sudokui-welcomed', '1');
    localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { useUniqueness: false }, version: 2 }));
  });
  await page.goto(`/#p=${EASY}`);
  await expect(page.locator('svg.board')).toBeVisible();
  await openImport(page);
  await dialog(page).locator('textarea').fill(WAPO);
  await expect(line(page)).toHaveText(`Extreme · HoDoKu 2226* ${PLAIN_NOTE}`, { timeout: 15_000 });
  const [download] = await Promise.all([page.waitForEvent('download'), save(page).click()]);
  expect(download.suggestedFilename()).toBe('sudokui-rating-extreme-2226.png');
  const png = await pngOf(download);
  expect({ width: png.width, height: png.height }).toEqual(sizeOf({ level: 'Extreme', score: 2226, line: 'Extreme · HoDoKu 2226', mark: true, site: true }));
});

test('counts a rating shown once per puzzle while the page is open: an edit, the same puzzle again or the dialog opened again count nothing more', async ({ page }) => {
  const { lines } = await watchApi(page);
  await page.addInitScript(welcomed);
  await page.goto(`/#p=${EASY}`);
  await expect(page.locator('svg.board')).toBeVisible();
  await openImport(page);
  const box = dialog(page).locator('textarea');
  await box.fill(WAPO);
  await expect(line(page)).toHaveText('Unfair · HoDoKu 1322', { timeout: 15_000 });
  await expect.poll(() => lines.length).toBe(1);
  // a space after the paste; the same puzzle with zeros for its empty cells; the same as an f-puzzles link
  await box.press('End');
  await box.pressSequentially(' ');
  await box.fill(WAPO.replace(/\./g, '0'));
  await expect(line(page)).toHaveText('Unfair · HoDoKu 1322', { timeout: 15_000 });
  await box.fill(fpuzzlesLink(WAPO));
  await expect(line(page)).toHaveText('Unfair · HoDoKu 1322', { timeout: 15_000 });
  // the dialog closed and opened again, the same puzzle pasted
  await page.keyboard.press('Escape');
  await openImport(page);
  await dialog(page).locator('textarea').fill(WAPO);
  await expect(line(page)).toHaveText('Unfair · HoDoKu 1322', { timeout: 15_000 });
  // a puzzle Load refuses shows no rating and counts nothing
  await dialog(page).locator('textarea').fill(SEVERAL);
  await page.waitForTimeout(1500);
  await expect(line(page)).toBeEmpty();
  expect(lines).toEqual([ratedLine('Unfair')]);
  // another puzzle counts once
  await dialog(page).locator('textarea').fill(HARD);
  await expect(line(page)).toHaveText(RATED, { timeout: 15_000 });
  await expect.poll(() => lines.length).toBe(2);
  expect(lines[1]).toEqual(ratedLine((await line(page).textContent())!.split(' · ')[0]));
  // the puzzles counted live in the page's memory only: a reload counts afresh
  await page.reload();
  await expect(page.locator('svg.board')).toBeVisible();
  await openImport(page);
  await dialog(page).locator('textarea').fill(WAPO);
  await expect(line(page)).toHaveText('Unfair · HoDoKu 1322', { timeout: 15_000 });
  await expect.poll(() => lines.length).toBe(3);
  expect(lines[2]).toEqual(ratedLine('Unfair'));
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(WAPO);
});

test.describe('offline', () => {
  test('the rating shows and the picture saves, and nothing is sent', async ({ page, context }) => {
    // what the page itself asks of the network, by beacon or by fetch: a service worker in between could hide it from a route
    await context.addInitScript(() => {
      const asked: string[] = ((window as any).__asked = []);
      const beacon = navigator.sendBeacon?.bind(navigator);
      if (beacon) navigator.sendBeacon = (url, data) => (asked.push(String(url)), beacon(url, data));
      const f = window.fetch.bind(window);
      window.fetch = (input, init) => {
        const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
        if (url.includes('/api/')) asked.push(url);
        return f(input, init);
      };
    });
    const { calls } = await watchApi(page);
    await page.addInitScript(welcomed);
    await page.goto(`/#p=${EASY}`);
    await expect(page.locator('svg.board')).toBeVisible();
    // the app's files held for offline, as for an installed app
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
    await context.setOffline(true);
    await openImport(page);
    await dialog(page).locator('textarea').fill(WAPO);
    await expect(line(page)).toHaveText('Unfair · HoDoKu 1322', { timeout: 15_000 });
    const [download] = await Promise.all([page.waitForEvent('download'), save(page).click()]);
    const png = await pngOf(download);
    expect({ width: png.width, height: png.height }).toEqual(sizeOf({ level: 'Unfair', score: 1322, line: 'Unfair · HoDoKu 1322', site: true }));
    await expect(dialog(page).getByRole('button', { name: '✓ Saved' })).toBeVisible();
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => (window as any).__asked)).toEqual([]);
    expect(calls).toEqual([]);
    // nothing kept for later either
    expect(await page.evaluate(() => localStorage.getItem('sudokui-telemetry-v1'))).toBeNull();
    await context.setOffline(false);
  });
});

test("the Share dialog's footer tick, one remembered switch for both pictures, takes sudokui.app off the gauge's picture", async ({ page }) => {
  await watchApi(page);
  await page.addInitScript(welcomed);
  await page.goto(`/#p=${EASY}`);
  await expect(page.locator('svg.board')).toBeVisible();
  const withSite = sizeOf({ level: 'Unfair', score: 1322, line: 'Unfair · HoDoKu 1322', site: true });
  const without = sizeOf({ level: 'Unfair', score: 1322, line: 'Unfair · HoDoKu 1322', site: false });
  expect(without.width).toBe(withSite.width);
  expect(without.height).toBeLessThan(withSite.height);
  const share = page.getByRole('dialog', { name: 'Share this puzzle' });
  const tick = async (on: boolean) => {
    await page.locator('.menu-row button', { hasText: 'Share' }).click();
    const footer = share.getByRole('checkbox', { name: 'Footer' });
    if (on) await footer.check();
    else await footer.uncheck();
    await page.keyboard.press('Escape');
    await expect(share).toBeHidden();
  };
  const saved = async () => {
    await openImport(page);
    await dialog(page).locator('textarea').fill(WAPO);
    await expect(line(page)).toHaveText('Unfair · HoDoKu 1322', { timeout: 15_000 });
    const [download] = await Promise.all([page.waitForEvent('download'), save(page).click()]);
    const png = await pngOf(download);
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
    return { width: png.width, height: png.height };
  };
  // on by default
  expect(await saved()).toEqual(withSite);
  await tick(false);
  expect(await saved()).toEqual(without);
  // and it stays off on this device, the next time too, until ticked again
  expect(await saved()).toEqual(without);
  await tick(true);
  expect(await saved()).toEqual(withSite);
});
