/**
 * New game keeps the puzzle you are in, in a real browser (docs/new-game.md,
 * "The game you were in"; docs/architecture.md, "A game is never lost"): a
 * level chosen in New puts the game under way aside, with its note beside
 * the board. A third game, where both the others hold real work, asks which
 * to keep, over the menu it was chosen in: the clock stands still, the
 * question names both games, Escape and Cancel leave everything as it was
 * with the menu still open, a reload finds both games, and either answer
 * keeps that game and says which went. On a phone 320 px wide, in both
 * button styles and five languages, nothing of it is cut off, and each
 * choice is easy to hit. What is asked when, and every way in, is
 * tests/keepGame.test.ts.
 */
import { test, expect, Page } from '@playwright/test';
import { parseGrid, gridToString } from '../../src/engine/board';
import { solve } from '../../src/engine/bruteForce';
import { publishedRating } from '../../src/engine/published';
import { toEntry } from '../../src/engine/worker';
import { field, level as chip } from './aimMenu';
import { gameOnBoard } from './ready';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const OTHER = '...6..9.1..95....4....4985..241....5....3....9....546..7549....3....12..1.2..3...';
type Lang = 'en' | 'nb' | 'es' | 'de' | 'fr';
const TITLE: Record<Lang, string> = {
  en: 'Which game do you want to keep?',
  nb: 'Hvilket spill vil du beholde?',
  es: '¿Qué partida quieres conservar?',
  de: 'Welches Spiel möchtest du behalten?',
  fr: 'Quelle partie voulez-vous garder\u202f?'
};

const saved = (page: Page) =>
  page.evaluate(() => {
    const raw = localStorage.getItem('sudokui-game-v1') ?? '{}';
    const s = JSON.parse(raw).state ?? {};
    type Cell = { given: boolean; value: number };
    const entries = (cells?: Cell[]) => (cells ?? []).filter((c) => !c.given && c.value).length;
    const of = (g?: { info?: { puzzle: string; level: string }; cells: Cell[] } | null) => (g?.info ? { puzzle: g.info.puzzle, level: g.info.level, entries: entries(g.cells) } : null);
    return { board: of(s), slot: of(s.setAside), asked: raw.includes('keepAsk') };
  });

/** correct digits in the next n open cells, a click on the cell, then the key */
async function enter(page: Page, n: number) {
  const s = await page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1')!).state as { info: { puzzle: string }; cells: { value: number }[] });
  const solution = gridToString(solve(parseGrid(s.info.puzzle)!)!);
  const board = page.locator('svg.board');
  await board.scrollIntoViewIfNeeded();
  const box = (await board.boundingBox())!;
  const before = s.cells.map((c, i) => (c.value ? -1 : i)).filter((i) => i >= 0);
  for (const cell of before.slice(0, n)) {
    await page.mouse.click(box.x + ((cell % 9) + 0.5) * (box.width / 9), box.y + (Math.floor(cell / 9) + 0.5) * (box.height / 9));
    await page.keyboard.press(`Digit${solution[cell]}`);
  }
  await expect.poll(async () => (await saved(page)).board?.entries).toBeGreaterThanOrEqual(n);
}

const menu = async (page: Page) => {
  await page.locator('.menu-row button').first().click();
  await expect(page.locator('.new-dialog')).toBeVisible();
};
const level = (page: Page, name: string) => page.locator(`.new-dialog .level-row[data-level="${name}"]`);
/** a technique's card in Learn, reached from the practice list */
const technique = async (page: Page) => {
  await page.locator('.menu-row button').nth(1).click();
  await page.locator('.modal').getByRole('button', { name: /X-Wing/ }).first().click();
};
const question = (page: Page) => page.locator('.keep-dialog');
/** an answer, pressed once the question has stood a moment: a press at once is the second half of a double one, and answers nothing */
const answer = (page: Page, name: RegExp) =>
  expect(async () => {
    if (await question(page).count()) await question(page).getByRole('button', { name }).click({ timeout: 1000 });
    await expect(question(page)).toHaveCount(0, { timeout: 100 });
  }).toPass();

/** the Easy game waits with six digits, a Medium one is on the board with five, and a Hard one is asked for in New */
async function asked(page: Page, { lang = 'en' as Lang, settings = {} as Record<string, unknown> } = {}) {
  await page.addInitScript((state) => {
    localStorage.setItem('sudokui-welcomed', '1');
    if (!localStorage.getItem('sudokui-settings-v1')) localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state, version: 2 }));
  }, { lang, theme: 'dark', themePicked: true, ...settings });
  await page.goto(`${lang === 'en' ? '/' : `/${lang}/`}#p=${EASY}`);
  await gameOnBoard(page, EASY);
  await enter(page, 6);
  await menu(page);
  await level(page, 'Medium').click();
  await expect(page.locator('.new-dialog')).toHaveCount(0);
  await expect.poll(() => saved(page)).toMatchObject({ board: { level: 'Medium' }, slot: { puzzle: EASY, entries: 6 } });
  await expect(page.locator('.set-aside')).toBeVisible();
  await enter(page, 5);
  await menu(page);
  await level(page, 'Hard').click();
  await expect(question(page)).toBeVisible();
}

test('a level chosen in New keeps the game under way; a third asks which to keep, and Escape, Cancel and the ✕ leave everything as it was, the menu open', async ({ page }) => {
  await asked(page);
  const before = await saved(page);
  expect(before).toMatchObject({ board: { level: 'Medium', entries: 5 }, slot: { puzzle: EASY, entries: 6 }, asked: false });
  const dialog = page.getByRole('dialog', { name: TITLE.en });
  // focus is in the question, and Tab stays there
  expect(await page.evaluate(() => !!document.activeElement?.closest('.keep-dialog'))).toBe(true);
  for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
  expect(await page.evaluate(() => !!document.activeElement?.closest('.keep-dialog'))).toBe(true);
  await expect(dialog.getByRole('button', { name: /^Keep your Medium game On the board now · \d+:\d\d played$/ })).toBeVisible();
  await expect(dialog.getByRole('button', { name: /^Keep your Easy game Set aside earlier · \d+:\d\d played$/ })).toBeVisible();
  // the clock stands still behind it, and the game's keys do nothing
  const clock = page.locator('.topbar .timer');
  const time = await clock.textContent();
  await page.keyboard.press('n');
  await page.keyboard.press('7');
  await expect(page.locator('.modal')).toHaveCount(2);
  await page.waitForTimeout(1600);
  expect(await clock.textContent()).toBe(time);
  // Escape answers the question alone; then the same by Cancel and by the ✕
  const ways = [() => page.keyboard.press('Escape'), () => answer(page, /^Cancel$/), () => answer(page, /^Close dialog$/)];
  for (const way of ways) {
    await expect(question(page)).toBeVisible();
    await way();
    await expect(question(page)).toHaveCount(0);
    await expect(page.locator('.new-dialog')).toBeVisible();
    // focus is back on the level that was pressed
    await expect(level(page, 'Hard')).toBeFocused();
    expect(await saved(page)).toEqual(before);
    await page.keyboard.press('Enter');
  }
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(page.locator('.modal')).toHaveCount(0);
  await expect(page.locator('.toast', { hasText: 'is gone' })).toHaveCount(0);
  // the clock goes on
  await expect.poll(() => clock.textContent()).not.toBe(time);
});

test('either answer keeps that game, opens the new one and says which went; a reload while it is asked loses nothing', async ({ page }) => {
  // (three games are made and played on, one after another: a busy machine needs the longer clock)
  test.setTimeout(60_000);
  await asked(page);
  const before = await saved(page);
  await page.reload();
  await gameOnBoard(page);
  await expect(question(page)).toHaveCount(0);
  await expect.poll(() => saved(page)).toEqual(before);
  await expect(page.locator('.set-aside')).toBeVisible();
  // keep the one on the board
  await menu(page);
  await level(page, 'Hard').click();
  await answer(page, /^Keep your Medium game/);
  await expect(page.locator('.modal:not(.generating)')).toHaveCount(0);
  await expect.poll(() => saved(page), { timeout: 20_000 }).toMatchObject({ board: { level: 'Hard', entries: 0 }, slot: { puzzle: before.board!.puzzle, entries: 5 } });
  await expect(page.locator('.toast')).toHaveText('Only one game in progress is kept at a time: your Easy game is gone, your Medium game is kept');
  // keep the one that waits: a sudokUI puzzle this time
  await enter(page, 5);
  await menu(page);
  await page.locator('.logo-toggle').click();
  await page.locator('.logo-level[data-level="Easy"]').click();
  await page.locator('.logo-cell').first().click();
  await answer(page, /^Keep your Medium game/);
  await expect.poll(() => saved(page)).toMatchObject({ board: { level: 'Easy', entries: 0 }, slot: { puzzle: before.board!.puzzle, entries: 5 } });
  await expect(page.locator('.toast')).toHaveText('Only one game in progress is kept at a time: your Hard game is gone, your Medium game is kept');
  // the board has the keyboard again
  await page.keyboard.press('Escape');
  await expect(page.locator('.modal')).toHaveCount(0);
});

test('a hidden difficulty stays hidden in the question, its buttons and the toast', async ({ page }) => {
  await asked(page, { settings: { hideRating: true } });
  await expect(question(page).locator('.level-btn')).toHaveCount(2);
  expect(await question(page).innerHTML()).not.toMatch(/Easy|Medium|Hard|rating/);
  const names = await question(page).locator('.level-btn strong').allTextContents();
  expect(names[0]).not.toBe(names[1]);
  await answer(page, /On the board now/);
  await expect(page.locator('.toast')).toContainText('is gone', { timeout: 20_000 });
  expect(await page.locator('.toast').textContent()).not.toMatch(/Easy|Medium|Hard|rating/);
});

test('a rating aimed for: the puzzle found is asked about too, and Cancel puts it back, so the same press finds it again', async ({ page }) => {
  // a Hard puzzle rated near 700, ready in the pools
  const HARD = '34.....67..87..3.5.......2..9.872....7.1.9.8....563.9..2.......4.9..56..73.....14';
  await asked(page);
  await page.keyboard.press('Escape');
  const before = await saved(page);
  await page.evaluate((hard) => localStorage.setItem('sudokui-pools-v15', JSON.stringify({ 'level:Hard': [hard] })), toEntry({ puzzle: HARD, rating: publishedRating(HARD)! }));
  const ready = () => page.evaluate((p) => (localStorage.getItem('sudokui-pools-v15') ?? '').includes(p), HARD);
  const aim = page.getByRole('region', { name: 'Aim for a rating' });
  await chip(aim, 'Hard').check();
  await field(aim).fill('700');
  await field(aim).press('Enter');
  await aim.getByRole('button', { name: 'Find a puzzle' }).click();
  await expect(question(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(question(page)).toHaveCount(0);
  await expect.poll(ready).toBe(true);
  expect(await saved(page)).toEqual(before);
  await aim.getByRole('button', { name: 'Find a puzzle' }).click();
  await answer(page, /^Keep your Easy game/);
  await expect(page.locator('.modal')).toHaveCount(0);
  await expect.poll(() => saved(page)).toMatchObject({ board: { puzzle: HARD, entries: 0 }, slot: { puzzle: EASY, entries: 6 } });
  expect(await ready()).toBe(false);
});

test('the second half of a double click on a level neither answers nor cancels, whatever comes up under it: a choice, Cancel, or the page beside the dialog', async ({ page }) => {
  await asked(page);
  await page.keyboard.press('Escape');
  const before = await saved(page);
  const row = level(page, 'Hard');
  await row.click();
  const middle = async (part: string) => {
    const box = (await question(page).locator(part).first().boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  };
  const dialog = (await question(page).boundingBox())!;
  const spots = { choice: await middle('.level-btn'), cancel: await middle('.hint-actions .ghost'), beside: { x: dialog.x + dialog.width / 2, y: dialog.y - 30 } };
  await page.keyboard.press('Escape');
  for (const [where, at] of Object.entries(spots)) {
    // the menu scrolled until the level lies where that part comes up
    await row.evaluate((el, y) => {
      const box = el.getBoundingClientRect();
      el.closest('.new-dialog')!.scrollTop += box.top + box.height / 2 - y;
    }, at.y);
    const under = await page.evaluate(({ x, y }) => !!document.elementFromPoint(x, y)?.closest('.level-row[data-level="Hard"]'), at);
    expect(under, where).toBe(true);
    await page.mouse.dblclick(at.x, at.y);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await expect(question(page), where).toBeVisible();
    expect(await saved(page), where).toEqual(before);
    await page.keyboard.press('Escape');
    await expect(question(page), where).toHaveCount(0);
  }
});

// the question comes up over the dialog the game was chosen in, whichever that is: the calendar stands higher in the page than the others (season.css)
for (const [name, open, choose, under] of [
  [
    'a calendar door',
    async (page: Page) => {
      await menu(page);
      await page.locator('.new-dialog').getByRole('button', { name: /^Advent calendar/ }).click();
    },
    (page: Page) => page.locator('.advent-dialog .advent-door').nth(6),
    '.advent-dialog'
  ],
  ['a practice', (page: Page) => technique(page), (page: Page) => page.getByRole('button', { name: 'Practise this technique' }).first(), '.learn-dialog'],
  ['a Learn example', (page: Page) => technique(page), (page: Page) => page.getByRole('button', { name: /^(Open this position on the board|Play this puzzle from the start)$/ }).first(), '.learn-dialog']
] as const) {
  test(`${name}: the question is in front of the dialog it was asked in, Cancel goes back there, and an answer opens the game`, async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-07T10:00:00'));
    await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
    await page.goto(`/#p=${EASY}`);
    await gameOnBoard(page, EASY);
    await enter(page, 6);
    await page.evaluate((p) => (location.hash = `p=${p}`), OTHER);
    await gameOnBoard(page, OTHER);
    await enter(page, 5);
    const before = await saved(page);
    expect(before).toMatchObject({ board: { puzzle: OTHER, entries: 5 }, slot: { puzzle: EASY, entries: 6 } });
    await open(page);
    await choose(page).click();
    await expect(question(page)).toBeVisible();
    // (a click lands only on what is in front)
    await answer(page, /^Cancel$/);
    await expect(page.locator(under)).toBeVisible();
    await expect(choose(page)).toBeFocused();
    expect(await saved(page)).toEqual(before);
    await choose(page).click();
    // (a Learn example is checked in the worker before the question comes)
    await expect(question(page)).toBeVisible();
    await answer(page, /Set aside earlier/);
    await expect(page.locator('.modal:not(.generating)')).toHaveCount(0);
    await expect.poll(async () => (await saved(page)).slot).toEqual(before.slot);
    await expect.poll(async () => (await saved(page)).board?.puzzle).not.toBe(OTHER);
    await expect(page.locator('.toast')).toContainText('your Unfair game is gone');
  });
}

for (const lang of ['en', 'nb', 'es', 'de', 'fr'] as const) {
  test.describe(`on a phone 320 px wide, ${lang}`, () => {
    test.use({ viewport: { width: 320, height: 568 } });
    test('nothing of the question is cut off, in both button styles, and each choice is easy to hit', async ({ page }) => {
      await asked(page, { lang, settings: { buttons: lang === 'en' || lang === 'de' ? 'smooth' : 'regular' } });
      const dialog = page.getByRole('dialog', { name: TITLE[lang] });
      await expect(dialog).toBeVisible();
      for (const style of ['smooth', 'regular']) {
        await page.evaluate((s) => (document.documentElement.dataset.buttons = s), style);
        const fit = await dialog.evaluate((el) => {
          const box = el.getBoundingClientRect();
          const inside = (r: DOMRect) => r.left >= box.left - 0.5 && r.right <= box.right + 0.5;
          return {
            onScreen: box.left >= 0 && box.right <= innerWidth && box.top >= 0 && box.bottom <= innerHeight,
            scrolls: el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight + 1,
            buttons: [...el.querySelectorAll<HTMLElement>('button')].map((b) => ({ words: b.textContent, tall: b.getBoundingClientRect().height >= 44 || b.className === 'close-btn', fits: b.scrollWidth <= b.clientWidth + 1 && inside(b.getBoundingClientRect()) }))
          };
        });
        expect(fit).toMatchObject({ onScreen: true, scrolls: false });
        expect(fit.buttons).toHaveLength(4);
        expect(fit.buttons.filter((b) => !b.tall || !b.fits)).toEqual([]);
      }
      // the same phone zoomed to 200%: still nothing past an edge, and every button reached by scrolling the dialog
      await page.setViewportSize({ width: 160, height: 640 });
      const zoomed = await dialog.evaluate((el) => ({
        sideways: el.scrollWidth - el.clientWidth,
        cut: [...el.querySelectorAll<HTMLElement>('h3, p, button')].filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent)
      }));
      expect(zoomed).toEqual({ sideways: 0, cut: [] });
      // (to its end, not to the button's own edge, which can stop a fraction of a pixel short)
      await dialog.evaluate((el) => el.scrollTo(0, el.scrollHeight));
      await expect(dialog.locator('.hint-actions .ghost')).toBeInViewport({ ratio: 1 });
    });
  });
}
