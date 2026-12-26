/**
 * The Import dialog's rating of a pasted puzzle, in a real browser
 * (src/ui/importRating.ts, Dialogs.tsx ImportDialog and RatingStack;
 * suggested by a player's video, who pasted puzzles only to read their
 * rating). A paste shows nothing and sends nothing: the rating is worked
 * out on the device, and once the box holds a puzzle Load would take, a
 * quiet "Reveal rating" (an edge and no fill, lighter than Load) stands
 * beside the board the text gives; never for a puzzle Load refuses, never
 * with the difficulty hidden. Pressed, it gives way to a small quiet stack:
 * the level and rating the top bar shows once the puzzle is loaded (the
 * puzzle's, the same for every player), a link that saves (on a phone whose share sheet takes files,
 * shares) the rating gauge as a PNG, and a sudokui.app tick that is the
 * board picture's footer tick, both ways, and makes the picture again at
 * once. Focus goes to the link, the figure is spoken once, and the tab
 * order is the box, Reveal rating, Load, as they stand. From then until
 * the dialog closes each puzzle pasted shows its rating straight away; a
 * refused one or an empty box shows none; reopened, the dialog asks again.
 * A rating shown sends one `rated` line, once per puzzle while the page is
 * open, and only once revealed; closing or loading while one is worked out
 * counts nothing; an earlier paste's rating never shows under a later
 * one; offline the picture saves and nothing is sent or kept; a save is
 * one share of kind `gauge`. The picture's sudokui.app is larger than it
 * was (22 units, from 16), whole.
 *
 * Layout (docs/import.md): under the box, 8 px, one place of one height
 * that says what the box holds, and 12 px under it Load, which never
 * moves as anything comes and goes in the place: what the box reads while
 * it is empty, why a text reads as no puzzle (quiet as it is typed, in the
 * danger ink once Load is pressed, and said afresh for each press), or the
 * board the text gives with the button, and then the stack, beside it,
 * hanging from the place's top at one left edge, the button reaching the
 * dialog's right edge, their words whole; Load's refusal of a puzzle that
 * read stands there too, beside the board. Nothing scrolls sideways and
 * everything stays inside the dialog. On a phone zoomed under 320 px Load
 * stands right under the box and the place under Load, the board as wide
 * as the dialog and the button and the stack under it. Checked at 320,
 * 360 and 412 px phones and a 1280 px computer, in English, Norwegian and
 * Spanish, with the Save and the Share labels, and on phones zoomed to
 * 160, 180 and 240 px, there with "Rating…" for a puzzle slow to rate
 * inside too.
 * The suite runs with the default fonts and with the wider ones of the CI
 * runner (tests/e2e/ci-fonts.conf).
 */
import { test, expect, Page, Download, Locator, CDPSession } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { gaugeSvg, GAUGE_SCALE, type GaugePicture } from '../../src/ui/gaugeImage';
import { svgSize } from '../../src/content/boardImage';
import { parseGrid, gridToString } from '../../src/engine/board';
import { solve, countSolutions } from '../../src/engine/bruteForce';
import { compressToBase64 } from '../../src/content/lzString';
import { TECHS } from '../../src/engine/ratings';
import { SETTLE_MS } from '../../src/ui/send';
import { holdWork } from './holdWork';
import { gameOnBoard } from './ready';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
/** a puzzle rated Hard 1348 when written, by sudokUI's engine; HoDoKu's Unfair 1398 since 19 December 2026 */
const HARD = '...6..9.1..95....4....4985..241....5....3....9....546..7549....3....12..1.2..3...';
/** the Washington Post puzzle of November 2026: HoDoKu's Extreme 3376, for every player (sudokUI's engine rated it Unfair 1322) */
const WAPO = '.4......1...7.5...9...3.........15.6.....2..8.79......4.2....3...53..8...9..4...7';
/** AI Escargot: HoDoKu's Extreme 24894; the worker takes a second or two over it */
const ESCARGOT = '1....7.9..3..2...8..96..5....53..9...1..8...26....4...3......1..4......7..7...3..';
/** givens taken away from EASY until a second solution appears: Load refuses it */
const SEVERAL = (() => {
  let p = EASY;
  for (let i = 0; countSolutions(parseGrid(p)!, 2) < 2; i++) if (p[i] !== '.') p = p.slice(0, i) + '.' + p.slice(i + 1);
  return p;
})();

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

/** the dialog's words in each language */
const L = {
  en: {
    root: '/',
    menu: 'Import',
    title: 'Import a puzzle',
    load: 'Load puzzle',
    reveal: 'Reveal rating',
    save: 'Save rating as PNG',
    share: 'Share rating as PNG',
    saved: '✓ Saved',
    tick: 'Put sudokui.app on the picture',
    rating: 'Rating…',
    wapo: 'Extreme · HoDoKu 3376'
  },
  nb: {
    root: '/nb/',
    menu: 'Importer',
    title: 'Importer en oppgave',
    load: 'Last inn oppgave',
    reveal: 'Vis vanskelighetsgrad',
    save: 'Lagre vanskelighetsgrad som PNG',
    share: 'Del vanskelighetsgrad som PNG',
    saved: '✓ Lagret',
    tick: 'Ta med sudokui.app på bildet',
    rating: 'Regner ut vanskelighetsgraden…',
    wapo: 'Ekstrem · HoDoKu 3376'
  },
  es: {
    root: '/es/',
    menu: 'Importar',
    title: 'Importar un sudoku',
    load: 'Cargar sudoku',
    reveal: 'Ver dificultad',
    save: 'Guardar dificultad como PNG',
    share: 'Compartir dificultad como PNG',
    saved: '✓ Guardada',
    tick: 'Poner sudokui.app en la imagen',
    rating: 'Calculando la dificultad…',
    wapo: 'Extremo · HoDoKu 3376'
  }
} as const;
type Lang = keyof typeof L;

const dialog = (page: Page, lang: Lang = 'en') => page.getByRole('dialog', { name: L[lang].title });
const box = (page: Page, lang: Lang = 'en') => dialog(page, lang).locator('textarea');
const loadButton = (page: Page, lang: Lang = 'en') => dialog(page, lang).getByRole('button', { name: L[lang].load, exact: true });
const revealButton = (page: Page, lang: Lang = 'en') => dialog(page, lang).getByRole('button', { name: L[lang].reveal });
const stack = (page: Page, lang: Lang = 'en') => dialog(page, lang).locator('.import-stack');
const figure = (page: Page, lang: Lang = 'en') => dialog(page, lang).locator('.import-figure');
const saveLink = (page: Page, lang: Lang = 'en') => dialog(page, lang).getByRole('button', { name: L[lang].save });
const tick = (page: Page, lang: Lang = 'en') => dialog(page, lang).getByRole('checkbox', { name: L[lang].tick });
const spoken = (page: Page, lang: Lang = 'en') => dialog(page, lang).locator('.import-spoken');
const refusal = (page: Page, lang: Lang = 'en') => dialog(page, lang).locator('.import-refusal');
const badge = (page: Page) => page.locator('.game-meta .level-badge');
const score = (page: Page) => page.locator('.game-meta .score-btn strong');
/** the link once its picture is made: the row it stands in is no longer kept unseen, and the link is no longer waiting for the figure's own picture */
const ready = (page: Page, lang: Lang = 'en') => dialog(page, lang).locator('.import-save-row:not(.waiting) .import-save:not([aria-disabled])');

const welcomed = () => localStorage.setItem('sudokui-welcomed', '1');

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
const ratedOnly = (lines: Record<string, unknown>[]) => lines.filter((l) => l.event === 'rated');

/** the PNG a download holds: its size, the alpha of its corners, how much is drawn, and whether its bottom rows are clear (nothing cut off) */
async function pngOf(download: Download) {
  const bytes = readFileSync((await download.path())!);
  expect([...bytes.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const png = PNG.sync.read(bytes);
  const alpha = (x: number, y: number) => png.data[(y * png.width + x) * 4 + 3];
  const w = png.width - 1;
  const h = png.height - 1;
  let drawn = 0;
  for (let i = 3; i < png.data.length; i += 4) if (png.data[i] > 0) drawn++;
  /** the rows from the bottom up to the last one with anything drawn */
  let clear = 0;
  for (let y = h; y >= 0; y--) {
    let any = false;
    for (let x = 0; x <= w && !any; x++) any = alpha(x, y) > 0;
    if (any) break;
    clear++;
  }
  let edge = 0;
  for (let y = 0; y <= h; y++) edge += alpha(0, y) + alpha(w, y);
  /** the lowest band of rows with anything drawn: the line naming sudokui.app where there is one */
  let band = 0;
  for (let y = h - clear; y >= 0; y--) {
    let any = false;
    for (let x = 0; x <= w && !any; x++) any = alpha(x, y) > 0;
    if (!any) break;
    band++;
  }
  return { width: png.width, height: png.height, corners: [alpha(0, 0), alpha(w, 0), alpha(0, h), alpha(w, h)], drawn: drawn / (png.width * png.height), clear, edge, band };
}

/** the picture's size in pixels, as the app makes it for a line */
function sizeOf(p: GaugePicture) {
  const { width, height } = svgSize(gaugeSvg(p));
  return { width: Math.round(width * GAUGE_SCALE), height: Math.round(height * GAUGE_SCALE) };
}

async function openImport(page: Page, lang: Lang = 'en') {
  await page.locator('.menu-row button', { hasText: L[lang].menu }).click();
  await expect(dialog(page, lang)).toBeVisible();
}

/** the page, opened on an Easy game with the welcome seen, and settings of the test's choosing */
async function start(page: Page, { lang = 'en', settings }: { lang?: Lang; settings?: Record<string, unknown> } = {}) {
  await page.addInitScript((settings) => {
    localStorage.setItem('sudokui-welcomed', '1');
    if (settings && !localStorage.getItem('sudokui-settings-v1')) localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: settings, version: 2 }));
  }, settings ?? null);
  await page.goto(`${L[lang].root}#p=${EASY}`);
  await gameOnBoard(page, EASY);
}

/** paste, wait for Reveal rating, press it, and wait for the figure and the link, and for a press there to count as one of its own (SETTLE_MS) */
async function reveal(page: Page, text: string, lang: Lang = 'en') {
  await box(page, lang).fill(text);
  await expect(revealButton(page, lang)).toBeVisible({ timeout: 15_000 });
  await revealButton(page, lang).click();
  await expect(ready(page, lang)).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(SETTLE_MS);
}

/** every rating the place over Load shows from now on, as the page draws it, with what the box held at that moment */
async function watchSide(page: Page) {
  await dialog(page).evaluate((modal) => {
    const seen: { box: string; side: string; button: boolean }[] = ((window as any).__side = []);
    const area = modal.querySelector('textarea')!;
    const row = modal.querySelector('.import-read')!;
    new MutationObserver(() =>
      seen.push({ box: area.value, side: row.querySelector('.import-figure')?.textContent ?? '', button: !!row.querySelector('.import-reveal') })
    ).observe(row, { subtree: true, childList: true, characterData: true });
  });
  return () => page.evaluate(() => (window as any).__side as { box: string; side: string; button: boolean }[]);
}

/** the game as it is saved: what it is and its board */
const savedGame = (page: Page) =>
  page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('sudokui-game-v1') ?? '{}').state ?? {};
    return JSON.stringify({ info: state.info, cells: state.cells, setAside: state.setAside, custom: state.custom });
  });

test('a paste shows and sends nothing; Reveal rating shows the level and rating the top bar shows once loaded, from an f-puzzles link and from the 81 characters', async ({ page }) => {
  const { lines } = await watchApi(page);
  await start(page);
  for (const text of [fpuzzlesLink(HARD), WAPO]) {
    await openImport(page);
    // no promise of a rating in the dialog, and no button beside a board yet
    await expect(dialog(page)).not.toContainText('before you load it');
    await expect(revealButton(page)).toHaveCount(0);
    await box(page).fill(text);
    await expect(revealButton(page)).toBeVisible({ timeout: 15_000 });
    // a moment for anything that would show or go: nothing does
    await page.waitForTimeout(1200);
    await expect(dialog(page)).not.toContainText('HoDoKu');
    await expect(stack(page)).toHaveCount(0);
    await expect(spoken(page)).toBeEmpty();
    await expect(refusal(page)).toBeEmpty();
    const before = ratedOnly(lines).length;
    // the quiet button, lighter than Load: no fill, a thin edge
    const looks = await revealButton(page).evaluate((el) => {
      const load = el.closest('.modal')!.querySelector('.import-load')!;
      const cs = getComputedStyle(el);
      return { mine: cs.backgroundColor, load: getComputedStyle(load).backgroundColor, edge: `${cs.borderTopWidth} ${cs.borderTopStyle}` };
    });
    expect(looks.edge).toBe('1px solid');
    expect(looks.mine).toBe('rgba(0, 0, 0, 0)');
    expect(looks.load).not.toBe('rgba(0, 0, 0, 0)');
    await revealButton(page).click();
    await expect(figure(page)).toHaveText(RATED);
    await expect(revealButton(page)).toHaveCount(0);
    await expect(ready(page)).toBeVisible({ timeout: 15_000 });
    await expect(saveLink(page)).toBeVisible();
    await expect(tick(page)).toBeChecked();
    const [level, value] = (await figure(page).textContent())!.split(' · HoDoKu ');
    await expect.poll(() => ratedOnly(lines).length).toBe(before + 1);
    await loadButton(page).click();
    await expect(dialog(page)).toBeHidden();
    await expect(badge(page)).toHaveText(level);
    await expect(score(page)).toHaveText(value);
  }
  // the Washington Post's, as the board has it with uniqueness
  await expect(badge(page)).toHaveText('Extreme');
  await expect(score(page)).toHaveText('3376');
});

test("for a player without uniqueness, the puzzle's figure as for everyone, unmarked, spoken alone, and the picture says the same (the owner's decision of 18 December 2026)", async ({ page }) => {
  await watchApi(page);
  await start(page, { settings: { useUniqueness: false } });
  await openImport(page);
  await reveal(page, WAPO);
  await expect(figure(page)).toHaveText('Extreme · HoDoKu 3376');
  await expect(figure(page)).not.toHaveAttribute('title');
  await expect(spoken(page)).toHaveText('Extreme · HoDoKu 3376');
  const [download] = await Promise.all([page.waitForEvent('download'), saveLink(page).click()]);
  expect(download.suggestedFilename()).toBe('hodoku-rating-extreme-3376.png');
  const png = await pngOf(download);
  expect({ width: png.width, height: png.height }).toEqual(sizeOf({ level: 'Extreme', score: 3376, line: 'Extreme · HoDoKu 3376', site: true }));
  await loadButton(page).click();
  await expect(dialog(page)).toBeHidden();
  await expect(badge(page)).toHaveText('Extreme');
  await expect(score(page)).toHaveText('3376');
});

test('Reveal rating comes only for a puzzle Load would take, once it is known to be one', async ({ page }) => {
  const { lines } = await watchApi(page);
  await start(page);
  await openImport(page);
  const load = loadButton(page);
  const at = await load.boundingBox();
  // nothing in the box, words, 80 characters, a puzzle with several solutions: no button
  for (const text of ['', 'the hardest one I could find', WAPO.slice(1), SEVERAL]) {
    await box(page).fill(text);
    await page.waitForTimeout(900);
    await expect(revealButton(page), text).toHaveCount(0);
    await expect(stack(page)).toHaveCount(0);
  }
  // Load's refusal shows beside the board: Load stays where it was
  await load.click();
  await expect(refusal(page)).toHaveText('The puzzle has more than one solution.');
  await expect(refusal(page)).toHaveClass(/dialog-error/);
  await expect(revealButton(page)).toHaveCount(0);
  expect(await load.boundingBox()).toEqual(at);
  // a puzzle the worker takes a second over: no button until it is known that Load takes it
  const seen = await watchSide(page);
  await box(page).fill(ESCARGOT);
  await expect(refusal(page)).toBeEmpty();
  await page.waitForTimeout(500);
  await expect(revealButton(page)).toHaveCount(0);
  await expect(revealButton(page)).toBeVisible({ timeout: 15_000 });
  // it came once the rating was known, and nothing of the rating showed before it was asked for
  expect((await seen()).every((s) => s.side === '')).toBe(true);
  expect(await load.boundingBox()).toEqual(at);
  expect(ratedOnly(lines)).toEqual([]);
});

test('with the difficulty hidden while playing, there is no Reveal rating, no rating, no picture and nothing counted', async ({ page }) => {
  const { lines } = await watchApi(page);
  await start(page, { settings: { hideRating: true } });
  await openImport(page);
  await expect(dialog(page)).not.toContainText('before you load it');
  await box(page).fill(WAPO);
  await page.waitForTimeout(1500);
  await expect(revealButton(page)).toHaveCount(0);
  await expect(stack(page)).toHaveCount(0);
  await expect(dialog(page).locator('.import-spoken')).toHaveCount(0);
  await expect(dialog(page)).not.toContainText('HoDoKu');
  expect(ratedOnly(lines)).toEqual([]);
  // Load still loads, and its refusal still shows
  await box(page).fill(SEVERAL);
  await loadButton(page).click();
  await expect(refusal(page)).toHaveText('The puzzle has more than one solution.');
  await box(page).fill(WAPO);
  await loadButton(page).click();
  await expect(dialog(page)).toBeHidden();
});

test('once revealed, each puzzle pasted shows its rating at once until the dialog closes; a refused one or an empty box shows none; reopened, it asks again', async ({ page }) => {
  const { lines } = await watchApi(page);
  await start(page);
  await openImport(page);
  await reveal(page, WAPO);
  await expect(figure(page)).toHaveText('Extreme · HoDoKu 3376');
  const seen = await watchSide(page);
  // another puzzle: its rating in the stack, with no button in between
  await box(page).fill(HARD);
  await expect(figure(page)).toHaveText(RATED, { timeout: 15_000 });
  await expect(figure(page)).not.toHaveText('Extreme · HoDoKu 3376');
  await expect(ready(page)).toBeVisible();
  const hard = (await figure(page).textContent())!;
  // a refused one, then an empty box: no rating shows, and no button comes
  await box(page).fill(SEVERAL);
  await expect(stack(page)).toHaveCount(0, { timeout: 5_000 });
  await box(page).fill('');
  await expect(stack(page)).toHaveCount(0);
  await expect(spoken(page)).toBeEmpty();
  // and a puzzle again: its rating, still without asking
  await box(page).fill(WAPO);
  await expect(figure(page)).toHaveText('Extreme · HoDoKu 3376', { timeout: 15_000 });
  expect((await seen()).some((s) => s.button)).toBe(false);
  // each puzzle shown counted once
  await expect.poll(() => ratedOnly(lines).length).toBe(2);
  expect(ratedOnly(lines)).toEqual([ratedLine('Extreme'), ratedLine(hard.split(' · ')[0])]);
  // closed and opened again: the button again, and nothing shown until it is pressed
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
  await openImport(page);
  await box(page).fill(WAPO);
  await expect(revealButton(page)).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(600);
  await expect(stack(page)).toHaveCount(0);
  await expect(dialog(page)).not.toContainText('HoDoKu');
});

test('A then B: whenever the stack shows a rating it is the one of what the box holds; closed without loading, the game is as it was, and the one thing sent is a line per puzzle shown', async ({ page }) => {
  const { calls, lines } = await watchApi(page);
  await start(page);
  // a game under way: its first move, whose start line goes after a second
  const cell = EASY.indexOf('.');
  const solution = gridToString(solve(parseGrid(EASY)!)!);
  const board = (await page.locator('svg.board').boundingBox())!;
  const size = board.width / 9;
  await page.mouse.click(board.x + ((cell % 9) + 0.5) * size, board.y + (Math.floor(cell / 9) + 0.5) * size);
  await page.keyboard.press(`Digit${solution[cell]}`);
  await expect.poll(() => lines.filter((l) => l.event === 'started').length).toBe(1);
  await expect.poll(() => savedGame(page)).toContain(`"value":${solution[cell]}`);
  const before = await savedGame(page);
  const [chipLevel, chipScore] = [await badge(page).textContent(), await score(page).textContent()];
  const sent = calls.length;
  const linesBefore = lines.length;

  await openImport(page);
  const link = fpuzzlesLink(HARD);
  await reveal(page, link);
  const hard = (await figure(page).textContent())!;
  const wapo = 'Extreme · HoDoKu 3376';
  expect(hard).not.toBe(wapo);
  // nothing in the dialog names a technique, or says more than the level and the figure
  const words = await dialog(page).innerText();
  for (const tech of Object.values(TECHS)) expect(words, tech.name).not.toContain(tech.name);
  const shown = await watchSide(page);
  // pastes over pastes, some while the one before is still being rated
  await box(page).fill(WAPO);
  await page.waitForTimeout(350);
  await box(page).fill(link);
  await page.waitForTimeout(350);
  await box(page).fill(WAPO);
  await page.waitForTimeout(50);
  await box(page).fill(link);
  await box(page).fill(WAPO);
  await expect(figure(page)).toHaveText(wapo, { timeout: 15_000 });
  await page.waitForTimeout(1500);
  await expect(figure(page)).toHaveText(wapo);
  const ratingOf: Record<string, string> = { [link]: hard, [WAPO]: wapo };
  for (const s of (await shown()).filter((s) => RATED.test(s.side))) expect(s.side, `under ${s.box.slice(0, 40)}…`).toBe(ratingOf[s.box]);
  // a puzzle the worker takes a second over says it is rating meanwhile, busy, with no link to tap yet and nothing counted for it
  await box(page).fill(ESCARGOT);
  await expect(figure(page)).toHaveText('Rating…', { timeout: 5_000 });
  await expect(spoken(page)).toHaveAttribute('aria-busy', 'true');
  await expect(ready(page)).toHaveCount(0);
  await expect(figure(page)).toHaveText(RATED, { timeout: 15_000 });
  await expect(spoken(page)).not.toHaveAttribute('aria-busy');
  const escargot = (await figure(page).textContent())!.split(' · ')[0];

  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
  // a moment for anything that would go: a start line waits a second for company
  await page.waitForTimeout(1500);
  expect(calls.slice(sent).every((c) => c === '/api/t')).toBe(true);
  expect(lines.slice(linesBefore)).toEqual([ratedLine(hard.split(' · ')[0]), ratedLine('Extreme'), ratedLine(escargot)]);
  for (const what of [EASY, HARD, WAPO, ESCARGOT, 'HoDoKu', 'score', 'f-puzzles', 'puzzle']) expect(JSON.stringify(lines.slice(linesBefore))).not.toContain(what);
  expect(lines.filter((l) => l.event === 'started')).toHaveLength(1);
  expect(await savedGame(page)).toBe(before);
  await expect(badge(page)).toHaveText(chipLevel!);
  await expect(score(page)).toHaveText(chipScore!);
  await expect(page.locator('.set-aside')).toHaveCount(0);
});

test('closing the dialog, or loading the puzzle, while its rating is worked out counts nothing for it', async ({ page }) => {
  const { lines } = await watchApi(page);
  const again = ESCARGOT.replace(/[1-9]/g, (d) => String((Number(d) % 9) + 1));
  const original = await holdWork(page, ESCARGOT);
  const renamed = await holdWork(page, again);
  await start(page);
  await openImport(page);
  await reveal(page, WAPO);
  await expect.poll(() => ratedOnly(lines).length).toBe(1);
  await box(page).fill(ESCARGOT);
  await expect(figure(page)).toHaveText('Rating…', { timeout: 5_000 });
  await original.asked();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
  await original.go();
  await page.waitForTimeout(2500);
  expect(ratedOnly(lines)).toEqual([ratedLine('Extreme')]);
  // again, Load pressed while it is worked out: the puzzle loads, and nothing is counted for its rating. A
  // puzzle not rated before on this page (its digits renamed): the worker's answer for AI Escargot is kept
  // since it came (src/state/rateOff.ts), and would show at once
  await openImport(page);
  await reveal(page, WAPO);
  await box(page).fill(again);
  await expect(figure(page)).toHaveText('Rating…', { timeout: 5_000 });
  await renamed.asked();
  await loadButton(page).click();
  await expect(loadButton(page)).toHaveAttribute('aria-busy', 'true');
  await renamed.go();
  await expect(dialog(page)).toBeHidden({ timeout: 10_000 });
  await page.waitForTimeout(2500);
  expect(ratedOnly(lines)).toEqual([ratedLine('Extreme')]);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1') ?? '{}').state?.info?.puzzle)).toBe(again);
});

test('a second figure shown before Load counts once for each of the two puzzles', async ({ page }) => {
  const { lines } = await watchApi(page);
  const rating = await holdWork(page, ESCARGOT);
  await start(page);
  await openImport(page);
  await reveal(page, WAPO);
  await expect.poll(() => ratedOnly(lines).length).toBe(1);
  await box(page).fill(ESCARGOT);
  await rating.asked();
  await expect(figure(page)).toHaveText('Rating…', { timeout: 5_000 });
  await rating.go();
  await expect(figure(page)).toHaveText(/Extreme.*HoDoKu/, { timeout: 15_000 });
  await loadButton(page).click();
  await expect(dialog(page)).toBeHidden({ timeout: 10_000 });
  await expect.poll(() => ratedOnly(lines)).toEqual([ratedLine('Extreme'), ratedLine('Extreme')]);
});


test('a language switched while a rating is worked out: the stack says it in the new language', async ({ page }) => {
  await watchApi(page);
  await start(page);
  await openImport(page);
  await reveal(page, WAPO);
  await box(page).fill(ESCARGOT);
  await expect(figure(page)).toHaveText('Rating…', { timeout: 5_000 });
  // the language changed in another window of the app: this one follows (src/state/settings.ts)
  await page.evaluate(() => {
    const kept = JSON.parse(localStorage.getItem('sudokui-settings-v1') ?? '{"state":{},"version":2}');
    kept.state.lang = 'nb';
    localStorage.setItem('sudokui-settings-v1', JSON.stringify(kept));
    window.dispatchEvent(new StorageEvent('storage', { key: 'sudokui-settings-v1' }));
  });
  await expect(dialog(page, 'nb')).toBeVisible();
  await expect(figure(page, 'nb')).toHaveText(/^(Lett|Middels|Vanskelig|Urettferdig|Ekstrem) · HoDoKu \d+$/, { timeout: 15_000 });
  await expect(ready(page, 'nb')).toHaveText(L.nb.save);
  await expect(tick(page, 'nb')).toBeVisible();
  // and back, the figure as it was, in English
  await page.evaluate(() => {
    const kept = JSON.parse(localStorage.getItem('sudokui-settings-v1')!);
    kept.state.lang = 'en';
    localStorage.setItem('sudokui-settings-v1', JSON.stringify(kept));
    window.dispatchEvent(new StorageEvent('storage', { key: 'sudokui-settings-v1' }));
  });
  await expect(figure(page)).toHaveText(RATED);
  await expect(ready(page)).toHaveText(L.en.save, { timeout: 5_000 });
});

test('keyboard: the box, Reveal rating, then Load, as they stand; Enter or Space reveals, focus goes to the link and never to the page, the figure is spoken once, and Escape closes', async ({ page }) => {
  await watchApi(page);
  await start(page);
  for (const key of ['Enter', 'Space']) {
    await openImport(page);
    await box(page).fill(WAPO);
    await expect(revealButton(page)).toBeVisible({ timeout: 15_000 });
    await box(page).focus();
    await page.keyboard.press('Tab');
    await expect(revealButton(page)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(loadButton(page)).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(revealButton(page)).toBeFocused();
    await page.keyboard.press(key);
    await expect(saveLink(page)).toBeFocused({ timeout: 5_000 });
    expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true);
    // spoken once: one live region holds the figure, and the figure the eye reads is not read again
    await expect(spoken(page)).toHaveText('Extreme · HoDoKu 3376');
    await expect(spoken(page)).toHaveAttribute('aria-live', 'polite');
    const regions = await dialog(page).evaluate((m) => [...m.querySelectorAll('[aria-live]')].filter((el) => el.textContent?.includes('HoDoKu')).length);
    expect(regions).toBe(1);
    await expect(figure(page)).toHaveAttribute('aria-hidden', 'true');
    // the tick next, then Load, and back
    await page.keyboard.press('Tab');
    await expect(tick(page)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(loadButton(page)).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(saveLink(page)).toBeFocused();
    // the link works from the keyboard too
    const [download] = await Promise.all([page.waitForEvent('download'), page.keyboard.press(key)]);
    expect(download.suggestedFilename()).toBe('hodoku-rating-extreme-3376.png');
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
    expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true);
  }
});

/** two presses at a control's centre, 150 ms apart, as a double click or a double tap gives them */
async function pressTwice(page: Page, target: Locator, how: 'click' | 'tap') {
  const at = (await target.boundingBox())!;
  const x = at.x + at.width / 2;
  const y = at.y + at.height / 2;
  for (const n of [1, 2]) {
    if (how === 'tap') await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    if (n === 1) await page.waitForTimeout(150);
  }
}

/** the picture's file, as the page hands it on, counted from now on */
function watchDownloads(page: Page) {
  const names: string[] = [];
  page.on('download', (d) => names.push(d.suggestedFilename()));
  return names;
}

/**
 * A click on the tick's words (its <label>) is handed on by the browser to
 * the tick as a click of its own. Chrome now gives that click the count of
 * the press; Chromium 141, the CI runner's, gave it none (detail 0), as a
 * key's click has, and so did Chrome until a change to how a label hands
 * on its click: there a double click on Reveal whose second click landed
 * on "sudokui.app" turned the tick off. Emulated here on the page: the
 * click a label hands on loses its count. Each one is counted in
 * window.__uncounted, so a test can tell the emulation took hold.
 */
async function handOnUncounted(page: Page) {
  await page.addInitScript(() => {
    (window as any).__uncounted = 0;
    let fromLabel = -1;
    addEventListener(
      'click',
      (e) => {
        const t = e.target;
        if (t instanceof HTMLInputElement) {
          // handed on: the same time as the label's click it came from
          if (e.timeStamp !== fromLabel) return;
          Object.defineProperty(e, 'detail', { value: 0 });
          (window as any).__uncounted++;
        } else if (t instanceof Element && t.closest('label')) fromLabel = e.timeStamp;
      },
      true
    );
  });
}

type Click = { on: string; words: boolean; made: number; taken: number };

/** every click the page takes from now on: where it landed (and whether on the tick's words), when it was made (its timeStamp) and when the page got to it */
async function watchClicks(page: Page) {
  await page.addInitScript(() => {
    const seen: Click[] = ((window as any).__clicks = []);
    addEventListener(
      'click',
      (e) => {
        const t = e.target instanceof Element ? e.target : null;
        const on = t?.closest('.import-reveal') ? 'reveal' : t?.closest('.import-save-row') ? 'stack' : 'other';
        seen.push({ on, words: !!t?.closest('.import-site span'), made: e.timeStamp, taken: performance.now() });
      },
      true
    );
  });
  return () => page.evaluate(() => (window as any).__clicks.splice(0) as Click[]);
}

/** a press at a point, made at a time of the test's choosing (ms since the epoch), as a person's carries the time it was made however late the page gets to it */
async function pressAt(cdp: CDPSession, how: 'click' | 'tap', x: number, y: number, made: number) {
  if (how === 'tap') {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }], timestamp: (made - 10) / 1000 });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: made / 1000 });
  } else {
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, timestamp: (made - 20) / 1000 });
    await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1, timestamp: (made - 10) / 1000 });
    await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1, timestamp: made / 1000 });
  }
}

const DOUBLES = [
  { name: 'a double click on a computer', use: { viewport: { width: 1280, height: 800 } }, how: 'click' as const },
  { name: 'a double tap on a 412 px phone', use: { viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true }, how: 'tap' as const },
  { name: 'a double tap on a 360 px phone', use: { viewport: { width: 360, height: 760 }, hasTouch: true, isMobile: true }, how: 'tap' as const },
  { name: 'a double tap on a 320 px phone', use: { viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true }, how: 'tap' as const }
];

for (const { name, use, how } of DOUBLES) {
  test.describe(name, () => {
    test.use(use);

    test('on Reveal rating shows the rating and nothing more: no picture saved, no share counted, the tick as it was', async ({ page }) => {
      const { lines } = await watchApi(page);
      const downloads = watchDownloads(page);
      for (const lang of ['en', 'nb', 'es'] as const) {
        await start(page, { lang });
        await openImport(page, lang);
        await box(page, lang).fill(WAPO);
        await expect(revealButton(page, lang)).toBeVisible({ timeout: 15_000 });
        await pressTwice(page, revealButton(page, lang), how);
        await expect(ready(page, lang)).toBeVisible({ timeout: 15_000 });
        await page.waitForTimeout(1200);
        await expect(figure(page, lang)).toHaveText(L[lang].wapo);
        await expect(dialog(page, lang).getByRole('button', { name: L[lang].saved })).toHaveCount(0);
        await expect(tick(page, lang)).toBeChecked();
        expect(downloads, lang).toEqual([]);
        expect(lines.filter((l) => l.event === 'shared'), lang).toEqual([]);
      }
      // the rating, once per puzzle while the page is open (each language a page of its own)
      expect(ratedOnly(lines)).toHaveLength(3);
      // and the link, pressed when meant, saves
      await Promise.all([page.waitForEvent('download'), how === 'tap' ? saveLink(page, 'es').tap() : saveLink(page, 'es').click()]);
      await expect.poll(() => lines.filter((l) => l.event === 'shared').length).toBe(1);
    });

    // Keep the two presses and the deliberate follow-up in one browser.
    // Isolate each language so six full navigations and their settle times
    // don't share one 30-second test budget on a busy runner.
    for (const lang of ['en', 'nb', 'es'] as const) {
      test(`${lang}: on Reveal rating, in a browser that hands a click on the tick’s words on uncounted, turns nothing and saves nothing; the words pressed when meant turn the tick`, async ({ page }) => {
        await handOnUncounted(page);
        const { lines } = await watchApi(page);
        const downloads = watchDownloads(page);
        const clicks = await watchClicks(page);
        const cdp = await page.context().newCDPSession(page);
        // the second press where the first was, whatever now sits there, and
        // one that lands on the tick's words wherever the stack puts them,
        // as a second tap a little off the first does on a phone, made
        // 150 ms after the first however late the page gets to it
        for (const aim of ['same spot', 'words'] as const) {
          await start(page, { lang });
          await openImport(page, lang);
          await box(page, lang).fill(WAPO);
          await expect(revealButton(page, lang)).toBeVisible({ timeout: 15_000 });
          if (aim === 'same spot') await pressTwice(page, revealButton(page, lang), how);
          else {
            const r = (await revealButton(page, lang).boundingBox())!;
            await clicks();
            if (how === 'tap') await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
            else await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
            await ready(page, lang).waitFor({ timeout: 15_000 });
            const made = await page.evaluate(() => performance.timeOrigin + (window as any).__clicks[0].made + 150);
            const w = (await dialog(page, lang).locator('.import-site span').boundingBox())!;
            await pressAt(cdp, how, w.x + w.width / 2, w.y + w.height / 2, made);
          }
          await expect(ready(page, lang)).toBeVisible({ timeout: 15_000 });
          await page.waitForTimeout(1200);
          await expect(tick(page, lang), `${lang}, ${aim}`).toBeChecked();
          expect(downloads, `${lang}, ${aim}`).toEqual([]);
          if (aim === 'words') {
            // the case took hold: the second press on the tick's words, made within SETTLE_MS of Reveal's
            const [reveal, second] = await clicks();
            expect([reveal.on, second.on, second.words], lang).toEqual(['reveal', 'stack', true]);
            expect(second.made - reveal.made, lang).toBeLessThan(SETTLE_MS);
          }
        }
        // a press of its own on the words, handed on uncounted, turns the tick, and back
        const words = dialog(page, lang).locator('.import-site span');
        for (const on of [false, true]) {
          if (how === 'tap') await words.tap();
          else await words.click();
          await expect(tick(page, lang)).toBeChecked({ checked: on });
        }
        expect(await page.evaluate(() => (window as any).__uncounted)).toBeGreaterThanOrEqual(2);
        expect(lines.filter((l) => l.event === 'shared')).toEqual([]);
      });
    }

    test('on the link saves one picture, counted once', async ({ page }) => {
      const { lines } = await watchApi(page);
      const downloads = watchDownloads(page);
      await start(page);
      await openImport(page);
      await reveal(page, WAPO);
      await pressTwice(page, saveLink(page), how);
      await expect(dialog(page).getByRole('button', { name: L.en.saved })).toBeVisible();
      await page.waitForTimeout(1000);
      expect(downloads).toEqual(['hodoku-rating-extreme-3376.png']);
      expect(lines.filter((l) => l.event === 'shared')).toHaveLength(1);
      // once "✓ Saved" has gone, the link saves again
      await expect(saveLink(page)).toBeVisible({ timeout: 4_000 });
      await Promise.all([page.waitForEvent('download'), saveLink(page).click()]);
      await expect.poll(() => lines.filter((l) => l.event === 'shared').length).toBe(2);
    });
  });
}

for (const lang of ['en', 'nb', 'es'] as const) {
  test(`${lang}: the second press on a busy computer cannot save a rating when delivered late`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const { lines } = await watchApi(page);
    const downloads = watchDownloads(page);
    const cdp = await page.context().newCDPSession(page);
    const clicks = await watchClicks(page);
    await start(page, { lang });
    // busy: once the stack shows, the page's thread is held up for 700 ms
    // (as a slow phone's is by whatever it does next), and the second
    // click, made 150 ms after the first, waits for it: the page takes it
    // after SETTLE_MS. Its press and release carry the time they were
    // made, as a person's do, whenever the page gets to them
    await openImport(page, lang);
    await box(page, lang).fill(WAPO);
    await expect(revealButton(page, lang)).toBeVisible({ timeout: 15_000 });
    const r = (await revealButton(page, lang).boundingBox())!;
    await clicks();
    await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
    // waited for in the page, at once (expect's polling backs off to half a second)
    await ready(page, lang).waitFor({ timeout: 15_000 });
    const made = await page.evaluate(() => performance.timeOrigin + (window as any).__clicks[0].made + 150);
    // The dial now takes the old centre of Reveal. Aim the delayed click
    // at the active export link, so a broken guard really would save a PNG.
    // The double-press tests above also check the exact original point.
    const link = (await saveLink(page, lang).boundingBox())!;
    const [x, y] = [link.x + link.width / 2, link.y + link.height / 2];
    const held = page.evaluate((ms) => {
      const t = performance.now();
      while (performance.now() - t < ms);
    }, 700);
    await page.waitForTimeout(100);
    for (const type of ['mousePressed', 'mouseReleased'] as const)
      await Promise.race([cdp.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1, timestamp: made / 1000 }), page.waitForTimeout(50)]);
    await held;
    await page.waitForTimeout(1200);
    // the case took hold: the second click, on the stack, made within SETTLE_MS of Reveal's and taken after it
    const [reveal, second] = await clicks();
    expect([reveal.on, second.on], lang).toEqual(['reveal', 'stack']);
    expect(second.made - reveal.made, lang).toBeLessThan(SETTLE_MS);
    expect(second.taken - reveal.made, lang).toBeGreaterThan(SETTLE_MS);
    await expect(tick(page, lang), `${lang}, busy`).toBeChecked();
    expect(downloads, `${lang}, busy`).toEqual([]);
    expect(lines.filter((l) => l.event === 'shared')).toEqual([]);
    // and a click of its own then saves
    await Promise.all([page.waitForEvent('download'), saveLink(page, lang).click()]);
    await expect.poll(() => lines.filter((l) => l.event === 'shared').length).toBe(1);
  });
}

test('a slow double click on Reveal rating, one the player\'s system still counts as one, saves nothing and turns nothing', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const { lines } = await watchApi(page);
  const downloads = watchDownloads(page);
  for (const lang of ['en', 'nb', 'es'] as const) {
    await start(page, { lang });
    // the second click made well after SETTLE_MS, where the player's system
    // still counts it as a double click's second (its detail 2)
    await openImport(page, lang);
    await box(page, lang).fill(WAPO);
    await expect(revealButton(page, lang)).toBeVisible({ timeout: 15_000 });
    const at = (await revealButton(page, lang).boundingBox())!;
    await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
    await expect(ready(page, lang)).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(SETTLE_MS + 200);
    await page.mouse.down({ clickCount: 2 });
    await page.mouse.up({ clickCount: 2 });
    await page.waitForTimeout(1200);
    await expect(tick(page, lang), `${lang}, slow`).toBeChecked();
    expect(downloads, `${lang}, slow`).toEqual([]);
  }
  expect(lines.filter((l) => l.event === 'shared')).toEqual([]);
  // and a click of its own then saves
  await Promise.all([page.waitForEvent('download'), saveLink(page, 'es').click()]);
  await expect.poll(() => lines.filter((l) => l.event === 'shared').length).toBe(1);
});

test('a double click as the browser gives it (one click, then a click counted as the second) on Reveal rating saves nothing', async ({ page }) => {
  const { lines } = await watchApi(page);
  const downloads = watchDownloads(page);
  await start(page, { lang: 'nb' });
  await openImport(page, 'nb');
  await box(page, 'nb').fill(WAPO);
  await expect(revealButton(page, 'nb')).toBeVisible({ timeout: 15_000 });
  await revealButton(page, 'nb').dblclick();
  await expect(ready(page, 'nb')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1200);
  expect(downloads).toEqual([]);
  expect(lines.map((l) => l.event)).toEqual(['rated']);
  await expect(tick(page, 'nb')).toBeChecked();
});

test('keyboard: Enter pressed twice on Reveal rating, or held, reveals and saves nothing; moved to the link and back, Enter saves', async ({ page }) => {
  const { lines } = await watchApi(page);
  const downloads = watchDownloads(page);
  await start(page);
  for (const gap of [60, 150, 300]) {
    await openImport(page);
    await box(page).fill(WAPO);
    await expect(revealButton(page)).toBeVisible({ timeout: 15_000 });
    await revealButton(page).focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(gap);
    await page.keyboard.press('Enter');
    await expect(saveLink(page)).toBeFocused({ timeout: 5_000 });
    await page.waitForTimeout(1000);
    expect(downloads, `Enter twice, ${gap} ms apart`).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
  }
  // held: the key repeats, on Reveal and then on the link it moved to
  await openImport(page);
  await box(page).fill(WAPO);
  await expect(revealButton(page)).toBeVisible({ timeout: 15_000 });
  await revealButton(page).focus();
  await page.keyboard.down('Enter');
  for (let i = 0; i < 20; i++) {
    await page.waitForTimeout(40);
    await page.keyboard.down('Enter');
  }
  await page.keyboard.up('Enter');
  await expect(saveLink(page)).toBeFocused({ timeout: 5_000 });
  await page.waitForTimeout(1000);
  expect(downloads, 'Enter held').toEqual([]);
  expect(lines.filter((l) => l.event === 'shared')).toEqual([]);
  // a press of its own: Tab away and back, then Enter
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(saveLink(page)).toBeFocused();
  await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')]);
  expect(downloads).toEqual(['hodoku-rating-extreme-3376.png']);
  await expect.poll(() => lines.filter((l) => l.event === 'shared').length).toBe(1);
});

for (const { lang, width, height } of [
  { lang: 'en' as const, width: 320, height: 454 },
  { lang: 'es' as const, width: 320, height: 454 },
  { lang: 'nb' as const, width: 320, height: 454 },
  { lang: 'nb' as const, width: 740, height: 360 },
  { lang: 'nb' as const, width: 568, height: 320 }
]) {
  test.describe(`a short screen, ${width}x${height}, in ${lang}`, () => {
    test.use({ viewport: { width, height }, hasTouch: true, isMobile: true });

    test('a tap on Reveal rating moves neither Load nor the box; a key\'s Reveal brings the focused link into view', async ({ page }) => {
      await watchApi(page);
      await start(page, { lang });
      await openImport(page, lang);
      await box(page, lang).fill(WAPO);
      await expect(revealButton(page, lang)).toBeVisible({ timeout: 15_000 });
      await revealButton(page, lang).scrollIntoViewIfNeeded();
      await page.waitForTimeout(300);
      const where = () =>
        dialog(page, lang).evaluate((m) => {
          const l = m.querySelector('.import-load')!.getBoundingClientRect();
          const a = m.querySelector('textarea')!.getBoundingClientRect();
          return { load: [l.x, l.y, l.width, l.height], box: [a.x, a.y], scrollTop: m.scrollTop };
        });
      const before = await where();
      // tapped where it stands, the test scrolling nothing
      const r = (await revealButton(page, lang).boundingBox())!;
      await page.touchscreen.tap(r.x + r.width / 2, r.y + r.height / 2);
      await expect(ready(page, lang)).toBeVisible({ timeout: 15_000 });
      await page.waitForTimeout(400);
      expect(await where()).toEqual(before);
      await expect(saveLink(page, lang)).toBeFocused();
      // reopened and revealed from the keyboard: the focused link is in view
      await page.keyboard.press('Escape');
      await openImport(page, lang);
      await box(page, lang).fill(WAPO);
      await expect(revealButton(page, lang)).toBeVisible({ timeout: 15_000 });
      await revealButton(page, lang).focus();
      await page.keyboard.press('Enter');
      await expect(saveLink(page, lang)).toBeFocused({ timeout: 15_000 });
      await page.waitForTimeout(300);
      const seen = await dialog(page, lang).evaluate((m) => {
        const d = m.getBoundingClientRect();
        const k = m.querySelector('.import-save')!.getBoundingClientRect();
        return k.top >= Math.max(d.top, 0) - 0.5 && k.bottom <= Math.min(d.bottom, window.innerHeight) + 0.5;
      });
      expect(seen).toBe(true);
    });
  });
}

// a phone held sideways, where the dialog shows less than it holds: a
// refusal that would come out of sight, so that pressing Load would seem
// to do nothing, is brought into view, the dialog scrolled no further,
// Load still in view (refusalComesAndGoes)
for (const { width, height } of [
  { width: 568, height: 320 },
  { width: 640, height: 360 },
  { width: 740, height: 360 },
  { width: 844, height: 390 },
  // (with its keyboard up: the dialog shows less than the place and Load take together)
  { width: 640, height: 220 }
]) {
  test.describe(`a phone held sideways, ${width}x${height}`, () => {
    test.use({ viewport: { width, height }, hasTouch: true, isMobile: true });

    test('Load\'s refusal is in view, Load with it, the dialog scrolled no further than that takes', async ({ page }) => {
      await watchApi(page);
      for (const lang of ['en', 'nb', 'es'] as const) {
        await start(page, { lang });
        await openImport(page, lang);
        await refusalComesAndGoes(page, lang, { still: false });
      }
    });
  });
}

for (const change of ['lang', 'useUniqueness'] as const) {
  test(`focus on the link, the ${change === 'lang' ? 'language' : 'uniqueness setting'} changed in another window: focus stays in the dialog, never on the page, and is on the link again`, async ({ page }) => {
    await watchApi(page);
    await start(page);
    await openImport(page);
    await box(page).fill(WAPO);
    await expect(revealButton(page)).toBeVisible({ timeout: 15_000 });
    await revealButton(page).focus();
    await page.keyboard.press('Enter');
    await expect(saveLink(page)).toBeFocused({ timeout: 5_000 });
    await page.waitForTimeout(300);
    // where focus is, every frame, from just before the change
    await page.evaluate(() => {
      const seen: string[] = ((window as any).__focus = []);
      const t0 = performance.now();
      const look = () => {
        const a = document.activeElement;
        seen.push(!a || a === document.body ? 'page' : a.closest('[role=dialog]') ? 'dialog' : 'outside');
        if (performance.now() - t0 < 2000) requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    await page.evaluate((change) => {
      const kept = JSON.parse(localStorage.getItem('sudokui-settings-v1') ?? '{"state":{},"version":2}');
      if (change === 'lang') kept.state.lang = 'nb';
      else kept.state.useUniqueness = false;
      localStorage.setItem('sudokui-settings-v1', JSON.stringify(kept));
      window.dispatchEvent(new StorageEvent('storage', { key: 'sudokui-settings-v1' }));
    }, change);
    const lang: Lang = change === 'lang' ? 'nb' : 'en';
    // the setting changes nothing of the figure, the puzzle's for every player
    await expect(figure(page, lang)).toHaveText(change === 'lang' ? L.nb.wapo : L.en.wapo, { timeout: 15_000 });
    await expect(ready(page, lang)).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(2100);
    expect([...new Set(await page.evaluate(() => (window as any).__focus as string[]))]).toEqual(['dialog']);
    await expect(saveLink(page, lang)).toBeFocused();
  });
}

test('the picture: a PNG made on the device, its sudokui.app bigger and whole, counted as one share of its own kind and nothing more; the game is untouched', async ({ page }) => {
  const { calls, lines } = await watchApi(page);
  await start(page);
  const before = await savedGame(page);
  const [chipLevel, chipScore] = [await badge(page).textContent(), await score(page).textContent()];
  await openImport(page);
  await reveal(page, WAPO);
  await expect(figure(page)).toHaveText('Extreme · HoDoKu 3376');
  await expect.poll(() => lines.length).toBe(1);
  expect(lines).toEqual([ratedLine('Extreme')]);
  const room = (await saveLink(page).boundingBox())!;
  const tickAt = await tick(page).boundingBox();
  const [download] = await Promise.all([page.waitForEvent('download'), saveLink(page).click()]);
  expect(download.suggestedFilename()).toBe('hodoku-rating-extreme-3376.png');
  const png = await pngOf(download);
  // the size the app makes it, at least 1200 pixels wide; transparent round the gauge, nothing cut at any edge
  const withSite = sizeOf({ level: 'Extreme', score: 3376, line: 'Extreme · HoDoKu 3376', site: true });
  expect({ width: png.width, height: png.height }).toEqual(withSite);
  expect(png.width).toBeGreaterThanOrEqual(1200);
  expect(png.corners).toEqual([0, 0, 0, 0]);
  expect(png.edge).toBe(0);
  expect(png.clear).toBeGreaterThanOrEqual(12);
  expect(png.drawn).toBeGreaterThan(0.1);
  expect(png.drawn).toBeLessThan(0.6);
  // The optional site line is now 30 units at 2x, plus its outline.
  expect(png.band).toBeGreaterThanOrEqual(60);
  expect(png.band).toBeLessThanOrEqual(76);
  // "✓ Saved", in the room the link's words had, and the tick where it was
  await expect(dialog(page).getByRole('button', { name: '✓ Saved' })).toBeVisible();
  const done = (await dialog(page).getByRole('button', { name: '✓ Saved' }).boundingBox())!;
  expect(done.width).toBeGreaterThanOrEqual(room.width - 0.5);
  expect(await tick(page).boundingBox()).toEqual(tickAt);
  await expect(saveLink(page)).toBeVisible({ timeout: 4_000 });
  // one share line, of its own kind, saved, with the level: nothing else, then nothing more
  await expect.poll(() => lines.length).toBe(2);
  await page.waitForTimeout(1500);
  expect(lines).toEqual([ratedLine('Extreme'), { ...ratedLine('Extreme'), event: 'shared', what: 'gauge', via: 'save' }]);
  for (const what of [WAPO, '3376', 'png', 'svg', 'HoDoKu']) expect(JSON.stringify(lines)).not.toContain(what);
  expect(calls.every((c) => c === '/api/t')).toBe(true);
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
  await page.waitForTimeout(1500);
  expect(await savedGame(page)).toBe(before);
  await expect(badge(page)).toHaveText(chipLevel!);
  await expect(score(page)).toHaveText(chipScore!);
  expect(lines.filter((l) => l.event === 'started')).toEqual([]);
  expect(lines).toHaveLength(2);
});

test("the sudokui.app tick is the board picture's footer tick, both ways: unticked, the picture is made again at once without the line, and the other ticks are kept", async ({ page }) => {
  await watchApi(page);
  await page.addInitScript(() => {
    localStorage.setItem('sudokui-welcomed', '1');
    if (!localStorage.getItem('sudokui-image-v1')) localStorage.setItem('sudokui-image-v1', JSON.stringify({ candidates: false, colours: true, footer: true }));
  });
  await page.goto(`/#p=${EASY}`);
  await gameOnBoard(page, EASY);
  const withSite = sizeOf({ level: 'Extreme', score: 3376, line: 'Extreme · HoDoKu 3376', site: true });
  const without = sizeOf({ level: 'Extreme', score: 3376, line: 'Extreme · HoDoKu 3376', site: false });
  expect(without.width).toBe(withSite.width);
  expect(without.height).toBeLessThan(withSite.height);
  const saved = async () => {
    // the link stands back for the moment its picture is made again
    await expect(ready(page)).not.toHaveAttribute('aria-disabled', 'true');
    const [download] = await Promise.all([page.waitForEvent('download'), ready(page).click()]);
    const png = await pngOf(download);
    return { width: png.width, height: png.height };
  };
  const kept = () => page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-image-v1') ?? 'null'));
  await openImport(page);
  await reveal(page, WAPO);
  // on by default, its visible label the site's name alone
  await expect(tick(page)).toBeChecked();
  await expect(dialog(page).locator('.import-site')).toHaveText('sudokui.app');
  expect(await saved()).toEqual(withSite);
  // unticked: the picture without the line, at once, and only the footer written
  await tick(page).uncheck();
  expect(await saved()).toEqual(without);
  expect(await kept()).toEqual({ candidates: false, colours: true, footer: false });
  // the next puzzle's picture too
  await box(page).fill(HARD);
  await expect(figure(page)).toHaveText(RATED, { timeout: 15_000 });
  await expect(tick(page)).not.toBeChecked();
  const hardLevel = (await figure(page).textContent())!;
  const [l, s] = hardLevel.split(' · HoDoKu ');
  expect(await saved()).toEqual(sizeOf({ level: l as GaugePicture['level'], score: Number(s), line: hardLevel, site: false }));
  await page.keyboard.press('Escape');
  // the Share dialog's Footer tick says the same; ticked there, it is ticked here
  const share = page.getByRole('dialog', { name: 'Share this puzzle' });
  await page.locator('.menu-row button', { hasText: 'Share' }).click();
  await share.getByRole('radio', { name: 'Picture' }).check();
  const footer = share.getByRole('checkbox', { name: 'Footer' });
  await expect(footer).not.toBeChecked();
  await footer.check();
  await page.keyboard.press('Escape');
  await expect(share).toBeHidden();
  expect(await kept()).toEqual({ candidates: false, colours: true, footer: true });
  await openImport(page);
  await reveal(page, WAPO);
  await expect(tick(page)).toBeChecked();
  expect(await saved()).toEqual(withSite);
  // unticked there again, unticked here after a reload too: remembered on this device
  await page.keyboard.press('Escape');
  await page.locator('.menu-row button', { hasText: 'Share' }).click();
  await share.getByRole('radio', { name: 'Picture' }).check();
  await share.getByRole('checkbox', { name: 'Footer' }).uncheck();
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.locator('svg.board')).toBeVisible();
  await openImport(page);
  await reveal(page, WAPO);
  await expect(tick(page)).not.toBeChecked();
  expect(await saved()).toEqual(without);
});

test('counts a rating shown once per puzzle while the page is open, and only once revealed: an edit, the same puzzle again or the dialog opened again count nothing more', async ({ page }) => {
  const { lines } = await watchApi(page);
  await start(page);
  await openImport(page);
  // pasted, not revealed: nothing
  await box(page).fill(HARD);
  await expect(revealButton(page)).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(1200);
  expect(ratedOnly(lines)).toEqual([]);
  await reveal(page, WAPO);
  await expect(figure(page)).toHaveText('Extreme · HoDoKu 3376');
  await expect.poll(() => lines.length).toBe(1);
  // a space after the paste; the same puzzle with zeros for its empty cells; the same as an f-puzzles link
  await box(page).press('End');
  await box(page).pressSequentially(' ');
  await box(page).fill(WAPO.replace(/\./g, '0'));
  await expect(figure(page)).toHaveText('Extreme · HoDoKu 3376', { timeout: 15_000 });
  await box(page).fill(fpuzzlesLink(WAPO));
  await expect(figure(page)).toHaveText('Extreme · HoDoKu 3376', { timeout: 15_000 });
  // the dialog closed and opened again, the same puzzle revealed again
  await page.keyboard.press('Escape');
  await openImport(page);
  await reveal(page, WAPO);
  await expect(figure(page)).toHaveText('Extreme · HoDoKu 3376');
  // a puzzle Load refuses shows no rating and counts nothing
  await box(page).fill(SEVERAL);
  await page.waitForTimeout(1500);
  await expect(stack(page)).toHaveCount(0);
  expect(lines).toEqual([ratedLine('Extreme')]);
  // another puzzle, shown, counts once
  await box(page).fill(HARD);
  await expect(figure(page)).toHaveText(RATED, { timeout: 15_000 });
  await expect.poll(() => lines.length).toBe(2);
  expect(lines[1]).toEqual(ratedLine((await figure(page).textContent())!.split(' · ')[0]));
  // the puzzles counted live in the page's memory only: a reload counts afresh
  await page.reload();
  await expect(page.locator('svg.board')).toBeVisible();
  await openImport(page);
  await reveal(page, WAPO);
  await expect.poll(() => lines.length).toBe(3);
  expect(lines[2]).toEqual(ratedLine('Extreme'));
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(WAPO);
});

test("an edit that leaves the same puzzle keeps the stack as it is, and Load's refusal takes the rating's place", async ({ page }) => {
  await watchApi(page);
  await start(page);
  await openImport(page);
  const load = loadButton(page);
  const at = await load.boundingBox();
  await reveal(page, WAPO);
  await expect(figure(page)).toHaveText('Extreme · HoDoKu 3376');
  // a space and a line break after the paste: the same puzzle, so the stack stays as it is, never blank, never "Rating…"
  const shown = await watchSide(page);
  await box(page).press('End');
  await box(page).pressSequentially(' ');
  await box(page).press('Enter');
  await page.waitForTimeout(800);
  expect(await shown()).toEqual([]);
  await expect(figure(page)).toHaveText('Extreme · HoDoKu 3376');
  // Load's reason for a puzzle it refuses, under the box; nothing on the right
  await box(page).fill(SEVERAL);
  await load.click();
  await expect(refusal(page)).toHaveText('The puzzle has more than one solution.');
  await expect(stack(page)).toHaveCount(0);
  await expect(dialog(page).locator('.dialog-error')).toHaveText('The puzzle has more than one solution.');
  expect(await load.boundingBox()).toEqual(at);
  // the box changed: the reason goes, and the rating comes back for the puzzle, still revealed
  await box(page).fill(WAPO);
  await expect(refusal(page)).toBeEmpty();
  await expect(figure(page)).toHaveText('Extreme · HoDoKu 3376', { timeout: 15_000 });
  expect(await load.boundingBox()).toEqual(at);
});

test.describe('offline', () => {
  test('the rating shows and the picture saves, and nothing is sent or kept', async ({ page, context }) => {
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
    await start(page);
    // the app's files held for offline, as for an installed app
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
    await context.setOffline(true);
    await openImport(page);
    await reveal(page, WAPO);
    await expect(figure(page)).toHaveText('Extreme · HoDoKu 3376');
    const [download] = await Promise.all([page.waitForEvent('download'), saveLink(page).click()]);
    const png = await pngOf(download);
    expect({ width: png.width, height: png.height }).toEqual(sizeOf({ level: 'Extreme', score: 3376, line: 'Extreme · HoDoKu 3376', site: true }));
    await expect(dialog(page).getByRole('button', { name: '✓ Saved' })).toBeVisible();
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => (window as any).__asked)).toEqual([]);
    expect(calls).toEqual([]);
    // nothing kept for later either
    expect(await page.evaluate(() => localStorage.getItem('sudokui-telemetry-v1'))).toBeNull();
    await context.setOffline(false);
  });
});

test('where the browser cannot make the picture, there is no link and no tick: the rating still shows, focus stays in the dialog, and only the rating is counted', async ({ page }) => {
  const { lines } = await watchApi(page);
  await page.addInitScript(() => {
    localStorage.setItem('sudokui-welcomed', '1');
    HTMLCanvasElement.prototype.toBlob = function (callback: BlobCallback) {
      setTimeout(() => callback(null));
    };
  });
  await page.goto(`/#p=${EASY}`);
  await gameOnBoard(page, EASY);
  await openImport(page);
  const load = loadButton(page);
  const at = await load.boundingBox();
  await box(page).fill(WAPO);
  await expect(revealButton(page)).toBeVisible({ timeout: 15_000 });
  await revealButton(page).click();
  await expect(figure(page)).toHaveText('Extreme · HoDoKu 3376');
  await page.waitForTimeout(1500);
  await expect(dialog(page).locator('.import-save')).toHaveCount(0);
  await expect(dialog(page).locator('.import-site')).toHaveCount(0);
  await expect(dialog(page).locator('.dialog-error')).toHaveCount(0);
  await expect(stack(page)).toBeFocused();
  expect(await load.boundingBox()).toEqual(at);
  expect(lines).toEqual([ratedLine('Extreme')]);
});

test.describe('on a phone whose share sheet takes files', () => {
  test.use({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });

  test('the link says Share and hands the PNG to the sheet straight from the tap, counted as shared through the sheet; a closed sheet counts nothing', async ({ page }) => {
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
    await gameOnBoard(page, EASY);
    expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
    await openImport(page);
    await box(page).fill(WAPO);
    await expect(revealButton(page)).toBeVisible({ timeout: 15_000 });
    await revealButton(page).tap();
    const share = dialog(page).getByRole('button', { name: L.en.share });
    await expect(share).toBeVisible({ timeout: 15_000 });
    await expect(saveLink(page)).toHaveCount(0);
    await page.waitForTimeout(SETTLE_MS);
    const downloads: Download[] = [];
    page.on('download', (d) => downloads.push(d));
    await share.tap();
    const size = sizeOf({ level: 'Extreme', score: 3376, line: 'Extreme · HoDoKu 3376', site: true });
    await expect.poll(() => page.evaluate(() => (window as any).__shared)).toEqual([{ name: 'hodoku-rating-extreme-3376.png', type: 'image/png', ...size }]);
    await expect.poll(() => lines.length).toBe(2);
    expect(lines).toEqual([ratedLine('Extreme'), { ...ratedLine('Extreme'), event: 'shared', what: 'gauge', via: 'sheet' }]);
    // the sheet closed without a choice: nothing saved behind the player's back, nothing counted
    await page.evaluate(() => ((window as any).__closeSheet = true));
    await share.tap();
    await page.waitForTimeout(1500);
    expect(lines).toHaveLength(2);
    expect(downloads).toEqual([]);
    await expect(share).toBeVisible();
  });
});

// the tick stands under the link on most phones (beside it only where a
// phone is wide and the words short), so what lies nearest Load is the
// tick there: the near miss is aimed between Load and whichever of the two
// stands lowest, at each width, and under each of them
for (const { name, use } of [
  { name: 'a click on a computer', use: { viewport: { width: 1280, height: 800 } } },
  { name: 'a tap on a 360 px phone', use: { viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true } },
  { name: 'a tap on a 390 px phone', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
  { name: 'a tap on a 412 px phone', use: { viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true } }
] as { name: string; use: { viewport: { width: number; height: number }; hasTouch?: boolean; isMobile?: boolean } }[]) {
  test.describe(name, () => {
    test.use(use);

    test('that just misses Load, between it and the link or the tick over it, saves nothing, counts nothing and turns nothing; the link itself still saves', async ({ page }) => {
      const { lines } = await watchApi(page);
      await start(page);
      await openImport(page);
      await reveal(page, WAPO);
      await expect.poll(() => lines.length).toBe(1);
      const downloads: Download[] = [];
      page.on('download', (d) => downloads.push(d));
      const l = (await loadButton(page).boundingBox())!;
      const link = (await saveLink(page).boundingBox())!;
      // the tick's whole target: its box and its words (the label a finger presses)
      const site = (await dialog(page).locator('.import-site').boundingBox())!;
      // each kept a finger's reach and more from Load, which lies under them
      const foot = Math.max(link.y + link.height, site.y + site.height);
      expect(l.y - (link.y + link.height)).toBeGreaterThanOrEqual(32);
      expect(l.y - (site.y + site.height)).toBeGreaterThanOrEqual(32);
      // a finger's target is a finger high, the tick's as the link's
      if (use.hasTouch) for (const target of [link, site]) expect(target.height).toBeGreaterThanOrEqual(44);
      // a pointer just over Load's edge and just under the lowest words; a finger a little further from each; under the link and under the tick
      const reach = use.hasTouch ? 10 : 2;
      for (const x of [link.x + link.width / 2, site.x + site.width / 2]) {
        expect(x).toBeGreaterThan(l.x);
        expect(x).toBeLessThan(l.x + l.width);
        for (const y of [l.y - reach - 1, (l.y + foot) / 2, foot + reach]) {
          if (use.hasTouch) await page.touchscreen.tap(x, y);
          else await page.mouse.click(x, y);
          // each press alone turns nothing (two that each turned the tick would leave it as it was)
          await expect(tick(page)).toBeChecked();
        }
      }
      await page.waitForTimeout(1500);
      expect(downloads).toEqual([]);
      expect(lines).toEqual([ratedLine('Extreme')]);
      await expect(tick(page)).toBeChecked();
      await expect(dialog(page)).toBeVisible();
      await expect(figure(page)).toHaveText('Extreme · HoDoKu 3376');
      // the link's own words save, once
      const [download] = await Promise.all([page.waitForEvent('download'), use.hasTouch ? saveLink(page).tap() : saveLink(page).click()]);
      expect(download.suggestedFilename()).toBe('hodoku-rating-extreme-3376.png');
      await expect.poll(() => lines.length).toBe(2);
      expect(lines[1]).toEqual({ ...ratedLine('Extreme'), event: 'shared', what: 'gauge', via: 'save' });
    });
  });
}

for (const theme of ['light', 'dark'] as const) {
  test.describe(`on a 320 px phone, in the ${theme} theme`, () => {
    test.use({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true });

    test('Reveal rating is lighter than Load, the stack small and muted, and all of it reads clearly', async ({ page }) => {
      await watchApi(page);
      await start(page, { settings: { theme, themePicked: true } });
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await openImport(page);
      await box(page).fill(WAPO);
      await expect(revealButton(page)).toBeVisible({ timeout: 15_000 });
      /** the ink of an element against the dialog's panel, by WCAG's formula, and its size and fill */
      const inkOf = (target: Locator) =>
        target.evaluate((el) => {
          const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
          const lum = (c: string) => {
            const [r, g, b] = rgb(c).map((v) => {
              const s = v / 255;
              return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
            });
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          const cs = getComputedStyle(el);
          const a = lum(cs.color);
          const b = lum(getComputedStyle(el.closest('.modal')!).backgroundColor);
          return { contrast: (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), size: parseFloat(cs.fontSize), fill: cs.backgroundColor, underlined: cs.textDecorationLine.includes('underline') };
        });
      const load = await inkOf(loadButton(page));
      const button = await inkOf(revealButton(page));
      expect(button.fill).toBe('rgba(0, 0, 0, 0)');
      expect(load.fill).not.toBe('rgba(0, 0, 0, 0)');
      expect(button.contrast).toBeGreaterThanOrEqual(4.5);
      await revealButton(page).tap();
      await expect(ready(page)).toBeVisible({ timeout: 15_000 });
      for (const part of [figure(page), saveLink(page), dialog(page).locator('.import-site')]) {
        const ink = await inkOf(part);
        expect(ink.contrast).toBeGreaterThanOrEqual(4.5);
        expect(ink.size).toBeLessThan(load.size);
        expect(ink.fill).toBe('rgba(0, 0, 0, 0)');
      }
      expect((await inkOf(saveLink(page))).underlined).toBe(true);
    });
  });
}

/** the widths under which Load stands right under the box and the place under Load (styles.css) */
const ZOOMED_UNDER = 320;

/**
 * Where the button or the stack sits, from the box's top-left so a dialog
 * that scrolls reads the same: Load, the place over it (under it on a
 * zoomed phone), the board, the element; whether it is beside the board
 * or under it, how far from the place's top (or the board's foot) and from
 * its left edge it starts, how far the button ends from the dialog's right
 * edge, whether it ends inside the place, how far over Load the link ends,
 * words broken across lines, and whether anything runs past the box's
 * edges, which are the dialog's content edges, or scrolls sideways.
 */
const placeOf = (modal: Locator, which: 'button' | 'stack') =>
  modal.evaluate((m, which) => {
    const area = m.querySelector('textarea')!.getBoundingClientRect();
    const place = m.querySelector('.import-read')!;
    const read = place.getBoundingClientRect();
    const l = m.querySelector('.import-load')!.getBoundingClientRect();
    const b = m.querySelector('.import-board')!.getBoundingClientRect();
    const el = (which === 'button' ? place.querySelector('.import-reveal') : place.querySelector('.import-stack')) as HTMLElement;
    const at = (r: DOMRect) => ({ x: Math.round((r.left - area.left) * 10) / 10, y: Math.round((r.top - area.top) * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 });
    const e = el.getBoundingClientRect();
    // the words: the button's own, or the stack's lines (the figure, the link, the tick)
    const parts = which === 'button' ? [el] : ([...el.querySelectorAll('.import-figure, .import-save, .import-site')] as HTMLElement[]);
    const ends = parts.map((p) => {
      const range = document.createRange();
      range.selectNodeContents(p);
      return range.getBoundingClientRect().right;
    });
    const right = which === 'button' ? e.right : Math.max(...ends);
    const gap = parseFloat(getComputedStyle(place).columnGap) || 0;
    // a word broken across lines: its letters on more than one line
    let broken = 0;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const text = node.textContent ?? '';
      for (const m2 of text.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, m2.index!);
        range.setEnd(node, m2.index! + m2[0].length);
        const tops = new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top)));
        if (tops.size > 1) broken++;
      }
    }
    const lefts = [e.left, ...parts.map((p) => p.getBoundingClientRect().left)];
    // the button's words past its own edge (its border and padding): px over, 0 for none
    let spills = 0;
    if (which === 'button') {
      const cs = getComputedStyle(el);
      const inLeft = e.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft);
      const inRight = e.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight);
      const range = document.createRange();
      range.selectNodeContents(el);
      for (const r of [...range.getClientRects()].filter((r) => r.width > 0)) spills = Math.max(spills, inLeft - r.left, r.right - inRight);
      if (el.scrollWidth > el.clientWidth) spills = Math.max(spills, el.scrollWidth - el.clientWidth);
      spills = Math.round(Math.max(0, spills) * 10) / 10;
    }
    const beside = e.left >= b.right - 0.5 && e.top < b.bottom;
    const link = which === 'stack' ? el.querySelector('.import-save')?.getBoundingClientRect() : undefined;
    const site = which === 'stack' ? el.querySelector('.import-site')?.getBoundingClientRect() : undefined;
    const round = (n: number) => Math.round(n * 10) / 10;
    return {
      spills,
      load: at(l),
      read: at(read),
      board: at(b),
      el: at(e),
      beside,
      under: e.top >= b.bottom - 0.5,
      /** from the place's top beside the board; from the board's foot under it */
      fromTop: round(beside ? e.top - read.top : e.top - b.bottom),
      /** from its left edge: the place's gap right of the board, or the box's left */
      fromLeft: round(beside ? e.left - (b.right + gap) : e.left - area.left),
      /** how far the button's edge ends from the dialog's right edge */
      toRight: round(area.right - e.right),
      /** it ends inside the place: nothing it holds can push Load */
      within: e.bottom <= read.bottom + 0.5,
      /** how far over Load the link ends (beside the board); how far under Load it starts (a zoomed phone) */
      linkFromLoad: link ? round(beside ? l.top - link.bottom : link.top - l.bottom) : null,
      /** how far over Load the lowest thing to press ends, the link or, where it stands under the link, the tick (beside the board) */
      lowestFromLoad: link && site && beside ? round(l.top - Math.max(link.bottom, site.bottom)) : null,
      broken,
      inside: Math.min(...lefts) >= area.left - 0.5 && Math.max(e.right, right) <= area.right + 0.5,
      sideways: document.documentElement.scrollWidth > window.innerWidth || m.scrollWidth > m.clientWidth,
      /** all the dialog holds, top to foot: what grows it would move what follows */
      holds: m.scrollHeight
    };
  }, which);

type Place = Awaited<ReturnType<typeof placeOf>>;

/**
 * The layout rule. Beside the board: hanging from the place's top, at the
 * place's one left edge (its gap right of the board), ending inside the
 * place, the button reaching the dialog's right edge, the link and the
 * tick, whichever stands lowest, a finger's reach and more over Load. On
 * a zoomed phone: under the board, at the
 * box's left edge, the button as wide as the dialog. Either way: words
 * whole, inside the button's edge and the dialog, nothing sideways.
 */
function holdsTheRule(p: Place, what: string, { zoomed = false } = {}) {
  if (zoomed) expect(p.under, `${what}: under the board on a zoomed phone`).toBe(true);
  else expect(p.beside, `${what}: beside the board`).toBe(true);
  if (zoomed) {
    expect(p.fromTop, `${what}: close under the board`).toBeGreaterThanOrEqual(7.5);
    expect(p.fromTop).toBeLessThanOrEqual(8.5);
  } else {
    expect(Math.abs(p.fromTop), `${what}: hangs from the place's top (${p.fromTop} px off)`).toBeLessThanOrEqual(0.5);
    expect(p.within, `${what}: ends inside the place`).toBe(true);
  }
  expect(Math.abs(p.fromLeft), `${what}: at the one left edge (${p.fromLeft} px off)`).toBeLessThanOrEqual(0.5);
  if (what.endsWith('button')) expect(Math.abs(p.toRight), `${what}: reaches the dialog's right edge`).toBeLessThanOrEqual(0.5);
  if (p.linkFromLoad !== null && !zoomed) expect(p.linkFromLoad, `${what}: the link a finger's reach and more over Load`).toBeGreaterThanOrEqual(32);
  if (p.lowestFromLoad !== null && !zoomed) expect(p.lowestFromLoad, `${what}: the lowest of the link and the tick a finger's reach and more over Load`).toBeGreaterThanOrEqual(32);
  expect(p.broken, `${what}: words whole`).toBe(0);
  expect(p.spills, `${what}: words inside the button's edge`).toBeLessThanOrEqual(0.5);
  expect(p.inside, `${what}: inside the dialog`).toBe(true);
  expect(p.sideways, `${what}: nothing sideways`).toBe(false);
}

/** Load's place, from the box's top-left */
const loadAt = (modal: Locator) =>
  modal.evaluate((m) => {
    const area = m.querySelector('textarea')!.getBoundingClientRect();
    const l = m.querySelector('.import-load')!.getBoundingClientRect();
    return { x: Math.round((l.left - area.left) * 10) / 10, y: Math.round((l.top - area.top) * 10) / 10, w: Math.round(l.width * 10) / 10, h: Math.round(l.height * 10) / 10 };
  });

/** the box, the place and Load, as they stand under each other: the gaps between them, and all the dialog holds */
const column = (modal: Locator) =>
  modal.evaluate((m) => {
    const area = m.querySelector('textarea')!.getBoundingClientRect();
    const read = m.querySelector('.import-read')!.getBoundingClientRect();
    const l = m.querySelector('.import-load')!.getBoundingClientRect();
    const round = (n: number) => Math.round(n * 10) / 10;
    return { boxToPlace: round(read.top - area.bottom), placeToLoad: round(l.top - read.bottom), boxToLoad: round(l.top - area.bottom), loadToPlace: round(read.top - l.bottom), place: round(read.height), holds: m.scrollHeight };
  });

/**
 * Why a text reads as no puzzle, and Load's refusal of it, where the
 * preview would stand: the place 8 px under the box and Load 12 px under
 * the place, close (the owner, of the box and Load: "It can be closer
 * from a UX point of view"); the words come quietly as the text is typed,
 * several lines of them, from the place's top and the dialog's left edge,
 * wrapping between words inside the dialog, and are spoken; Load pressed,
 * they take the danger ink and are said afresh; and through all of it
 * Load does not move in the dialog, nor does anything the dialog holds
 * grow. An edit to an empty box clears them, they take no room, and what
 * the box reads stands there again. On a zoomed phone Load stands 8 px
 * under the box and the place under Load, where the words take the room
 * they need.
 *
 * And it is seen: the refusal lies inside what the dialog shows. Where it
 * would lie outside that (a short screen: a phone held sideways, a zoomed
 * one), the dialog scrolls just enough to show it, Load still in view,
 * and Load moves on the screen by that much and no more; where it is in
 * view, nothing scrolls and Load does not move on the screen either, as
 * on every phone held upright and computer screen this walks (`still`).
 * Load pressed again with the same refusal, after the dialog has been
 * scrolled away from it, is answered the same way: the refusal brought
 * into view again where it is out of sight, and said again.
 */
async function refusalComesAndGoes(page: Page, lang: Lang, { still = true } = {}) {
  const modal = dialog(page, lang);
  const zoomed = page.viewportSize()!.width < ZOOMED_UNDER;
  const empty = await column(modal);
  if (zoomed) {
    expect(empty.boxToLoad, `${lang}: Load close under the box`).toBeGreaterThanOrEqual(7.5);
    expect(empty.boxToLoad).toBeLessThanOrEqual(8.5);
    expect(empty.loadToPlace, `${lang}: the place close under Load`).toBeGreaterThanOrEqual(11.5);
    expect(empty.loadToPlace).toBeLessThanOrEqual(12.5);
  } else {
    expect(empty.boxToPlace, `${lang}: the place close under the box`).toBeGreaterThanOrEqual(7.5);
    expect(empty.boxToPlace).toBeLessThanOrEqual(8.5);
    expect(empty.placeToLoad, `${lang}: Load close under the place`).toBeGreaterThanOrEqual(11.5);
    expect(empty.placeToLoad).toBeLessThanOrEqual(12.5);
  }
  // while the box is empty the place says what it reads: four chips and a line, inside the place
  await expect(modal.locator('.import-chips li')).toHaveCount(4);
  const formats = await modal.evaluate((m) => {
    const read = m.querySelector('.import-read')!.getBoundingClientRect();
    const f = m.querySelector('.import-formats')!.getBoundingClientRect();
    return { over: f.top - read.top, under: read.bottom - f.bottom, left: f.left - read.left, right: read.right - f.right };
  });
  expect(Math.min(formats.over, formats.under), `${lang}: what the box reads fits its place`).toBeGreaterThanOrEqual(-0.5);
  expect(Math.max(Math.abs(formats.left), Math.abs(formats.right)), `${lang}: from edge to edge`).toBeLessThanOrEqual(0.5);
  const load0 = await loadAt(modal);
  // a text that reads as no puzzle says why as it is typed, quietly: no danger ink before Load is pressed, and Load where it was
  await box(page, lang).fill('the hardest one I could find');
  await expect(refusal(page, lang)).not.toBeEmpty();
  await expect(refusal(page, lang)).not.toHaveClass(/dialog-error/);
  await expect(refusal(page, lang)).toHaveAttribute('aria-live', 'polite');
  await expect(modal.locator('.import-formats')).toHaveCount(0);
  const quiet = await refusal(page, lang).textContent();
  expect(await loadAt(modal), `${lang}: Load where it was, the words come`).toEqual(load0);
  if (!zoomed) expect((await column(modal)).holds, `${lang}: nothing grows as the words come`).toBe(empty.holds);
  await loadButton(page, lang).scrollIntoViewIfNeeded();
  const onScreen = (await loadButton(page, lang).boundingBox())!;
  const scrollTop = () => modal.evaluate((m) => m.scrollTop);
  const top0 = await scrollTop();
  if (page.viewportSize()!.width < 1000) await loadButton(page, lang).tap();
  else await loadButton(page, lang).click();
  await expect(refusal(page, lang)).toHaveClass(/dialog-error/);
  await expect(refusal(page, lang)).toHaveText(quiet!);
  await expect(refusal(page, lang)).toHaveAttribute('aria-live', 'polite');
  expect(await loadAt(modal), `${lang}: Load where it was, in the dialog`).toEqual(load0);
  if (!zoomed) expect((await column(modal)).holds, `${lang}: nothing grows as Load refuses`).toBe(empty.holds);
  const scrolled = (await scrollTop()) - top0;
  const now = (await loadButton(page, lang).boundingBox())!;
  expect(now.x, `${lang}: Load where it was across the screen`).toBe(onScreen.x);
  expect(now.y - onScreen.y, `${lang}: Load moved on the screen by the dialog's scroll, and no more`).toBeCloseTo(-scrolled, 1);
  if (still) expect(scrolled, `${lang}: nothing scrolls, and Load stays where it was on the screen`).toBe(0);
  const seen = () => modal.evaluate((m) => {
    const area = m.querySelector('textarea')!.getBoundingClientRect();
    const read = m.querySelector('.import-read')!.getBoundingClientRect();
    const load = m.querySelector('.import-load')!.getBoundingClientRect();
    const el = m.querySelector('.import-refusal')!;
    const r = el.getBoundingClientRect();
    // what the dialog shows, on the screen
    const d = m.getBoundingClientRect();
    const top = Math.max(d.top + m.clientTop, 0);
    const bottom = Math.min(d.top + m.clientTop + m.clientHeight, window.innerHeight);
    // a word broken across lines (a break after a hyphen is a line's own)
    let broken = 0;
    const text = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode()!;
    for (const w of (text.textContent ?? '').matchAll(/[^\s-]+-?/g)) {
      const range = document.createRange();
      range.setStart(text, w.index!);
      range.setEnd(text, w.index! + w[0].length);
      if (new Set([...range.getClientRects()].filter((x) => x.width > 0).map((x) => Math.round(x.top))).size > 1) broken++;
    }
    const lines = Math.round(r.height / parseFloat(getComputedStyle(el).lineHeight));
    return {
      /** from the place's top */
      fromTop: r.top - read.top,
      /** how far inside the place's foot it ends: 0 or more, Load not pushed */
      inPlace: read.bottom - r.bottom,
      /** how far under Load it starts (a zoomed phone) */
      underLoad: r.top - load.bottom,
      left: r.left - area.left,
      inside: r.left >= area.left - 0.5 && r.right <= area.right + 0.5,
      lines,
      broken,
      sideways: document.documentElement.scrollWidth > window.innerWidth || m.scrollWidth > m.clientWidth,
      /** how far it lies outside what the dialog shows, over it or under it: 0 or less, seen whole */
      outside: Math.round(Math.max(top - r.top, r.bottom - bottom) * 10) / 10,
      /** how far Load lies outside what the dialog shows: 0 or less, in view */
      loadOutside: Math.round(Math.max(top - load.top, load.bottom - bottom) * 10) / 10,
      /** Load from the top of what the dialog shows */
      loadFromTop: Math.round((load.top - top) * 10) / 10,
      /** Load's foot from the foot of what the dialog shows */
      loadToFoot: Math.round((bottom - load.bottom) * 10) / 10,
      /** taller, with Load, than what the dialog shows */
      tall: Math.max(r.bottom, load.bottom) - Math.min(r.top, load.top) > bottom - top
    };
  });
  const shown = await seen();
  if (zoomed) {
    expect(shown.underLoad, `${lang}: the refusal under Load`).toBeGreaterThanOrEqual(11.5);
    expect(shown.underLoad).toBeLessThanOrEqual(12.5);
  } else {
    expect(Math.abs(shown.fromTop), `${lang}: the refusal from the place's top`).toBeLessThanOrEqual(0.5);
    expect(shown.inPlace, `${lang}: the refusal ends inside the place`).toBeGreaterThanOrEqual(-0.5);
  }
  expect(Math.abs(shown.left), `${lang}: at the dialog's left edge`).toBeLessThanOrEqual(0.5);
  expect(shown.lines, `${lang}: several lines`).toBeGreaterThanOrEqual(2);
  expect(shown.broken, `${lang}: wrapped between words`).toBe(0);
  expect(shown.inside, `${lang}: inside the dialog`).toBe(true);
  expect(shown.sideways, `${lang}: nothing sideways`).toBe(false);
  // seen: whole, Load in view with it; or, taller with Load than what the
  // dialog shows, as much of it as shows with Load still in view: Load at
  // the top and the refusal from its start under it (a zoomed phone), or
  // Load at the foot and the refusal's end over it
  if (shown.tall) expect(Math.abs(zoomed ? shown.loadFromTop : shown.loadToFoot), `${lang}: Load at the edge, the refusal filling the rest`).toBeLessThanOrEqual(0.5);
  else {
    expect(shown.outside, `${lang}: the refusal seen whole (${shown.outside} px outside what the dialog shows)`).toBeLessThanOrEqual(0.5);
    expect(shown.loadOutside, `${lang}: Load in view`).toBeLessThanOrEqual(0.5);
  }
  // and the dialog scrolled only where the refusal would have lain out of sight
  expect(scrolled !== 0, `${lang}: scrolled ${scrolled} px, only to bring the refusal into view`).toBe(shown.outside + Math.abs(scrolled) > 0.5);
  // Load pressed again, the box as it was, so the refusal is the same.
  // On a screen that shows less than the dialog holds (a zoomed phone, a
  // phone held sideways), the player has scrolled the dialog away from the
  // refusal first, Load still in view: up, to read the box again, where
  // the refusal stands under Load; elsewhere as far as Load lets it, Load
  // as high in what the dialog shows as it goes. Answered in sight once
  // more, and said once more: a fresh line in the live region
  if (!still) {
    await modal.evaluate((m, zoomed) => (m.scrollTop = zoomed ? 0 : m.scrollHeight), zoomed);
    await loadButton(page, lang).scrollIntoViewIfNeeded();
    if (!zoomed)
      await modal.evaluate((m) => {
        const d = m.getBoundingClientRect();
        const l = m.querySelector('.import-load')!.getBoundingClientRect();
        m.scrollTop += l.top - Math.max(d.top + m.clientTop, 0);
      });
  }
  const top1 = await scrollTop();
  const words = await refusal(page, lang).textContent();
  await refusal(page, lang).evaluate((el) => {
    const w = window as unknown as { __said: string[] };
    w.__said = [];
    new MutationObserver((records) => {
      for (const r of records) for (const n of r.addedNodes) if (n.textContent) w.__said.push(n.textContent);
    }).observe(el, { childList: true, subtree: true });
  });
  if (page.viewportSize()!.width < 1000) await loadButton(page, lang).tap();
  else await loadButton(page, lang).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __said: string[] }).__said), { message: `${lang}: said again` }).toEqual([words]);
  await expect(refusal(page, lang)).toHaveText(words!);
  const again = await seen();
  if (again.tall) expect(Math.abs(zoomed ? again.loadFromTop : again.loadToFoot), `${lang}: pressed again, Load at the edge`).toBeLessThanOrEqual(0.5);
  else {
    expect(again.outside, `${lang}: pressed again, the refusal seen whole (${again.outside} px outside what the dialog shows)`).toBeLessThanOrEqual(0.5);
    expect(again.loadOutside, `${lang}: pressed again, Load in view`).toBeLessThanOrEqual(0.5);
  }
  if (still) expect((await scrollTop()) - top1, `${lang}: pressed again, nothing scrolls`).toBe(0);
  expect(await loadAt(modal)).toEqual(load0);
  // an edit to an empty box clears it: Load stays, the refusal takes no
  // room, and what the box reads stands there again
  await box(page, lang).fill('');
  await expect(refusal(page, lang)).toBeEmpty();
  expect(await loadAt(modal)).toEqual(load0);
  if (still) expect(await loadButton(page, lang).boundingBox()).toEqual(onScreen);
  expect(await refusal(page, lang).evaluate((el) => el.getBoundingClientRect().height)).toBe(0);
  await expect(modal.locator('.import-formats')).toBeVisible();
  expect(await column(modal), `${lang}: all as it was before the text`).toEqual(empty);
}

/**
 * The whole way through, Load never moving: why a text is no puzzle and
 * Load's refusal of it, coming and going (refusalComesAndGoes), the empty
 * dialog, the board with the button, the stack, a save and its "✓", the
 * tick turned; and, wherever the place stands over Load, nothing the
 * dialog holds growing. Returns where each sat.
 */
async function walk(page: Page, lang: Lang, { sheet = false, zoomed = false } = {}) {
  const modal = dialog(page, lang);
  expect(page.viewportSize()!.width < ZOOMED_UNDER).toBe(zoomed);
  await refusalComesAndGoes(page, lang, { still: !zoomed });
  const load0 = await loadAt(modal);
  const empty = await column(modal);
  await box(page, lang).fill(WAPO);
  // where Load is on the screen, once the box is filled (a dialog that scrolls may have brought the box into view)
  const onScreen = await loadButton(page, lang).boundingBox();
  await expect(revealButton(page, lang)).toBeVisible({ timeout: 15_000 });
  expect(await loadButton(page, lang).boundingBox()).toEqual(onScreen);
  const button = await placeOf(modal, 'button');
  holdsTheRule(button, `${lang} button`, { zoomed });
  expect(button.load).toEqual(load0);
  // the board: square, from the dialog's left edge, at the place's top; over Load, as high as its place where the place is no higher than it needs
  expect(Math.abs(button.board.w - button.board.h), `${lang}: the board square`).toBeLessThanOrEqual(0.5);
  expect(Math.abs(button.board.x), `${lang}: the board at the left edge`).toBeLessThanOrEqual(0.5);
  expect(Math.abs(button.board.y - button.read.y), `${lang}: the board at the place's top`).toBeLessThanOrEqual(0.5);
  if (!zoomed) expect(button.holds, `${lang}: nothing grows as the board comes`).toBe(empty.holds);
  // the player sees the button before pressing it (a zoomed phone's dialog may first scroll to it); from there, nothing moves Load
  await revealButton(page, lang).scrollIntoViewIfNeeded();
  const atPress = await loadButton(page, lang).boundingBox();
  if (page.viewportSize()!.width < 1000) await revealButton(page, lang).tap();
  else await revealButton(page, lang).click();
  const label = sheet ? L[lang].share : L[lang].save;
  const link = modal.getByRole('button', { name: label });
  await expect(link).toBeVisible({ timeout: 15_000 });
  await expect(figure(page, lang)).toHaveText(L[lang].wapo);
  await expect(link).toBeFocused();
  // a press there now is one of its own, not the second half of a double press on Reveal
  await page.waitForTimeout(SETTLE_MS);
  const revealed = await placeOf(modal, 'stack');
  holdsTheRule(revealed, `${lang} stack`, { zoomed });
  expect(revealed.load).toEqual(load0);
  // the stack comes where the button was: the same top, the same left edge
  expect(Math.abs(revealed.el.y - button.el.y), `${lang}: the stack where the button was`).toBeLessThanOrEqual(0.5);
  expect(Math.abs(revealed.el.x - button.el.x)).toBeLessThanOrEqual(0.5);
  // and on the screen: nothing moves Load, and the focus moved to the link scrolls nothing, on a zoomed phone too
  expect(await loadButton(page, lang).boundingBox()).toEqual(atPress);
  if (!zoomed) expect(atPress).toEqual(onScreen);
  if (!zoomed) expect(revealed.holds, `${lang}: nothing grows as the stack comes`).toBe(empty.holds);
  // where the dialog is taller than the screen (a zoomed phone), the player scrolls to the link and the tick before pressing them
  await tick(page, lang).scrollIntoViewIfNeeded();
  await link.scrollIntoViewIfNeeded();
  const tickAt = await tick(page, lang).boundingBox();
  const linkAt = (await link.boundingBox())!;
  if (!sheet) {
    const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
    expect(download.suggestedFilename()).toBe('hodoku-rating-extreme-3376.png');
    const done = modal.getByRole('button', { name: L[lang].saved });
    await expect(done).toBeVisible();
    expect(await loadAt(modal)).toEqual(load0);
    if (!zoomed) expect(await loadButton(page, lang).boundingBox()).toEqual(onScreen);
    expect(await tick(page, lang).boundingBox()).toEqual(tickAt);
    const doneAt = (await done.boundingBox())!;
    expect(doneAt.y).toBeCloseTo(linkAt.y, 0);
    expect(doneAt.x).toBeCloseTo(linkAt.x, 0);
    expect(doneAt.x + doneAt.width).toBeCloseTo(linkAt.x + linkAt.width, 0);
    await expect(link).toBeVisible({ timeout: 4_000 });
  }
  await tick(page, lang).uncheck();
  expect(await loadAt(modal)).toEqual(load0);
  expect(await tick(page, lang).boundingBox()).toEqual(tickAt);
  await tick(page, lang).check();
  return { button, revealed };
}

for (const { width, use } of [
  { width: 320, use: { viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true } },
  { width: 360, use: { viewport: { width: 360, height: 760 }, hasTouch: true, isMobile: true } },
  { width: 412, use: { viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true } },
  { width: 1280, use: { viewport: { width: 1280, height: 800 } } }
]) {
  for (const lang of ['en', 'nb', 'es'] as const) {
    test.describe(`${width} px, in ${lang}`, () => {
      test.use(use);

      test('beside the board, hanging from the place\'s top at one left edge; Load never moves and nothing grows; words whole, inside, nothing sideways', async ({ page }) => {
        const { lines } = await watchApi(page);
        await start(page, { lang });
        await openImport(page, lang);
        await walk(page, lang);
        await expect.poll(() => lines.map((x) => x.event)).toEqual(['rated', 'shared']);
      });
    });
  }
}

for (const lang of ['en', 'nb', 'es'] as const) {
  test.describe(`a 412 px phone whose share sheet takes files, in ${lang}`, () => {
    test.use({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });

    test('the Share label holds the layout rule too', async ({ page }) => {
      await watchApi(page);
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'canShare', { value: (d: ShareData) => !!d?.files?.length, configurable: true });
        Object.defineProperty(navigator, 'share', { value: () => Promise.resolve(), configurable: true });
      });
      await start(page, { lang });
      await openImport(page, lang);
      await walk(page, lang, { sheet: true });
      await expect(dialog(page, lang).getByRole('button', { name: L[lang].save })).toHaveCount(0);
    });
  });
}

/**
 * "Rating…" in the stack, for a puzzle pasted once the rating shows and
 * slow to rate (AI Escargot), as the page draws it each time it changes:
 * its words inside the box's edges, which are the dialog's content edges,
 * with nothing to break them but their spaces, hyphens and soft hyphens
 * (so no word is cut inside itself to fit: src/content/softHyphens.ts;
 * "Regner ut vanskelighetsgraden…" is wider than a 160 px dialog's room)
 */
async function ratingInside(page: Page, lang: Lang) {
  await dialog(page, lang).evaluate((m) => {
    const seen: { text: string; out: string[] }[] = ((window as unknown as { __rating: unknown[] }).__rating = []);
    const row = m.querySelector('.import-read')!;
    new MutationObserver(() => {
      const f = row.querySelector<HTMLElement>('.import-figure');
      if (!f || !(f.textContent ?? '').includes('…')) return;
      const area = m.querySelector('textarea')!.getBoundingClientRect();
      const was = [f.style.overflowWrap, f.style.wordBreak];
      f.style.overflowWrap = f.style.wordBreak = 'normal';
      const out: string[] = [];
      const walker = document.createTreeWalker(f, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const r of range.getClientRects())
          if (r.width > 0 && (r.left < area.left - 0.5 || r.right > area.right + 0.5)) out.push(`${Math.round(r.left)}..${Math.round(r.right)} of ${Math.round(area.left)}..${Math.round(area.right)}`);
      }
      [f.style.overflowWrap, f.style.wordBreak] = was;
      seen.push({ text: f.textContent ?? '', out });
    }).observe(row, { subtree: true, childList: true, characterData: true });
  });
  await box(page, lang).fill(ESCARGOT);
  await expect(figure(page, lang)).toHaveText(L[lang].rating, { timeout: 5_000 });
  await expect(figure(page, lang)).not.toHaveText(L[lang].rating, { timeout: 15_000 });
  const seen = await page.evaluate(() => (window as unknown as { __rating: { text: string; out: string[] }[] }).__rating);
  expect(seen.length, `${lang}: "Rating…" drawn`).toBeGreaterThan(0);
  for (const s of seen) expect(s.out, `${lang}: "${s.text}" inside the dialog, no word cut inside itself`).toEqual([]);
}

// a phone zoomed to 200% and to 150% (Chrome's and Safari's page zoom lay
// the page out this narrow; a 320 px phone at 200% is 160 px): Load right
// under the box, and under Load the board as wide as the dialog, the
// button and then the stack under it, their words inside, lines wrapping
// only between words
for (const width of [160, 180, 240]) {
  for (const lang of ['en', 'nb', 'es'] as const) {
    test.describe(`a phone zoomed to ${width} px, in ${lang}`, () => {
      test.use({ viewport: { width, height: Math.round(width * 2.05) }, hasTouch: true, isMobile: true });

      test('Load stays where it was, right under the box; the board, the button and the stack take their place under it, words whole and inside the dialog', async ({ page }) => {
        const { lines } = await watchApi(page);
        await start(page, { lang, settings: { useUniqueness: false } });
        await openImport(page, lang);
        // Load inside the dialog, even where its words take two lines
        const edge = await dialog(page, lang).evaluate((m) => {
          const area = m.querySelector('textarea')!.getBoundingClientRect();
          const l = m.querySelector('.import-load')!.getBoundingClientRect();
          return { right: l.right - area.right, sideways: document.documentElement.scrollWidth > window.innerWidth };
        });
        expect(edge.right).toBeLessThanOrEqual(0.5);
        expect(edge.sideways).toBe(false);
        await walk(page, lang, { zoomed: true });
        await expect.poll(() => lines.map((x) => x.event)).toEqual(['rated', 'shared']);
        await ratingInside(page, lang);
      });
    });
  }
}
