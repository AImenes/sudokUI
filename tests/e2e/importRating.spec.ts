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
 * closed without loading, the game on the board is as it was and nothing
 * is sent, no start counted; the line keeps its room, so the Load button
 * never moves under the pointer, on a 320 px phone in the light and the
 * dark theme; and with the difficulty hidden there is no line at all.
 */
import { test, expect, Page } from '@playwright/test';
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

test('closed without loading, the game is as it was: nothing sent, no start counted, no technique named, no earlier paste shown', async ({ page }) => {
  // every request to the app's API, answered here so nothing reaches a server
  const calls: string[] = [];
  const lines: { event: string }[] = [];
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    calls.push(url.pathname);
    if (url.pathname === '/api/t') lines.push(...JSON.parse(route.request().postData() ?? '[]'));
    await route.fulfill({ status: 204 });
  });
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
  // a puzzle the worker takes a second over says it is rating meanwhile
  await box2.fill(ESCARGOT);
  await expect(line(page)).toHaveText('Rating…', { timeout: 5_000 });
  await expect(line(page)).toHaveAttribute('aria-busy', 'true');
  await expect(line(page)).toHaveText(RATED, { timeout: 15_000 });
  await expect(line(page)).not.toHaveAttribute('aria-busy');

  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
  // a moment for anything that would go: a start line waits a second for company
  await page.waitForTimeout(1500);
  expect(calls.slice(sent)).toEqual([]);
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
      const at = await load.boundingBox();
      const empty = (await line(page).boundingBox())!;
      await dialog(page).locator('textarea').fill(WAPO);
      await expect(line(page)).toHaveText('Unfair · HoDoKu 1322', { timeout: 15_000 });
      expect(await load.boundingBox()).toEqual(at);
      const full = (await line(page).boundingBox())!;
      expect(full.height).toBe(empty.height);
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
  await load.click();
  await expect(line(page)).toHaveText('The puzzle has more than one solution.');
  await expect(line(page)).toHaveClass(/dialog-error/);
  await expect(dialog(page).locator('.dialog-error')).toHaveCount(1);
  expect(await load.boundingBox()).toEqual(at);
  // the box changed: the reason goes, and the line comes back for the puzzle
  await box.fill(WAPO);
  await expect(dialog(page).locator('.dialog-error')).toHaveCount(0);
  await expect(line(page)).toHaveText('Unfair · HoDoKu 1322', { timeout: 15_000 });
  expect(await load.boundingBox()).toEqual(at);
});

test('with the difficulty hidden while playing, there is no line and the note does not promise one', async ({ page }) => {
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
});
