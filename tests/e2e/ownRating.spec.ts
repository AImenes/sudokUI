/**
 * sudokUI's own rating as a player meets it (docs/sudokui-rating-app.md):
 * HoDoKu's number until it is chosen, then ours in the top bar, the tab, the
 * rating card, with the SE rating and HoDoKu's beside it, and on the win
 * screen, and nothing else changed by it: the level, the address, the saved
 * game and the order of the S puzzles stay as they were. No worker is
 * started for a player who has not asked, and nothing is told while the difficulty
 * is hidden.
 */
import { test, expect, type Locator, Page } from '@playwright/test';
import { parseGrid, gridToString } from '../../src/engine/board';
import { solve } from '../../src/engine/bruteForce';
import { answer } from '../../src/sudokuiRating';
import { dottedLines, enterFresh } from './progress';
import { gameOnBoard } from './ready';

const WORKED = '..6.....3.5.4...7..7.2...61.3.81.6..5.......7..8.59.4.12...4.8..4...8.3.6.....1..';
const SECOND = '..1....8..7...4..164......5.94.6.3.........5...2.3....52......8.....3.2....5.79..';
const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';

/** the number that must not be told while it is hidden */
const EASY_RATING = (() => {
  const a = answer(EASY);
  if (a.status !== 'rated') throw new Error('EASY is not rated');
  return a.rating;
})();

const number = (page: Page) => page.locator('.topbar .score-btn strong');
const button = (page: Page) => page.locator('.topbar .score-btn');

async function open(page: Page, puzzle: string, settings: Record<string, unknown> = {}) {
  await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  await page.addInitScript((state) => {
    localStorage.setItem('sudokui-welcomed', '1');
    if (!localStorage.getItem('sudokui-settings-v1')) localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state, version: 3 }));
  }, settings);
  await page.goto(`/#p=${puzzle}`);
  // Give a deliberately expensive imported grid the same worker budget
  // as its five-digit score. An empty SVG does not mean the grid is ready.
  if (!settings.hideRating) await expect(number(page)).toBeVisible({ timeout: 20_000 });
  await gameOnBoard(page, puzzle);
}

/** which of our workers the page has started */
const own = (page: Page) => {
  const urls: string[] = [];
  page.on('worker', (w) => /ownRating|seRating/.test(w.url()) && urls.push(w.url()));
  return urls;
};

async function choose(page: Page, name: string) {
  await page.locator('.topbar .gear').click();
  await page.locator('[data-section="ratings"]').click();
  await page.getByRole('group', { name: 'Puzzle rating', exact: true }).getByRole('button', { name, exact: true }).click();
  await page.locator('.pref-done').click();
}

const saved = (page: Page) =>
  page.evaluate(() => {
    const { info } = JSON.parse(localStorage.getItem('sudokui-game-v1')!).state;
    return { score: info.score, level: info.level, keys: Object.keys(info).sort(), address: location.href };
  });

test.describe('without a service worker', () => {
  test.use({ serviceWorkers: 'block' });

  test('HoDoKu’s number until ours is chosen, and choosing changes that number and nothing else', async ({ page }) => {
    const started = own(page);
    await open(page, WORKED);
    await expect(number(page)).toHaveText('862');
    await expect(page).toHaveTitle('sudokUI | 862');
    // No comparison worker until a player actually opens the comparison.
    expect(started).toEqual([]);
    await expect(page.locator('.own-rating')).toHaveCount(0);
    const before = await saved(page);

    await choose(page, 'sudokUI (preview)');
    await expect(number(page)).toHaveText('1730');
    await expect(button(page)).toHaveAccessibleName('sudokUI rating: 1730. Compare and switch puzzle ratings');
    await expect(page).toHaveTitle('sudokUI | 1730');
    await expect(page.locator('.topbar .level-badge')).toHaveText('Hard');
    expect(started).toHaveLength(1);
    expect(await saved(page)).toEqual(before);

    await page.reload();
    await expect(number(page)).toHaveText('1730');
    expect(await saved(page)).toEqual(before);

    await choose(page, 'HoDoKu');
    await expect(number(page)).toHaveText('862');
    await expect(button(page)).toHaveAccessibleName('HoDoKu rating 862. Compare and switch puzzle ratings');
    await expect(page).toHaveTitle('sudokUI | 862');
  });

  test('another puzzle never wears the last one’s number', async ({ page }) => {
    await open(page, WORKED, { ratingShown: 'sudokui' });
    await expect(number(page)).toHaveText('1730');
    // everything the bar says from the moment the next puzzle is asked for
    await page.evaluate(() => {
      const w = window as unknown as { told: string[] };
      w.told = [];
      const bar = document.querySelector('.topbar')!;
      const note = () => {
        const puzzle = JSON.parse(localStorage.getItem('sudokui-game-v1')!).state.info?.puzzle;
        w.told.push(`${puzzle?.slice(0, 5)} ${bar.querySelector('.level-badge')?.textContent} ${bar.querySelector('.score-btn strong')?.textContent}`);
      };
      new MutationObserver(note).observe(bar, { subtree: true, childList: true, characterData: true });
    });
    await page.evaluate((p) => { location.hash = `p=${p}`; }, SECOND);
    await expect(number(page)).toHaveText('~2710');
    await expect(button(page)).toHaveAccessibleName('sudokUI rating: about 2710. Compare and switch puzzle ratings');
    const told = await page.evaluate(() => (window as unknown as { told: string[] }).told);
    expect(told.filter((line) => line.includes('Extreme') && line.includes('1730'))).toEqual([]);
    expect(told.join()).not.toContain('1922');
  });

  test('a tap on our number shows the SE rating and HoDoKu’s beside it, worked out only then', async ({ page }) => {
    const started = own(page);
    await open(page, WORKED, { ratingShown: 'sudokui' });
    await expect(number(page)).toHaveText('1730');
    expect(started.filter((url) => /seRating/.test(url))).toEqual([]);
    await button(page).click();
    const card = page.locator('.current-rating');
    await expect(card.locator('.own-rating-value')).toHaveText('1730');
    await expect(card.locator('.rating-option').first()).toHaveAttribute('data-system', 'sudokui');
    await expect(card.locator('.se-rating .other-rating')).toHaveText(/^\d\.\d$/);
    await expect(page.locator('.puzzle-source span')).toHaveText('Hard · 28 givens');
    await expect(card.locator('[data-system=hodoku] .hodoku-value')).toHaveText('862');
    expect(started.filter((url) => /seRating/.test(url))).toHaveLength(1);
    // known by now: it is not worked out again
    await page.keyboard.press('Escape');
    await button(page).click();
    await expect(card.locator('.se-rating .other-rating')).toHaveText(/^\d\.\d$/);
    expect(started.filter((url) => /seRating/.test(url))).toHaveLength(1);
  });

  test('a worker that dies or never answers is told as such, and Try again works', async ({ page }) => {
    let broken = true;
    await page.route(/ownRating.*\.js/, (r) => (broken ? r.abort() : r.continue()));
    await open(page, WORKED, { ratingShown: 'sudokui' });
    await expect(number(page)).toHaveText('—');
    await expect(button(page)).toHaveAccessibleName('sudokUI rating: no number. Compare and switch puzzle ratings');
    await expect(page).toHaveTitle('sudokUI');
    await button(page).click();
    const card = page.locator('.own-rating');
    await expect(card).toContainText('Not worked out this time.');
    await expect(page.locator('.puzzle-source span')).toHaveText('Hard · 28 givens');
    await expect(card.locator('[data-system=hodoku] .hodoku-value')).toHaveText('862');
    broken = false;
    await card.getByRole('button', { name: 'Try again' }).click();
    await expect(card.locator('.own-rating-value')).toHaveText('1730');
    // the button that went has not taken the keyboard's place with it
    expect(await page.evaluate(() => !!document.activeElement?.closest('.own-rating'))).toBe(true);
    await expect(number(page)).toHaveText('1730');
  });

  test('a rating that failed offline is worked out when the connection returns', async ({ page }) => {
    let broken = true;
    await page.route(/ownRating.*\.js/, (r) => (broken ? r.abort() : r.continue()));
    await open(page, WORKED, { ratingShown: 'sudokui' });
    await expect(number(page)).toHaveText('—');
    await button(page).click();
    await page.locator('.own-rating').getByRole('button', { name: 'Try again' }).focus();
    broken = false;
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect(number(page)).toHaveText('1730');
    // the button that went by itself has not taken the keyboard's place with it
    expect(await page.evaluate(() => !!document.activeElement?.closest('.own-rating'))).toBe(true);
  });
});

test('hidden, nothing on the page tells it, and nothing is worked out; solved, the win screen does', async ({ page }) => {
  const started = own(page);
  await open(page, EASY, { ratingShown: 'sudokui', hideRating: true });
  await expect(page.locator('.topbar .hidden-rating')).toBeVisible();
  await expect(page).toHaveTitle('sudokUI');
  const markup = await page.evaluate(() => {
    const copy = document.documentElement.cloneNode(true) as HTMLElement;
    for (const script of copy.querySelectorAll('script')) script.remove();
    return copy.outerHTML;
  });
  expect(markup).not.toMatch(new RegExp(`sudokUI rating|~\\d|\\b${EASY_RATING}\\b`));
  // nor do the help, Learn's page on the rating or Import, where it stands otherwise
  await page.getByRole('button', { name: 'How to play, modes and shortcuts' }).click();
  await expect(page.locator('.info-dialog')).toContainText('its sudokUI rating, a preview');
  await page.keyboard.press('Escape');
  await page.locator('.menu-row button').filter({ hasText: 'Learn' }).click();
  // (the page itself has to stand before what is not on it says anything)
  await page.locator('.hub-tabs button').last().click();
  await page.locator('.learn-tabs [role=tab]').last().click();
  await expect(page.locator('.learn-panel .band-table')).toBeVisible();
  await expect(page.locator('.current-rating')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(started).toEqual([]);

  const solution = gridToString(solve(parseGrid(EASY)!)!);
  const box = (await page.locator('svg.board').boundingBox())!;
  const size = box.width / 9;
  for (let cell = 0; cell < 81; cell++) {
    if (EASY[cell] !== '.') continue;
    await page.mouse.click(box.x + ((cell % 9) + 0.5) * size, box.y + (Math.floor(cell / 9) + 0.5) * size);
    await page.keyboard.press(`Digit${solution[cell]}`);
  }
  const won = page.getByRole('dialog', { name: 'Solved' });
  await expect(won.locator('.solve-result')).toHaveText(new RegExp(`^Easy\u00a0· sudokUI rating ${EASY_RATING}\u00a0· \\d+:\\d\\d$`));
  const described = page.locator(`[id="${await won.getAttribute('aria-describedby')}"]`);
  expect(await described.evaluate((e) => e.textContent)).toMatch(new RegExp(`^Easy · sudokUI rating ${EASY_RATING} · \\d+:\\d\\d$`));
});

test('from 3000 up the figure waits in the card until it is asked for, and is not told of the next puzzle', async ({ page }) => {
  // (Arto Inkala's of 2010: above 3000, and HoDoKu rates it in about a second)
  const HARDEST = '..53.....8......2..7..1.5..4....53...1..7...6..32...8..6.5....9..4....3......97..';
  // (another above 3000: AI Escargot)
  const OTHER = '1....7.9..3..2...8..96..5....53..9...1..8...26....4...3......1..4......7..7...3..';
  await open(page, HARDEST, { ratingShown: 'sudokui' });
  await expect(number(page)).toHaveText('3000+');
  await expect(page).toHaveTitle('sudokUI | 3000+');
  await button(page).click();
  const card = page.locator('.own-rating');
  await expect(card).toContainText('Experimental score. Few puzzles this hard have human timing data.');
  await expect(card.locator('[data-system=sudokui]')).toHaveAccessibleName(/sudokUI.*3000 or more/);
  await expect(card.locator('.own-rating-work')).toHaveCount(0);
  await card.getByRole('button', { name: 'Show the experimental score' }).click();
  await expect(card.locator('.own-rating-value')).toHaveText(/^about [34]\d{3}$/);
  await expect(card.locator('.own-rating-work')).toHaveCount(0);
  await card.locator('.work-disclosure summary').click();
  await expect(card.locator('.own-rating-work div')).toHaveCount(3);
  // the top bar keeps to what it says during play
  await expect(number(page)).toHaveText('3000+');
  await page.keyboard.press('Escape');
  await button(page).click();
  await expect(card.locator('.own-rating-value [aria-hidden]')).toHaveText('3000+');
  // nor of another puzzle that comes on the board with its card open
  await card.getByRole('button', { name: 'Show the experimental score' }).click();
  await expect(card.locator('.own-rating-work')).toHaveCount(0);
  await card.locator('.work-disclosure summary').click();
  await expect(card.locator('.own-rating-work div')).toHaveCount(3);
  await page.keyboard.press('Escape');
  await page.evaluate((puzzle) => (location.hash = `p=${puzzle}`), OTHER);
  // (HoDoKu's rater is a second or two over it, more on a busy machine)
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1')!).state.info?.puzzle), { timeout: 20_000 }).toBe(OTHER);
  await gameOnBoard(page, OTHER);
  await button(page).click();
  await expect(card.locator('.own-rating-value [aria-hidden]')).toHaveText('3000+');
  await expect(card.locator('.own-rating-work')).toHaveCount(0);
});

test('a long level name gives way to the number on every phone, and no digit of it is cut off', async ({ page }) => {
  // Unfair, whose Norwegian name is the longest there is, with ~2650 after it
  const UNFAIR = '.61.3.8....56.1..323..9....3..1..79..5...9.2.....2...518...7.....6...98.....1....';
  await page.clock.install();
  await page.setViewportSize({ width: 360, height: 640 });
  await open(page, UNFAIR, { ratingShown: 'sudokui', lang: 'nb', langNewsSeen: true });
  await expect(page.locator('.topbar .level-badge')).toHaveText('Urettferdig');
  await expect(number(page)).toHaveText(/^~?\d{4}$/);
  for (const [minutes, clock] of [[12, /^12:/], [113, /^125:/]] as const) {
    await page.clock.fastForward(minutes * 60_000);
    await expect(page.locator('.topbar .timer')).toHaveText(clock);
    for (const width of [320, 344, 360, 375, 390, 412, 430]) {
      await page.setViewportSize({ width, height: 640 });
      await expect
        .poll(() => page.evaluate(() => {
          const [meta, digits] = ['.game-meta', '.score-btn strong'].map((s) => document.querySelector(`.topbar ${s}`)!.getBoundingClientRect());
          return digits.right - meta.right;
        }), { message: `${clock} at ${width} px` })
        .toBeLessThanOrEqual(0.5);
    }
  }
});

test.describe('the dotted rating on a phone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  for (const ratingShown of ['hodoku', 'sudokui']) {
    test(`${ratingShown} keeps its touch area without a box, then its full control on a wider screen`, async ({ page }) => {
      await open(page, WORKED, { ratingShown });
      await expect(number(page)).toHaveText(ratingShown === 'hodoku' ? '862' : '1730');
      await expect(number(page)).toHaveCSS('text-decoration-style', 'dotted');
      await expect(number(page)).toHaveCSS('text-decoration-line', 'underline');
      await expect(button(page)).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect(button(page).locator('.mini-i')).toBeHidden();
      const box = (await button(page).boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(40);
      // The original target still works even below the dotted underline.
      await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height - 3);
      await expect(page.locator('.puzzle-ratings')).toBeVisible();
      await page.locator('.puzzle-ratings .close-btn').tap();
      await expect(button(page)).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await page.setViewportSize({ width: 1280, height: 800 });
      await expect(button(page).locator('.rating-word')).toBeVisible();
      await expect(button(page).locator('.mini-i')).toBeVisible();
      await expect(button(page)).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    });
  }
});

// The owner's asking of 30 December 2026: the line can go, the button stays.
test.describe('the line under the number', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  for (const ratingShown of ['hodoku', 'sudokui']) {
    test(`${ratingShown}: taken off in Settings it is gone from the bar, the help and the example, and the number opens the three ratings from the same place`, async ({ page }) => {
      await open(page, WORKED, { ratingShown });
      const dots = (what: Locator) => expect(what).toHaveCSS('text-decoration-line', 'underline');
      const none = (what: Locator) => expect(what).toHaveCSS('text-decoration-line', 'none');
      // (ours is worked out first: an ellipsis stands there until it is)
      await expect(number(page)).toHaveText(ratingShown === 'hodoku' ? '862' : '1730');
      await dots(number(page));
      const before = (await button(page).boundingBox())!;

      await page.locator('.topbar .gear').click();
      await page.locator('[data-section=ratings]').click();
      const line = page.getByRole('switch', { name: /^Dotted line under the rating/ });
      const example = page.locator('.pref-header-sample strong');
      await expect(line).toBeChecked();
      await dots(example);
      await line.click();
      await expect(line).not.toBeChecked();
      await none(example);
      await page.locator('.pref-done').click();
      await none(number(page));
      expect(await button(page).boundingBox()).toEqual(before);
      await page.touchscreen.tap(before.x + before.width / 2, before.y + before.height - 3);
      await expect(page.locator('.puzzle-ratings')).toBeVisible();
      await page.locator('.puzzle-ratings .close-btn').tap();

      // kept over a reload, on a wide screen too, where the arrow and the box stay
      await page.reload();
      await none(number(page));
      await page.setViewportSize({ width: 1280, height: 800 });
      await none(number(page));
      await expect(button(page).locator('.mini-i')).toBeVisible();
      await expect(button(page)).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await button(page).click();
      await expect(page.locator('.puzzle-ratings')).toBeVisible();
      await page.locator('.puzzle-ratings .close-btn').click();
      await page.setViewportSize({ width: 390, height: 844 });
      await page.getByRole('button', { name: 'How to play, modes and shortcuts', exact: true }).click();
      await none(page.locator('.copy-meta .score-btn strong').first());
    });
  }
});

test('HoDoKu’s number has its H before it on a phone, whole beside the longest number and time, and its name on a wider screen', async ({ page }) => {
  await page.clock.install();
  await page.setViewportSize({ width: 390, height: 640 });
  // AI Escargot: five digits in HoDoKu's rating
  await open(page, '1....7.9..3..2...8..96..5....53..9...1..8...26....4...3......1..4......7..7...3..', { lang: 'nb', langNewsSeen: true, theme: 'charcoal', themePicked: true });
  await expect(number(page)).toHaveText(/^\d{5}$/, { timeout: 20_000 });
  await expect(page.locator('.topbar .hodoku-mark')).toBeVisible();
  await page.clock.fastForward(125 * 60_000);
  await expect(page.locator('.topbar .timer')).toHaveText(/^125:/);
  for (const width of [320, 344, 360, 375, 390, 412, 430]) {
    await page.setViewportSize({ width, height: 640 });
    await expect
      .poll(() => page.evaluate(() => {
        const [bar, meta, digits] = ['.topbar', '.game-meta', '.score-btn strong'].map((s) => document.querySelector(s === '.topbar' ? s : `.topbar ${s}`)!);
        return Math.max(digits.getBoundingClientRect().right - meta.getBoundingClientRect().right, bar.scrollWidth - bar.clientWidth);
      }), { message: `${width} px` })
      .toBeLessThanOrEqual(0.5);
  }
  // under a contrast theme of the system's, in the colour of the number, whatever the app's own look is
  await page.emulateMedia({ forcedColors: 'active', colorScheme: 'light' });
  const colours = () => page.evaluate(() => [getComputedStyle(document.querySelector('.topbar .hodoku-mark')!).stroke, getComputedStyle(document.querySelector('.topbar .score-btn strong')!).color]);
  await expect.poll(async () => new Set(await colours()).size).toBe(1);
  await page.emulateMedia({ forcedColors: null });
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.locator('.topbar .hodoku-mark')).toBeHidden();
  await expect(button(page)).toContainText('HoDoKu');
});

for (const lang of ['en', 'nb', 'es', 'de', 'fr'])
  test(`the top bar holds it on the narrowest phones, and the card and the setting keep inside the dialog (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, SECOND, { ratingShown: 'sudokui', lang, langNewsSeen: true });
    await expect(number(page)).toHaveText('~2710');
    // plain, beside our logo, but told by name to a screen reader
    await expect(button(page).locator('svg, .brand-mark')).toHaveCount(0);
    await expect(button(page)).toHaveAccessibleName(/sudokUI/);
    const over = (selector: string) => page.locator(selector).first().evaluate((e) => e.scrollWidth - e.clientWidth);
    expect(await over('.topbar')).toBeLessThanOrEqual(0);
    expect(await over('.game-meta')).toBeLessThanOrEqual(0);
    await button(page).click();
    await page.locator('.own-rating .own-rating-about:not(.work-disclosure) summary').click();
    await expect(page.locator('.own-rating-source a')).toHaveAttribute('href', (lang === 'en' ? '/' : `/${lang}/`) + 'sudoku-difficulty-rating/#sudokui');
    expect(await over('.puzzle-ratings')).toBeLessThanOrEqual(1);
    expect(await over('.current-rating')).toBeLessThanOrEqual(1);
    await page.keyboard.press('Escape');
    await page.locator('.topbar .gear').click();
    await page.locator('[data-section="ratings"]').click();
    await page.locator('.hint-order-help:visible').first().click();
    await expect(page.locator('#rating-choice-note')).toBeVisible();
    expect(await over('.settings-dialog')).toBeLessThanOrEqual(1);
    for (const one of await page.locator('.rating-choice button').all()) expect(await one.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
  });

test('the setting is the two marks side by side, sudokUI’s to the left and HoDoKu’s chosen, and its question mark says what the choice does', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, WORKED);
  await page.locator('.topbar .gear').click();
  await page.locator('[data-section="ratings"]').click();
  const group = page.getByRole('group', { name: 'Puzzle rating', exact: true });
  const ours = group.getByRole('button', { name: 'sudokUI (preview)', exact: true });
  const hodoku = group.getByRole('button', { name: 'HoDoKu', exact: true });
  await expect(hodoku).toHaveAttribute('aria-pressed', 'true');
  await expect(ours).toHaveAttribute('aria-pressed', 'false');
  const [left, right] = [(await ours.boundingBox())!, (await hodoku.boundingBox())!];
  expect(left.x + left.width).toBeLessThanOrEqual(right.x);
  expect(left.y).toBe(right.y);
  expect(left.height).toBeGreaterThanOrEqual(44);
  for (const one of [ours, hodoku]) {
    const mark = (await one.locator('svg').boundingBox())!;
    expect(mark.width).toBeGreaterThan(30);
    // clear of the button's edge, and standing still when the tick comes
    expect(mark.y - left.y).toBeGreaterThanOrEqual(12);
  }
  const note = page.locator('#rating-choice-note');
  await expect(note).toBeHidden();
  await group.getByRole('button', { name: 'About the two ratings' }).click();
  for (const words of ['What the choice changes', 'What stays the same', 'nothing is lost']) await expect(note).toContainText(words);
  await ours.click();
  await expect(ours).toHaveAttribute('aria-pressed', 'true');
  await expect(hodoku).toHaveAttribute('aria-pressed', 'false');
  expect(await ours.boundingBox()).toEqual(left);
  // a phone at 200% zoom: one above the other, and no name broken in two
  await page.setViewportSize({ width: 195, height: 600 });
  await expect.poll(async () => (await hodoku.boundingBox())!.y).toBeGreaterThan((await ours.boundingBox())!.y + 40);
  for (const one of [ours, hodoku]) expect(await one.locator('span').evaluate((e) => e.getClientRects().length && e.clientHeight / parseFloat(getComputedStyle(e).lineHeight || '20'))).toBeLessThan(2);
  await page.setViewportSize({ width: 390, height: 844 });
  // both marks in the system's colour under a contrast theme
  await page.emulateMedia({ forcedColors: 'active' });
  const colours = () => group.locator('.rating-choice').evaluate((e) => [getComputedStyle(e.querySelector('.split-s')!).fill, getComputedStyle(e.querySelector('.hodoku-mark')!).stroke, getComputedStyle(e.querySelector('button')!).color]);
  await expect.poll(async () => new Set(await colours()).size).toBe(1);
});

for (const lang of ['en', 'nb', 'es', 'de', 'fr'])
  test(`New game explains the level but does not display HoDoKu limits beside the sudokUI rating (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, WORKED, { ratingShown: 'sudokui', lang, langNewsSeen: true });
    await page.locator('.menu-row button').first().click();
    const dialog = page.locator('.new-dialog');
    await expect(dialog.locator('.level-scale')).toContainText('HoDoKu');
    for (const level of ['Beginner', 'Nightmare']) await expect(dialog.locator(`[data-level="${level}"]`)).toHaveAccessibleName(/sudokUI/);
    await expect(dialog.locator('.level-row')).toHaveCount(7);
    await expect(dialog.locator('.level-range')).toHaveCount(0);
    await expect(dialog.locator('.level-rows')).not.toContainText('1800');
    for (const row of await dialog.locator('.level-row').all()) {
      await expect(row.locator('.level-name strong')).toBeVisible();
      expect(await row.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
    }
    expect(await dialog.evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
  });

test('New game names the scale of all seven ranges with HoDoKu selected', async ({ page }) => {
  await open(page, WORKED);
  await page.locator('.menu-row button').first().click();
  await expect(page.locator('.new-dialog [data-level="Nightmare"] .level-range')).toHaveText('above 3000');
  await expect(page.locator('.new-dialog .level-scale')).toHaveText('All ranges use HoDoKu points.');
});

test('a dialog hears Escape from the moment it is drawn, also the first time, when its code comes late', async ({ page }) => {
  await page.goto('/');
  await gameOnBoard(page);
  await page.evaluate(() => {
    const dialog = () => document.querySelector('.modal[role="dialog"]');
    (window as any).__shut = new Promise((done) => {
      const watch = new MutationObserver(() => {
        if (!dialog()) return;
        watch.disconnect();
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
        setTimeout(() => done(!dialog()), 400);
      });
      watch.observe(document.body, { childList: true, subtree: true });
    });
  });
  await page.locator('.topbar .score-btn').click();
  expect(await page.evaluate(() => (window as any).__shut)).toBe(true);
});

test('New and the rating guide reflow when text doubles without a wider viewport', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, WORKED, { ratingShown: 'sudokui', lang: 'de', langNewsSeen: true });
  const double = async () => {
    const modal = page.locator('.modal').last();
    await modal.evaluate(async (dialog) => {
      await document.fonts.ready;
      const sizes = [dialog as HTMLElement, ...dialog.querySelectorAll<HTMLElement>('*')].map(
        e => [e, parseFloat(getComputedStyle(e).fontSize)] as const
      );
      for (const [e, size] of sizes) e.style.fontSize = size * 2 + 'px';
    });
    await expect.poll(() => modal.evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
    const overlapping = await modal.locator('.today-text strong, .level-line, .learn-label, .hub-tabs button').evaluateAll(
      labels => labels.filter(e => parseFloat(getComputedStyle(e).lineHeight) < parseFloat(getComputedStyle(e).fontSize)).map(e => e.textContent)
    );
    expect(overlapping).toEqual([]);
  };
  await page.locator('.menu-row button').first().click();
  await double();
  await page.keyboard.press('Escape');
  await button(page).click();
  await page.locator('.work-disclosure summary').click();
  await expect(page.locator('.own-rating-work div')).toHaveCount(3);
  await double();
  await page.locator('.rating-reading button').click();
  await page.locator('.work-disclosure summary').click();
  await double();
  await expect.poll(() => page.locator('.learn-tabs [aria-selected="true"]').evaluate(tab => {
    const row = tab.parentElement!.getBoundingClientRect();
    const box = tab.getBoundingClientRect();
    return Math.min(row.right, box.right) - Math.max(row.left, box.left);
  })).toBeGreaterThan(100);
});

test('Norwegian rating tab and preview badge fit their own boxes at doubled text size', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, WORKED, { ratingShown: 'sudokui', lang: 'nb', langNewsSeen: true });
  await button(page).click();
  await page.locator('.rating-reading button').click();
  const dialog = page.locator('.learn-dialog');
  await expect(dialog.locator('.own-rating-preview')).toBeVisible();
  await dialog.evaluate(async root => {
    await document.fonts.ready;
    const elements = [root, ...root.querySelectorAll<HTMLElement>('*')];
    const sizes = elements.map(e => parseFloat(getComputedStyle(e).fontSize));
    elements.forEach((e, i) => { e.style.fontSize = 2 * sizes[i] + 'px'; });
  });
  const tab = dialog.locator('.learn-tabs [aria-selected="true"]');
  await expect(tab).toHaveAccessibleName('sudokUI-vanskelighetsgrad');
  // The scroller itself fits even when its last button cuts off the end of a word.
  expect(await tab.evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
  const badge = dialog.locator('.own-rating-preview');
  await expect(badge).toHaveText(/For.*hånds.*ver.*sjon/);
  expect(await badge.evaluate(e => {
    e.style.overflowWrap = 'normal';
    const line = e.parentElement!;
    return Math.max(line.scrollWidth - line.clientWidth, e.scrollWidth - e.clientWidth);
  })).toBeLessThanOrEqual(1);
});

test('tap the HoDoKu score to compare, switch and switch back on the same unsolved board', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const workers = own(page);
  await open(page, WORKED);
  await page.keyboard.press('Digit2');
  const state = () => page.evaluate(() => {
    const { cells, info, assisted, setAside, autoCandidates } = JSON.parse(localStorage.getItem('sudokui-game-v1')!).state;
    return { cells, info, assisted, setAside, autoCandidates, address: location.href };
  });
  const before = await state();
  expect(workers).toEqual([]);
  await expect(button(page)).toHaveAttribute('aria-haspopup', 'dialog');
  await button(page).click();
  const card = page.getByRole('dialog', { name: 'This puzzle' });
  const systems = card.getByRole('group', { name: 'Show on board' });
  const h = systems.locator('[data-system=hodoku]');
  const s = systems.locator('[data-system=sudokui]');
  await expect(card.locator('.rating-givens')).toBeVisible();
  await expect(card.locator('.puzzle-source span')).toHaveText('Hard · 28 givens');
  await expect(h).toHaveAttribute('aria-pressed', 'true');
  await expect(h.locator('.hodoku-value')).toHaveText('862');
  await expect(s.locator('.own-rating-value')).toHaveText('1730');
  await expect(card.locator('.se-rating')).toContainText('Sudoku Explainer');
  await expect(card.locator('.se-rating .other-rating')).toHaveText('4.2');
  await expect(card.locator('.se-rating button, .own-rating-work, .learn-tabs, .you-rating')).toHaveCount(0);
  expect(workers.filter((url) => /seRating/.test(url))).toHaveLength(1);
  await s.press('Enter');
  await expect(s).toBeFocused();
  await expect(s).toHaveAttribute('aria-pressed', 'true');
  await expect(systems.locator('button').first()).toHaveAttribute('data-system', 'hodoku');
  await expect(number(page)).toHaveText('1730');
  await expect(page).toHaveTitle('sudokUI | 1730');
  await expect(card.locator('.own-rating-work')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(button(page)).toBeFocused();
  expect(await state()).toEqual(before);
  await page.reload();
  await expect(number(page)).toHaveText('1730');
  await button(page).click();
  await expect(systems.locator('button').first()).toHaveAttribute('data-system', 'sudokui');
  await h.click();
  await expect(page).toHaveTitle('sudokUI | 862');
  await expect(number(page)).toHaveText('862');
  await page.keyboard.press('Escape');
  await page.locator('.topbar .gear').click();
  await page.locator('[data-section="ratings"]').click();
  await expect(page.locator('.rating-choice [aria-pressed=true]')).toHaveAccessibleName('HoDoKu');
  expect(await state()).toEqual(before);
});

test('the win’s line never breaks before a dot on a narrow phone, in any language, with either rating', async ({ page }) => {
  test.setTimeout(90_000);
  await page.clock.install({ time: new Date(2026, 11, 15, 12) });
  await open(page, SECOND, { ratingShown: 'sudokui' });
  await page.clock.fastForward('10:03');
  await enterFresh(page, SECOND, 81);
  const line = page.locator('.victory .solve-result');
  await expect(line).toContainText('10:0');
  await page.setViewportSize({ width: 320, height: 640 });
  for (const lang of ['en', 'nb', 'es', 'de', 'fr']) for (const ratingShown of ['sudokui', 'hodoku']) {
    await page.evaluate((change) => {
      const save = JSON.parse(localStorage.getItem('sudokui-settings-v1')!);
      localStorage.setItem('sudokui-settings-v1', JSON.stringify({ ...save, state: { ...save.state, ...change } }));
    }, { lang, ratingShown });
    await page.reload();
    await expect(line).toContainText(ratingShown === 'sudokui' ? '2710' : '1922');
    await page.evaluate(() => document.fonts.ready);
    for (const width of [320, 344, 360, 375, 412]) {
      await page.setViewportSize({ width, height: 640 });
      expect((await dottedLines(page, '.victory .solve-result')).dots, `${lang}, ${ratingShown}, ${width}`).toEqual([]);
    }
  }
});
