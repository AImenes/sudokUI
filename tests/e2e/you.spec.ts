/**
 * You (src/ui/You.tsx, docs/you.md), the one home of the player's own
 * progress, as a player meets it: every way in, and out again to exactly
 * what was open; its pages, and the way back through them; the keys and the
 * clock while it is open; what each screen no longer tells while the
 * progress is hidden, and that it is kept all the same; what it says with
 * HoDoKu's rating chosen, under ten puzzles and with nothing solved; a copy
 * saved here and brought in on another device, seen first, taken out again,
 * refused when it is something else; that no time is sent for a daily that
 * came that way; and that every word of every page can be read on the
 * narrowest phone in all five languages. The rating's own page is in
 * yourRating.spec.ts, the top bar's shortcut at every width in smoke.spec.ts.
 */
import { readFileSync } from 'node:fs';
import { test, expect, type Locator, type Page } from '@playwright/test';
import { TOLD_FROM } from '../../src/personalRating/number';
import { SEEDED_LEVELS, type StoredSeeds } from '../../src/content/seeds';
import { dailyNumber } from '../../src/content/dailies';
import { gameOnBoard } from './ready';
import { band, cut, DAILY, enter, enterFresh, finished, GAME, HISTORY, RATING, save, SETTINGS, solveBoard, STATS, withPast, WORKED, type Past } from './progress';

test.use({ serviceWorkers: 'block' });

const TODAY = '2026-12-25';
const NOW = new Date(`${TODAY}T10:00:00`);
const [NO, YESTERDAY] = [dailyNumber(TODAY)!, dailyNumber('2026-12-24')!];
/** the fifth door of the 2026 calendar, as a number (src/content/advent.ts) */
const DOOR = 302605;
const techs = {
  NAKED_SINGLE: { unaided: 40, hinted: 0, lastUsed: '2026-12-24' },
  X_WING: { unaided: 2, hinted: 1, lastUsed: '2026-12-24' }
};
const game = { unaided: {}, hinted: {}, errors: 0, beyond: 0 };
const played = (date: string, seconds = 320) => ({ date, level: 'Hard', score: 700, seconds, assisted: false });

/** a player with something on every page: a Knight at about 1550, one puzzle from the next title, 36 solves, a streak of two days */
const PAST: Past = {
  settings: { ratingShown: 'sudokui' },
  lines: finished([1500, 1600, 1550, 1200, 1400, 1650, 1610, 1620, 1000, 1100], [3]),
  stats: {
    techs,
    game,
    bands: { Easy: band(30, 25), Hard: band(6, 4) },
    dailyDays: ['2026-11-02', '2026-12-23', '2026-12-24'],
    logoRecords: { 's1-Easy-2': 123_000, 's1-Easy-3': null, 's1-Hard-7': 500_000 }
  },
  daily: { played: { [YESTERDAY]: played('2026-12-24'), [DOOR]: played('2026-12-05') } }
};

async function open(page: Page, past: Past = PAST, address = `/#p=${WORKED}`) {
  await page.clock.install({ time: NOW });
  await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  await withPast(page, past);
  await page.goto(address);
  await gameOnBoard(page, address.includes('#p=') ? address.split('#p=')[1] : undefined);
}

const you = (page: Page) => page.locator('.you-dialog');
const at = (page: Page, name: string) => expect(you(page).locator(`.you-panel[data-page=${name}]`)).toBeVisible();
const shut = (page: Page) => you(page).locator('.close-btn').click();
/** You from Settings, on any screen */
async function openYou(page: Page) {
  await page.locator('.topbar .gear').click();
  await page.locator('.pref-index > .pref-you').click();
  await at(page, 'home');
  return you(page);
}
/** the rows of the first page, their names and figures (without the places a long word may break) */
const rows = (page: Page) => you(page).locator('.you-row').evaluateAll((all) => all.map((e) => e.textContent!.replace(/\u00ad/g, '')));
const row = (page: Page, to: string) => you(page).locator(`[data-to=${to}]`);

/** everything of the opener that can be scrolled, and how far it is */
const scrolled = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.modal:not(.you-dialog), .modal:not(.you-dialog) *')]
      .filter((e) => e.scrollTop > 0)
      .map((e) => `${(e as HTMLElement).className} ${e.scrollTop}`)
  );

for (const [name, size, touch] of [
  ['a phone', { width: 390, height: 620 }, true],
  ['a wide screen', { width: 1280, height: 640 }, false]
] as const)
  test.describe(`on ${name}`, () => {
    test.use({ viewport: size, hasTouch: touch, isMobile: touch });

    test('every way in opens it over what was open, and closing it brings back exactly that', async ({ page }) => {
      await open(page);
      const settings = page.locator('.settings-dialog:not(.you-dialog)');
      const learn = page.locator('.learn-dialog');
      const ways: [to: string, behind: Locator | null, press: Locator, open: () => Promise<void>][] = [
        ['home', settings, settings.locator('.pref-index > .pref-you'), () => page.locator('.topbar .gear').click()],
        [
          'copy',
          settings,
          settings.locator('.pref-panel .pref-you'),
          async () => {
            await page.locator('.topbar .gear').click();
            await settings.locator('[data-section=data]').click();
          }
        ],
        ['records', learn, learn.locator('.practice-jump button'), () => page.locator('.menu-row button').nth(1).click()],
        ['rating', page.locator('.puzzle-ratings'), page.locator('.puzzle-ratings .your-rating-open'), () => page.locator('.topbar .score-btn').click()],
        ...(touch ? [] : [['home', null, page.locator('.you-chip'), async () => {}] as [string, null, Locator, () => Promise<void>]])
      ];
      for (const [to, behind, press, arrive] of ways) {
        await arrive();
        await press.scrollIntoViewIfNeeded();
        // (a little further down than it came, where there is more of it)
        await press.evaluate((e) => {
          for (let up = e.parentElement; up; up = up.parentElement) if (/auto|scroll/.test(getComputedStyle(up).overflowY)) up.scrollTop += 12;
        });
        const before = await scrolled(page);
        if (behind === learn) expect(before.length).toBeGreaterThan(0);
        // Done, Escape, and a press beside it where there is a beside
        for (const leave of [() => shut(page), () => page.keyboard.press('Escape'), ...(touch ? [] : [() => page.mouse.click(8, 300)])]) {
          await press.click();
          await at(page, to);
          // the one dialog there is, for the eye and for a screen reader; focus is in it
          await expect(page.getByRole('dialog')).toHaveCount(1);
          if (behind) await expect(behind).toBeHidden();
          expect(await you(page).evaluate((d) => d.contains(document.activeElement))).toBe(true);
          await leave();
          await expect(you(page)).toHaveCount(0);
          if (behind) await expect(behind).toBeVisible();
          await expect(press, to).toBeFocused();
          expect(await scrolled(page), to).toEqual(before);
        }
        await page.keyboard.press('Escape');
        if (to === 'copy' && touch) await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog')).toHaveCount(0);
      }
    });

    test('its pages go one deep: Escape and the arrow lead back to the row that was pressed', async ({ page }) => {
      await page.setViewportSize({ width: size.width, height: 400 });
      await open(page);
      const dialog = await openYou(page);
      const panel = dialog.locator('.you-panel');
      for (const [i, to] of ['rating', 'five', 'records', 'daily', 's', 'finds', 'copy', 'options'].entries()) {
        await row(page, to).scrollIntoViewIfNeeded();
        const stood = await panel.evaluate((p) => p.scrollTop);
        await row(page, to).click();
        await at(page, to);
        await expect(panel).toBeFocused();
        expect(await panel.evaluate((p) => p.scrollTop)).toBe(0);
        // the page is named where it stands and as what a screen reader comes to
        await expect(panel).toHaveAccessibleName((await dialog.locator('.modal-head h3').textContent())!.replace(/\u00ad/g, ''));
        await panel.evaluate((p) => p.scrollTo(0, 50));
        await (i % 2 ? page.keyboard.press('Escape') : dialog.getByRole('button', { name: 'You', exact: true }).click());
        await at(page, 'home');
        await expect(row(page, to)).toBeFocused();
        expect(await panel.evaluate((p) => p.scrollTop), to).toBe(stood);
      }
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
      await page.keyboard.press('Escape');
      // a page opened from elsewhere: Escape closes it, and its arrow leads to the first page
      await page.locator('.menu-row button').nth(1).click();
      await page.locator('.practice-jump button').click();
      await at(page, 'records');
      await dialog.getByRole('button', { name: 'You', exact: true }).click();
      await at(page, 'home');
      await expect(row(page, 'records')).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
      await expect(page.locator('.practice-jump button')).toBeFocused();
    });

    test('over the win screen it covers all of it, and closing it is back there, unchanged', async ({ page }) => {
      await open(page);
      await page.clock.fastForward('10:00');
      await solveBoard(page);
      const won = page.locator('.victory[role=dialog]');
      await won.locator('.win-toggle').click();
      const record = won.getByRole('button', { name: 'Your record' });
      await expect(won).toContainText('It counts as 1730 for your rating.');
      const said = await won.innerText();
      for (const leave of ['Escape', 'Done']) {
        await record.click();
        await at(page, 'records');
        await expect(page.getByRole('dialog')).toHaveCount(1);
        await expect(won).toBeHidden();
        // nor its fireworks
        expect(await page.locator('.confetti, .fireworks').evaluateAll((all) => all.filter((e) => getComputedStyle(e).visibility !== 'hidden').length)).toBe(0);
        await expect(you(page).locator('tr[data-level=Unfair] td').nth(1).or(you(page).locator('tr[data-level=Hard] td').nth(1))).toBeVisible();
        // the board behind is another matter: no key reaches it, nor a next puzzle
        for (const key of ['n', 'Backspace', '5']) await page.keyboard.press(key);
        await at(page, 'records');
        await (leave === 'Done' ? shut(page) : page.keyboard.press('Escape'));
        await expect(won).toBeVisible();
        await expect(record).toBeFocused();
        expect(await won.innerText()).toBe(said);
      }
    });
  });

test('while it is open the board hears no key, and the clock goes on as under Settings', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  const box = (await page.locator('svg.board').boundingBox())!;
  await page.mouse.click(box.x + box.width / 18, box.y + box.height / 18);
  await page.keyboard.press('Digit4');
  const stands = async () => {
    const { cells, paused, info } = await save(page, GAME);
    return JSON.stringify([cells, paused, info.puzzle]);
  };
  const before = await stands();
  const seconds = async () => {
    const [m, s] = (await page.locator('.topbar .timer').innerText()).split(':').map(Number);
    return m * 60 + s;
  };
  const lasts = async () => {
    const start = await seconds();
    await page.clock.runFor(20_000);
    return (await seconds()) - start;
  };
  await page.locator('.topbar .gear').click();
  const under = await lasts();
  await page.keyboard.press('Escape');
  await page.locator('.you-chip').click();
  await at(page, 'home');
  // (to the second or two that pass by themselves)
  expect(Math.abs((await lasts()) - under)).toBeLessThanOrEqual(2);
  expect(under).toBeGreaterThanOrEqual(18);
  for (const key of ['Digit5', 'n', 'p', '?', 'h', 'w', 'z', 'Backspace', 'Control+z', 'ArrowDown', 'Space']) await page.keyboard.press(key);
  // (Space scrolls or presses nothing here: the dialog itself has the focus)
  await at(page, 'home');
  await expect(page.getByRole('dialog')).toHaveCount(1);
  expect(await stands()).toBe(before);
  await shut(page);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Digit9');
  expect(await stands()).not.toBe(before);
});

test('over the win screen of a practice puzzle N is not heard; closed, it brings the next one', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, PAST, '/#practice=NAKED_PAIR');
  await expect(page.locator('.practice-badge')).toBeVisible();
  const { puzzle } = (await save(page, GAME)).info;
  await solveBoard(page);
  await page.locator('.victory .win-toggle').click();
  await page.locator('.victory').getByRole('button', { name: 'Your record' }).click();
  await at(page, 'records');
  await page.keyboard.press('n');
  await page.clock.runFor(2_000);
  await at(page, 'records');
  expect((await save(page, GAME)).info.puzzle).toBe(puzzle);
  await shut(page);
  await page.keyboard.press('n');
  await expect.poll(async () => (await save(page, GAME)).info.puzzle).not.toBe(puzzle);
  await expect(page.locator('.victory')).toHaveCount(0);
});

test('a link to another puzzle closes it: the game that comes is what is seen, and the one left is set aside', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const second = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
  await open(page);
  await enter(page, 5);
  await page.locator('.you-chip').click();
  await row(page, 'records').click();
  await page.evaluate((puzzle) => void (location.hash = `#p=${puzzle}`), second);
  await gameOnBoard(page, second);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.set-aside')).toBeVisible();
  expect((await save(page, GAME)).setAside.info.puzzle).toBe(WORKED);
});

/** the hidden progress: what the win screen of a solve says, to the eye and to a screen reader */
const heard = (won: Locator) =>
  won.evaluate((e) =>
    [
      (e as HTMLElement).innerText,
      ...(e.getAttribute('aria-describedby') ?? '').split(' ').map((id) => document.getElementById(id)?.textContent),
      ...[...e.querySelectorAll('[role=status], .sr-only')].map((n) => n.textContent)
    ].join('\n')
  );
/** the ways the progress is told on a win screen */
const TOLD = [/It counts as [\d,]+ for your rating/, /New title: Tactician/, /Your 7th Hard solve/, /Daily streak: 3 days/];

test.describe('Show my progress', () => {
  test.use({ viewport: { width: 1280, height: 900 } });
  test('off, every screen keeps quiet about it, and it is kept all the same; on again, it is all there, with no celebration', async ({ page }) => {
    test.setTimeout(90_000);
    await open(page, PAST, `/daily/${TODAY}`);
    await expect(page.locator('.you-chip')).toHaveAccessibleName('You: Knight, about 1550');
    let dialog = await openYou(page);
    await dialog.getByRole('button', { name: 'What is shown' }).click();
    const shows = dialog.getByRole('switch', { name: /^Show my progress/ });
    await shows.click();
    await expect(dialog.getByRole('switch', { name: 'Show my title in the top bar' })).toBeDisabled();
    // what is left of You: the switches and the copies, with no page before them
    await expect(dialog.locator('.pref-back')).toHaveCount(0);
    await expect(dialog.locator('.you-foot')).toBeVisible();
    await expect(dialog).toContainText('Hiding your progress keeps it.');
    await expect(dialog.locator('.you-rating, .you-figures, .own-rating-value')).toHaveCount(0);
    await shut(page);

    // Settings: the rating of one's own rests with the rest, and says why
    await page.locator('[data-section=ratings]').click();
    const personal = page.getByRole('switch', { name: 'Personal rating' });
    await expect(personal).toBeDisabled();
    await expect(page.locator('.setting-row', { has: personal })).toContainText('Turn on Show my progress to see your rating.');
    await page.keyboard.press('Escape');
    await expect(page.locator('.you-chip')).toHaveCount(0);

    // Learn: the practice list, the cards of Theory and their orders, the rating's page
    const learn = page.locator('.learn-dialog');
    await page.locator('.menu-row button').nth(1).click();
    await expect(learn.locator('.practice-row')).toHaveCount(62);
    await expect(learn.locator('.practice-jump, .practice-play, .practice-mark')).toHaveCount(0);
    await expect(learn).not.toContainText(/your finds of it|streak|unaided/);
    await learn.locator('.hub-tabs [role=tab]').nth(1).click();
    await expect(learn.locator('.learn-tech').first()).toBeVisible();
    await expect(learn.locator('.learn-mastery')).toHaveCount(0);
    expect(await learn.locator('.learn-sort-box').innerText()).not.toContain('Learn next');
    await learn.locator('.learn-tabs [role=tab]').last().click();
    await expect(learn.locator('.current-rating')).toBeVisible();
    await expect(learn.locator('.your-rating')).toHaveCount(0);
    await page.keyboard.press('Escape');

    // the S puzzles: solved or not, and no more
    await page.locator('.menu-row button').first().click();
    await page.locator('.logo-toggle').click();
    const levels = page.locator('.logo-level');
    await expect(levels).toHaveCount(5);
    await expect(levels.first()).toHaveText(/^Easy$/);
    await levels.first().click();
    const cells = page.locator('.logo-cell');
    for (const [n, name, text] of [[1, 'Easy 2 · Solved', '2✓'], [2, 'Easy 3 · Solved', '3✓']] as const) {
      await expect(cells.nth(n)).toHaveAccessibleName(name);
      await expect(cells.nth(n)).toHaveText(text);
      await expect(cells.nth(n)).toHaveAttribute('data-state', 'done');
    }
    await expect(page.locator('.logo-key, .logo-local')).toHaveCount(0);
    await expect(page.locator('.logo-puzzles, .new-dialog').first()).not.toContainText(/2:03|Aided|unaided|personal best/);
    await page.keyboard.press('Escape');
    if (await page.getByRole('dialog').count()) await page.keyboard.press('Escape');

    // a solve: its own time and help stand, and nothing that compares it with the others
    await page.clock.fastForward('10:00');
    await solveBoard(page);
    const won = page.locator('.victory[role=dialog]');
    await expect(won).toContainText('Unassisted solve');
    await expect(won).toContainText('Solve details');
    const text = await heard(won);
    for (const told of TOLD) expect(text).not.toMatch(told);
    expect(text).not.toMatch(/your rating|title|streak|new best|best \d/i);
    await won.locator('.win-toggle').click();
    await expect(won.getByRole('button', { name: 'Your record' })).toHaveCount(0);

    // kept
    const stats = await save(page, STATS);
    expect(stats.bands.Hard.solves).toBe(7);
    expect(stats.dailyDays).toContain(TODAY);
    expect((await save(page, RATING)).lines).toHaveLength(11);

    // on again: all of it as it stands now, and nothing said of what was missed
    await page.keyboard.press('Escape');
    await expect(won).toHaveCount(0);
    await page.locator('.topbar .gear').click();
    await page.locator('.pref-index > .pref-you').click();
    dialog = you(page);
    await at(page, 'options');
    await shows.click();
    await at(page, 'home');
    await expect(dialog.locator('.you-figures')).toHaveText('Solved37Unassisted30Daily streak3 days');
    await expect(dialog.locator('.own-rating-line')).toHaveText('Highest title TacticianRating now about 1600');
    await shut(page);
    await page.keyboard.press('Escape');
    await expect(page.locator('.you-chip')).toBeVisible();
    await expect(page.locator('.new-title, .victory')).toHaveCount(0);
  });

  test('on, the win screen of the same solve tells all four', async ({ page }) => {
    await open(page, PAST, `/daily/${TODAY}`);
    await page.clock.fastForward('10:00');
    await solveBoard(page);
    const won = page.locator('.victory[role=dialog]');
    await expect.poll(() => heard(won)).toMatch(TOLD[0]);
    const text = await heard(won);
    for (const told of TOLD) expect(text).toMatch(told);
  });
});

test('a first visit to You explains calibration and opens the personal page directly from Ratings', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, { settings: {} });
  const dialog = await openYou(page);
  const discover = dialog.locator('.you-discover');
  await expect(discover).toContainText(`after ${TOLD_FROM} different puzzles`);
  await discover.click();
  await expect(dialog.locator('.you-rating-link')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'sudokUI (preview)' }).click();
  await expect(dialog.locator('.pref-header-sample .title-icon')).toHaveCount(0);
  const link = dialog.locator('.you-rating-link');
  await expect(link).toContainText(`0 of ${TOLD_FROM}`);
  await link.click();
  await at(page, 'rating');
  await expect(dialog.locator('.titles li')).toHaveCount(9);
  await page.keyboard.press('Escape');
  await expect(link).toBeFocused();
  await page.keyboard.press('Escape');
  await at(page, 'home');
  await expect(dialog.locator('.you-rating .own-rating-note')).toContainText(`Finish ${TOLD_FROM} different puzzles`);
  await expect(dialog.locator('.you-rating .row-next')).toBeVisible();
  await expect(discover).toHaveCount(0);
});

test('Ratings in You uses the same choices as Settings without losing the game or the way back', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, { ...PAST, settings: { showGauge: true } });
  await page.locator('.topbar .gear').click();
  await page.locator('[data-section=ratings]').click();
  const prefs = page.locator('.settings-dialog:not(.you-dialog) .rating-preferences');
  const dashboard = you(page);
  await page.locator('.pref-index > .pref-you').click();
  await row(page, 'ratings').click();
  await at(page, 'ratings');
  const choice = dashboard.locator('.rating-choice button');
  const view = dashboard.locator('.you-rating-link');
  await expect(view).toHaveCount(0);
  const gauge = dashboard.getByRole('switch', { name: /Show rating gauge/ });
  const personal = dashboard.getByRole('switch', { name: /^Personal rating/ });
  await expect(choice.last()).toHaveAttribute('aria-pressed', 'true');
  await expect(gauge).toBeChecked();
  await expect(personal).toBeEnabled();
  await expect(personal).not.toBeChecked();
  await dashboard.getByRole('button', { name: 'About the two ratings' }).click();
  await expect(dashboard.locator('#you-rating-choice-note')).toBeVisible();
  await expect(prefs.locator('#rating-choice-note')).toBeHidden();
  await choice.first().click();
  await expect(gauge).toBeDisabled();
  await expect(gauge).not.toBeChecked();
  await expect(personal).toBeChecked();
  // The example follows the same switch as the real header. The preview
  // never awards a sample title or copies the player's number into the puzzle.
  const badge = dashboard.locator('.pref-header-sample .title-icon');
  const showTitle = dashboard.getByRole('switch', { name: /^Show my title in the top bar/ });
  await expect(badge).toBeVisible();
  await expect(badge.locator('svg')).toHaveCount(1);
  await expect(view).toContainText('Your rating');
  await view.click();
  await at(page, 'rating');
  await page.keyboard.press('Escape');
  await expect(view).toBeFocused();
  await showTitle.click();
  await expect(badge).toHaveCount(0);
  await expect(page.locator('.topbar .you-chip')).toHaveCount(0);
  await showTitle.click();
  await expect(badge).toBeVisible();
  // back to HoDoKu's score: to have looked at the other turned nothing on
  await choice.last().click();
  await expect(personal).not.toBeChecked();
  await expect(badge).toHaveCount(0);
  await expect(view).toHaveCount(0);
  // turned on by the player, it stays with either
  await personal.click();
  await expect(badge).toBeVisible();
  await expect(view).toBeVisible();
  await expect(gauge).toBeChecked();
  await choice.first().click();
  await page.keyboard.press('Escape');
  await at(page, 'home');
  await expect(row(page, 'rating')).toBeFocused();
  await expect(row(page, 'ratings')).toHaveCount(0);
  await expect(dashboard.locator('.you-figures')).toHaveText('Solved36Unassisted29Daily streak2 days');
  await shut(page);
  await expect(prefs.locator('.rating-choice button').first()).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await gameOnBoard(page, WORKED);
});

test('a player can hide all progress or only the personal rating without repeated invitations', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page, { ...PAST, settings: {} });
  const dashboard = await openYou(page);
  await row(page, 'ratings').click();
  const progress = dashboard.getByRole('switch', { name: /^Show my progress/ });
  await progress.click();
  await page.keyboard.press('Escape');
  await at(page, 'options');
  await expect(dashboard.locator('.you-rating, .you-discover, .you-figures')).toHaveCount(0);
  await expect(progress).not.toBeChecked();
  await expect(dashboard).toContainText('Turn on Show my progress first.');
  await progress.click();
  await at(page, 'home');
  await expect(dashboard.locator('.you-figures')).toContainText('Solved36');
  await row(page, 'ratings').click();
  const choices = dashboard.locator('.rating-choice button');
  await choices.first().click();
  await dashboard.getByRole('switch', { name: /^Personal rating/ }).click();
  await expect(dashboard.locator('.pref-header-sample .title-icon')).toHaveCount(0);
  await choices.last().click();
  await page.keyboard.press('Escape');
  await at(page, 'home');
  await expect(dashboard.locator('.you-rating, .you-discover')).toHaveCount(0);
  await expect(dashboard.locator('.you-figures')).toContainText('Solved36');
  await row(page, 'options').click();
  await row(page, 'ratings').click();
  await choices.first().click();
  await expect(dashboard.getByRole('switch', { name: /^Personal rating/ })).not.toBeChecked();
});

test('with the original HoDoKu defaults there is no number and no title, the rest works, and what is solved meanwhile counts later', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, { ...PAST, settings: {} });
  await expect(page.locator('.you-chip')).toHaveCount(0);
  const dialog = await openYou(page);
  await expect(dialog.locator('.you-rating, [data-to=five]')).toHaveCount(0);
  await expect(dialog.locator('.you-figures')).toHaveText('Solved36Unassisted29Daily streak2 days');
  await expect.poll(() => rows(page)).toEqual(['Records by level', 'Daily puzzles3 solved', 'S collection3 of 250', 'Your techniques2']);
  await expect(dialog).not.toContainText(/Knight|about 1550/);
  await expect(row(page, 'ratings')).toContainText('You have finished enough puzzles for a rating and a title. Turn on Personal rating to see them. HoDoKu stays on the board.');
  await row(page, 'options').click();
  const title = dialog.getByRole('switch', { name: 'Show my title in the top bar' });
  await expect(title).toBeDisabled();
  await expect(dialog.locator('.setting-row').nth(1)).toContainText('Available with Personal rating in Ratings.');
  await shut(page);
  await page.keyboard.press('Escape');

  await page.clock.fastForward('10:00');
  await solveBoard(page);
  const won = page.locator('.victory[role=dialog]');
  expect(await heard(won)).not.toMatch(/your rating|title/i);
  await page.keyboard.press('Escape');
  await expect(won).toHaveCount(0);
  expect((await save(page, RATING)).lines).toHaveLength(11);
  // chosen, the engine works out what was solved without it
  await page.locator('.topbar .gear').click();
  await page.locator('[data-section=ratings]').click();
  await page.getByRole('button', { name: 'sudokUI (preview)' }).click();
  await page.locator('.pref-index > .pref-you').click();
  await expect(dialog.locator('.own-rating-value')).toHaveText('about 1600');
  await expect(page.locator('.new-title')).toHaveCount(0);
});

test('it says plainly where there is little or nothing: nothing solved, under ten, solves from before the rating, a long list to work out', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, { settings: { ratingShown: 'sudokui' } });
  const dialog = you(page);
  /** the same browser with another past */
  const become = async (saves: Record<string, unknown>) => {
    await page.evaluate((saves) => {
      for (const [key, state] of Object.entries(saves)) localStorage.setItem(key, JSON.stringify(state));
    }, saves);
    await page.reload();
    await gameOnBoard(page, WORKED);
  };
  const lines = (lines: string[]) => ({ [RATING]: { state: { engine: '1.0', rule: 2, lines, notes: {}, title: null }, version: 1 } });

  await openYou(page);
  await expect(dialog.locator('.own-rating-line')).toHaveText(`Your rating0 of ${TOLD_FROM}`);
  await expect(dialog.locator('.rating-calibration .earned')).toHaveCount(0);
  await expect(dialog.locator('.you-figures, .you-row')).toHaveCount(0);
  await expect(dialog).toContainText('No finished games yet.');
  await expect(dialog.locator('.you-foot')).toBeVisible();
  await row(page, 'rating').click();
  await expect(dialog).toContainText(`Finish ${TOLD_FROM} different puzzles with some credit left to see your rating. Take your time. You can use hints.`);
  await expect(dialog.locator('.titles [aria-current], .title-reached')).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'Start over' })).toHaveCount(0);

  // three of ten: on its page, and not in the bar
  await become({ ...lines(finished([1500, 1600, 1550])), [STATS]: { state: { techs, game, bands: { Easy: band(3, 3) }, dailyDays: ['2026-12-20'], logoRecords: {} }, version: 0 } });
  await expect(page.locator('.you-chip')).toHaveCount(0);
  await openYou(page);
  await expect(dialog.locator('.own-rating-line')).toHaveText(`Your rating3 of ${TOLD_FROM}`);
  await expect(dialog.locator('.rating-calibration > span')).toHaveCount(TOLD_FROM);
  await expect(dialog.locator('.rating-calibration .earned')).toHaveCount(3);
  // one day is no streak, and one that broke is not brought up
  await expect(dialog.locator('.you-figures')).toHaveText('Solved3Unassisted3Daily puzzles1');
  await expect(dialog).not.toContainText(/streak/i);

  // solves the records have and the rating does not
  await become({ ...lines([]), [STATS]: { state: { techs, game, bands: { Easy: band(30, 25) }, dailyDays: [], logoRecords: {} }, version: 0 } });
  await openYou(page);
  await row(page, 'rating').click();
  await expect(dialog).toContainText('It starts with the puzzles you finish from now on. Your earlier solves are in your records.');

  // a history the engine has not seen: no number runs up through the titles meanwhile
  await page.route('**/ownRatingWorker*', () => {});
  await become(lines(finished([1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], [], { worked: false })));
  await expect(page.locator('.you-chip')).toHaveCount(0);
  await openYou(page);
  await expect(dialog.locator('.own-rating-line')).toHaveText('Your ratingWorking it out…');
  await row(page, 'rating').click();
  await expect(dialog).toContainText('Puzzles still to be worked out: 11');
});

// ---- a copy, from one device to another

/** the file You saves, as text */
async function savedCopy(page: Page): Promise<string> {
  const [download] = await Promise.all([page.waitForEvent('download'), you(page).getByRole('button', { name: /^Save a copy/ }).click()]);
  expect(download.suggestedFilename()).toBe(`sudokui-history-${TODAY}.json`);
  await expect(you(page).getByRole('status')).toHaveText('Saved');
  return readFileSync(await download.path(), 'utf8');
}
/** a file chosen the way a player does it: by the row, in the browser's own window */
async function choose(page: Page, text: string, name = 'copy.json') {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), row(page, 'found').click()]);
  await chooser.setFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) });
}
const gains = (page: Page) => you(page).locator('.you-gains tbody tr').evaluateAll((all) => all.map((r) => [...r.children].map((c) => (c.textContent ?? '').replace(/\u00ad/g, '')).join(' ')));
/** every save as it stands, read, so that the order it is written in says nothing; notes of help that are none are left out */
const allSaves = (page: Page) =>
  page.evaluate(() => {
    const read = (value: string) => {
      try {
        return JSON.parse(value);
      } catch {
        return value;
      }
    };
    return Object.fromEntries(Object.entries({ ...localStorage }).filter(([key, value]) => !(key === 'sudokui-daily-help-v1' && value === '{}')).map(([key, value]) => [key, read(value)]));
  });

/** the other device: a player with a past of their own, a game under way and one set aside */
const OTHER: Past = {
  settings: { ratingShown: 'sudokui', theme: 'dark', themePicked: true },
  lines: finished([1000, 1100, 1050], [], { from: 20 }),
  stats: { techs: { X_WING: { unaided: 1, hinted: 0, lastUsed: '2026-12-20' } }, game, bands: { Easy: band(8, 8, 200_000) }, dailyDays: ['2026-12-20', '2026-12-24'], logoRecords: { 's1-Easy-3': 99_000 } },
  daily: { played: { [YESTERDAY]: played('2026-12-24', 500) } }
};

test.describe('a copy', () => {
  // Comparing every stored key catches accidental writes during preview or undo.
  // Start with the three idle pools stocked so the independent four-second
  // top-up cannot race either snapshot. Keep the pools in the comparison.
  async function openForCopy(page: Page, past: Past = PAST) {
    const seeds = JSON.parse(readFileSync(new URL('../../src/content/seeds.json', import.meta.url), 'utf8')) as StoredSeeds;
    const pools = Object.fromEntries(SEEDED_LEVELS.map((level) => [`level:${level}`, [seeds[level]![0]]]));
    await page.addInitScript((value) => {
      if (!localStorage.getItem('sudokui-pools-v15')) localStorage.setItem('sudokui-pools-v15', value);
    }, JSON.stringify(pools));
    await open(page, past);
  }

  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('goes to another device: seen first, brought in beside what is there, the same again changes nothing, and it can be taken out', async ({ page, browser }) => {
    await openForCopy(page);
    const asked: string[] = [];
    // (the app fetches its own code when it is idle, whatever is open: that alone is passed over, and the file itself)
    const listen = (p: Page) => p.on('request', (r) => !/^blob:|^http:\/\/localhost:\d+\/assets\/[\w-]+\.js$/.test(r.url()) && asked.push(r.url()));
    await openYou(page);
    await row(page, 'copy').click();
    listen(page);
    const copy = await savedCopy(page);
    // results, and nothing of the device
    expect(Object.keys(JSON.parse(copy))).toEqual(['kind', 'format', 'app', 'made', 'engine', 'title', 'finished', 'helped', 'counts', 'bests', 's', 'daily', 'doors', 'helpedDaily']);
    expect(copy).not.toMatch(/token|theme|settings|"played"|seconds/);
    expect(JSON.parse(copy)).toMatchObject({ made: TODAY, title: 3, daily: ['2026-11-02', '2026-12-23', '2026-12-24'], doors: ['2026-5'] });

    const second = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    const other = await second.newPage();
    await openForCopy(other, OTHER);
    // a digit in, so that there is a game under way to leave alone
    const box = (await other.locator('svg.board').boundingBox())!;
    await other.touchscreen.tap(box.x + box.width / 18, box.y + box.height / 18);
    // (which counts a game begun, a moment after: the last there is to send)
    await Promise.all([other.waitForRequest('**/api/t'), other.locator('.numpad .num-btn').nth(3).tap()]);
    const dialog = await openYou(other);
    await row(other, 'copy').click();
    const before = await allSaves(other);
    listen(other);

    await choose(other, copy);
    await at(other, 'found');
    const seen = ['Solved 8 +36 44', 'Daily puzzles 2 +2 4', 'Advent doors 0 +1 1', 'S puzzles 1 +2 3', 'Puzzles in rating history 3 +10 13'];
    expect(await gains(other)).toEqual(seen);
    await expect(dialog).toContainText('Nothing shows that this copy is from one of your own devices. Make sure it is yours.');
    await expect(dialog).toContainText('Your rating, worked out from all the puzzles together: about 1550.');
    // (this device has three puzzles, so no number: nothing is said of one)
    await expect(dialog).not.toContainText('So far');
    await expect(dialog).toContainText('No time is sent for a daily or a door in it that you had not solved on this device.');
    // asked, and not done
    expect(await allSaves(other)).toEqual(before);
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await at(other, 'copy');
    await expect(row(other, 'found')).toBeFocused();
    expect(await allSaves(other)).toEqual(before);

    await choose(other, copy);
    await dialog.getByRole('button', { name: 'Bring it in' }).click();
    await expect(dialog.getByRole('status')).toHaveText('It is in, beside what was already here.');
    await expect(dialog.getByRole('status')).toBeFocused();
    const after = await allSaves(other);
    // the board, the game set aside and the settings stay
    for (const key of [GAME, SETTINGS, STATS, 'sudokui-telemetry-v1']) expect(after[key], key).toEqual(before[key]);
    await dialog.getByRole('button', { name: 'Back up and restore' }).click();
    await choose(other, copy);
    await expect(dialog).toContainText('Everything in this copy is already here.');
    await expect(dialog.getByRole('button', { name: 'Bring it in' })).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Back up and restore' }).click();
    await dialog.getByRole('button', { name: 'You', exact: true }).click();
    await expect(dialog.locator('.own-rating-line')).toHaveText('Highest title KnightRating now about 1550');
    await expect(dialog.locator('.you-figures')).toHaveText('Solved44Unassisted37Daily streak2 days');
    await expect.poll(() => rows(other)).toEqual(['Your best five1606 without help', 'Records by level', 'Daily puzzles4 solved', 'S collection3 of 250', 'Your techniques2']);
    // each result the better of the two
    await row(other, 's').click();
    await expect(dialog.locator('.you-list div').first()).toHaveText('Easy2/50 solved · 2 unaided');

    // out again: all as it was
    await dialog.getByRole('button', { name: 'You', exact: true }).click();
    await row(other, 'copy').click();
    expect((await allSaves(other))[HISTORY]).toEqual(after[HISTORY]);
    await shut(other);
    await expect(other.locator('.settings-dialog')).toBeVisible();
    expect(asked).toEqual([]);
    await second.close();
  });

  test('brought in, it can be taken out until You closes', async ({ page, browser }) => {
    await openForCopy(page);
    await openYou(page);
    await row(page, 'copy').click();
    const copy = await savedCopy(page);
    const second = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    const other = await second.newPage();
    await openForCopy(other, OTHER);
    const dialog = await openYou(other);
    const home = await dialog.locator('.you-panel').innerText();
    await row(other, 'copy').click();
    const before = await allSaves(other);
    await choose(other, copy);
    await dialog.getByRole('button', { name: 'Bring it in' }).click();
    expect(await allSaves(other)).not.toEqual(before);
    await dialog.getByRole('button', { name: 'Take it out again' }).click();
    await expect(dialog.getByRole('status')).toHaveText('It is out again, and all is as it was.');
    await expect(dialog.getByRole('status')).toBeFocused();
    expect(await allSaves(other)).toEqual(before);
    await page.keyboard.press('Escape');
    await other.keyboard.press('Escape');
    await other.keyboard.press('Escape');
    expect(await dialog.locator('.you-panel').innerText()).toBe(home);
    // once more, and kept: You closes, and there is no way out any more
    await row(other, 'copy').click();
    await choose(other, copy);
    await dialog.getByRole('button', { name: 'Bring it in' }).click();
    await shut(other);
    await other.reload();
    await gameOnBoard(other, WORKED);
    await openYou(other);
    await expect(dialog.locator('.you-figures')).toHaveText('Solved44Unassisted37Daily streak2 days');
    await second.close();
  });

  test('a file that is something else, damaged or from a newer version is not taken, and the page says which', async ({ page }) => {
    await openForCopy(page);
    const dialog = await openYou(page);
    await row(page, 'copy').click();
    const copy = await savedCopy(page);
    const before = await allSaves(page);
    const said = dialog.getByRole('status');
    const other = 'This file is not a copy of sudokUI progress.';
    const damaged = 'This copy is damaged, so nothing was brought in.';
    for (const [name, text, line] of [
      ['shopping.json', '{"kind":"shopping"}', other],
      ['picture.png', '\u0089PNG\r\n\u001a\n', other],
      ['empty.json', '', other],
      ['half.json', copy.slice(0, copy.length / 2), damaged],
      ['changed.json', copy.replace('alone', 'alike'), damaged],
      ['newer.json', copy.replace('"format": 1', '"format": 2'), 'This copy is from a newer version of sudokUI. Update the app, then bring it in again.']
    ]) {
      await choose(page, text, name);
      await expect(said, name).toHaveText(line);
      await at(page, 'copy');
    }
    // the whole of it, and what was here is all there is
    await choose(page, copy);
    await expect(dialog).toContainText('Everything in this copy is already here.');
    expect(await allSaves(page)).toEqual(before);
  });

  test('where the browser has no room it brings in nothing, and says so', async ({ page, browser }) => {
    await openForCopy(page);
    await openYou(page);
    await row(page, 'copy').click();
    const copy = await savedCopy(page);
    const second = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    const other = await second.newPage();
    await openForCopy(other, OTHER);
    const dialog = await openYou(other);
    const home = await dialog.locator('.you-panel').innerText();
    await row(other, 'copy').click();
    const before = await allSaves(other);
    await other.evaluate(() => {
      const write = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if ((window as unknown as { full: string }).full.includes(key)) throw new DOMException('full', 'QuotaExceededError');
        write.call(this, key, value);
      };
    });
    // no room at all, and room for the first of its two parts alone
    for (const full of [`${HISTORY} ${RATING}`, RATING]) {
      await other.evaluate((full) => Object.assign(window, { full }), full);
      await choose(other, copy);
      await dialog.getByRole('button', { name: 'Bring it in' }).click();
      await expect(dialog.getByRole('status')).toHaveText('The browser has no room for it, so nothing was brought in.');
      await expect(dialog.getByRole('button', { name: 'Take it out again' })).toHaveCount(0);
      expect(await allSaves(other), full).toEqual(before);
      await dialog.getByRole('button', { name: 'Back up and restore' }).click();
      await dialog.getByRole('button', { name: 'You', exact: true }).click();
      expect(await dialog.locator('.you-panel').innerText(), full).toBe(home);
      await row(other, 'copy').click();
    }
    // some of it free again
    await other.evaluate(() => Object.assign(window, { full: '' }));
    await choose(other, copy);
    await dialog.getByRole('button', { name: 'Bring it in' }).click();
    await expect(dialog.getByRole('status')).toHaveText('It is in, beside what was already here.');
    // and none again as it is to go out: it stays, the page says so, and the button is still there, on either page
    const all = await allSaves(other);
    const out = dialog.getByRole('button', { name: 'Take it out again' });
    await other.evaluate((full) => Object.assign(window, { full }), `${HISTORY} ${RATING}`);
    for (const onward of [true, false]) {
      await out.click();
      await expect(dialog.getByRole('status')).toHaveText('It could not be taken out. Nothing has changed.');
      expect(await allSaves(other)).toEqual(all);
      if (onward) await dialog.getByRole('button', { name: 'Back up and restore' }).click();
    }
    await other.evaluate(() => Object.assign(window, { full: '' }));
    await out.click();
    await expect(dialog.getByRole('status')).toHaveText('It is out again, and all is as it was.');
    await second.close();
  });

  test('a page that dies half-way leaves nothing of the copy behind, and one that dies at the end leaves all of it', async ({ page, browser }) => {
    test.setTimeout(60_000);
    await openForCopy(page);
    await openYou(page);
    await row(page, 'copy').click();
    const copy = await savedCopy(page);
    const second = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    const other = await second.newPage();
    await openForCopy(other, OTHER);
    const dialog = await openYou(other);
    const home = await dialog.locator('.you-panel').innerText();
    await row(other, 'copy').click();
    // what stands in the browser after each write
    await other.evaluate(() => {
      const film: Record<string, string>[] = [];
      Object.assign(window, { film });
      for (const how of ['setItem', 'removeItem'] as const) {
        const write = Storage.prototype[how] as (...a: string[]) => void;
        Storage.prototype[how] = function (this: Storage, ...a: string[]) {
          write.apply(this, a);
          if (this === localStorage) film.push({ ...localStorage });
        };
      }
    });
    await choose(other, copy);
    await dialog.getByRole('button', { name: 'Bring it in' }).click();
    await expect(dialog.getByRole('status')).toHaveText('It is in, beside what was already here.');
    await dialog.getByRole('button', { name: 'Back up and restore' }).click();
    await dialog.getByRole('button', { name: 'You', exact: true }).click();
    const with_ = await dialog.locator('.you-panel').innerText();
    expect(with_).not.toBe(home);
    const film = await other.evaluate(() => (window as unknown as { film: Record<string, string>[] }).film);
    const half = film.map((left, i) => ({ left, i })).filter(({ left }) => left['sudokui-undo-v1']);
    expect(half.length).toBeGreaterThan(3);
    // (it is written straight to the storage before the app of the next page starts)
    await other.addInitScript(() => {
      const left = sessionStorage.getItem('left');
      if (!left) return;
      sessionStorage.removeItem('left');
      localStorage.clear();
      for (const [key, value] of Object.entries(JSON.parse(left))) localStorage.setItem(key, value as string);
    });
    for (const { left, i } of [half[0], half[1], half[2], half.at(-2)!, half.at(-1)!]) {
      const all = i === half.at(-1)!.i;
      await other.evaluate((left) => sessionStorage.setItem('left', left), JSON.stringify(left));
      await other.reload();
      await gameOnBoard(other, WORKED);
      await openYou(other);
      expect(await dialog.locator('.you-panel').innerText(), `after write ${i}`).toBe(all ? with_ : home);
      expect((await allSaves(other))['sudokui-undo-v1']).toBeUndefined();
      await shut(other);
    }
    await second.close();
  });

  test('a browser set to save nothing for the site: the page says so before anything is asked, and the game goes on', async ({ page, browser }) => {
    await openForCopy(page);
    await openYou(page);
    await row(page, 'copy').click();
    const copy = await savedCopy(page);
    const second = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    const other = await second.newPage();
    const errors: string[] = [];
    other.on('pageerror', (e) => errors.push(e.message));
    await other.route('**/api/**', (r) => r.fulfill({ status: 204 }));
    // as Chromium does it where the site's data is blocked: neither the storage nor the locks
    await other.addInitScript(() => {
      const denied = () => new DOMException('Access is denied for this document.', 'SecurityError');
      Object.defineProperty(window, 'localStorage', {
        get: () => {
          throw denied();
        }
      });
      navigator.locks.request = (() => Promise.reject(denied())) as never;
    });
    // (nothing of the game can be read back from the storage)
    await other.goto(`/#p=${WORKED}`);
    await gameOnBoard(other);
    const dialog = await openYou(other);
    const home = await dialog.locator('.you-panel').innerText();
    await row(other, 'copy').click();
    await choose(other, copy);
    const line = 'This browser saves nothing for this site, so a copy can’t be brought in. Allow the site to save data, then try again.';
    await expect(dialog).toContainText(line);
    await expect(dialog.getByRole('button', { name: 'Bring it in' })).toHaveCount(0);
    await expect(dialog).not.toContainText('It is in');
    await dialog.getByRole('button', { name: 'Back up and restore' }).click();
    await dialog.getByRole('button', { name: 'You', exact: true }).click();
    expect(await dialog.locator('.you-panel').innerText()).toBe(home);
    await shut(other);
    // (You was opened from Settings, which is under it)
    await other.locator('.settings-dialog .close-btn').click();
    await expect(other.getByRole('dialog')).toHaveCount(0);
    await enterFresh(other, WORKED, 81);
    await expect(other.locator('.victory[role=dialog]')).toContainText('Solved');
    expect(errors).toEqual([]);
    await second.close();
  });

  test('a copy with help on more unfinished puzzles than the app remembers: it says how many are left out, also the second time', async ({ page }) => {
    await openForCopy(page);
    const dialog = await openYou(page);
    await row(page, 'copy').click();
    const copy = JSON.parse(await savedCopy(page));
    copy.helped = Array.from({ length: 2003 }, (_, i) => `${String(i + 1).padStart(4, '0')}${'0'.repeat(77)} 1 0 0 0 0 1 0`);
    const line = 'With this copy there is help on more unfinished puzzles than the app remembers. Left out, the oldest first: 3.';
    await choose(page, JSON.stringify(copy));
    await expect(dialog).toContainText(line);
    await expect(dialog).toContainText('No new solves, but something else in the copy is not here yet');
    await dialog.getByRole('button', { name: 'Bring it in' }).click();
    await expect(dialog.getByRole('status')).toHaveText('It is in, beside what was already here.');
    expect(Object.keys((await save(page, RATING)).notes)).toHaveLength(2000);
    await dialog.getByRole('button', { name: 'Back up and restore' }).click();
    await choose(page, JSON.stringify(copy));
    await expect(dialog).toContainText(line);
    await expect(dialog).toContainText('Everything else in this copy is already here.');
    await expect(dialog.getByRole('button', { name: 'Bring it in' })).toHaveCount(0);
  });
});

test('a daily that came with a copy sends no time, also with automatic sending on; one that waited here goes, once', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1280, height: 900 });
  const sent: number[] = [];
  let up = false;
  const summary = (no: number) => ({ no, count: 12, typicalSeconds: 400, published: 10 });
  await page.clock.install({ time: NOW });
  await page.route('**/api/**', async (r) => {
    const [, no, what] = /\/api\/daily\/(\d+)\/(\w+)/.exec(r.request().url()) ?? [];
    if (!no) return r.fulfill({ status: 204 });
    if (what !== 'send') return r.fulfill({ json: summary(Number(no)) });
    if (!up) return r.abort();
    sent.push(Number(no));
    return r.fulfill({ json: { accepted: true, stats: summary(Number(no)) } });
  });
  const waits = { no: YESTERDAY, grid: '1'.repeat(81), seconds: 500, hints: 0, unassisted: true, auto: true };
  await withPast(page, {
    settings: { autoSendDaily: true, countPlaysAsked: true },
    stats: { techs: {}, game, bands: { Hard: band(1, 1) }, dailyDays: ['2026-12-24'], logoRecords: {} },
    daily: { played: { [YESTERDAY]: played('2026-12-24', 500) }, tokens: { [YESTERDAY]: 'a-token' }, pending: { [YESTERDAY]: waits } }
  });
  await page.goto(`/#p=${WORKED}`);
  await gameOnBoard(page, WORKED);
  await openYou(page);
  await row(page, 'copy').click();
  const copy = JSON.parse(await savedCopy(page));
  // the same player's phone: today's daily and yesterday's solved there, with help on yesterday's
  Object.assign(copy, { daily: ['2026-12-24', TODAY], helpedDaily: [YESTERDAY], doors: ['2026-24'] });
  await choose(page, JSON.stringify(copy));
  await expect(you(page)).toContainText('No time is sent for a daily or a door in it that you had not solved on this device.');
  await you(page).getByRole('button', { name: 'Bring it in' }).click();
  await shut(page);
  expect((await save(page, DAILY)).pending[YESTERDAY]).toMatchObject({ seconds: 500 });

  // back online: what waited goes, once, over a reload too
  up = true;
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(async () => (await save(page, DAILY)).submitted[YESTERDAY]).toBe(500);
  await page.goto(`/daily/${TODAY}`);
  await expect.poll(async () => (await save(page, GAME)).info?.dailyKey).toBe(TODAY);
  await expect(page.locator('.toast, .game-toast, [role=status]').filter({ hasText: 'This daily was already solved in the copy you brought in, so its time stays out of everyone’s times' }).first()).toBeAttached();
  await page.clock.fastForward('10:00');
  await solveBoard(page);
  const won = page.locator('.victory[role=dialog]');
  await expect(won.locator('.daily-stats')).toContainText('This daily was already solved in the copy you brought in, so this time stays out of everyone’s times.');
  await expect(won.locator('.daily-send')).toHaveCount(0);
  // the solve is kept here like any other
  expect((await save(page, STATS)).dailyDays).toEqual(['2026-12-24', TODAY]);
  await page.clock.runFor(5_000);
  await page.reload();
  await expect(won).toBeVisible();
  await expect(won.locator('.daily-send')).toHaveCount(0);
  expect(sent).toEqual([YESTERDAY]);
  expect((await save(page, DAILY)).pending).toEqual({});
});

// ---- how it looks, on every page, from the narrowest phone to a wide screen

/** a long history: the highest title, large counts, every S puzzle, a daily for each day of two years */
const LONG: Past = {
  lines: finished([2550, 2550, 2550, 2550, 2550, 2550, 2550, 2550, 1700, 1650], [8, 9]),
  stats: {
    techs: Object.fromEntries(['NAKED_SINGLE', 'HIDDEN_SINGLE', 'LOCKED_CANDIDATES_1', 'UNIQUENESS_4', 'FINNED_SWORDFISH', 'GROUPED_CONTINUOUS_NICE_LOOP', 'GROUPED_DISCONTINUOUS_NICE_LOOP', 'BUG_PLUS_1'].map((tech) => [tech, { unaided: 123_456, hinted: 12_345, lastUsed: '2026-12-24' }])),
    game,
    bands: Object.fromEntries(['Easy', 'Medium', 'Hard', 'Unfair', 'Extreme'].map((level, i) => [level, band([4_321, 2_100, 900, 300, 99][i], [3_210, 1_999, 800, 200, 9][i], 3_599_000, 2_988_000)])),
    dailyDays: Array.from({ length: 80 }, (_, i) => new Date(Date.UTC(2026, 11, 25 - i)).toISOString().slice(0, 10)),
    logoRecords: Object.fromEntries(['Easy', 'Medium', 'Hard', 'Unfair', 'Extreme'].flatMap((level) => Array.from({ length: 50 }, (_, i) => [`s1-${level}-${i + 1}`, i % 7 ? 1_234_000 : null])))
  },
  daily: { played: Object.fromEntries(Array.from({ length: 24 }, (_, i) => [302601 + i, played(`2026-12-${String(i + 1).padStart(2, '0')}`)])) }
};

/** what of You does not fit: a word or a button past its side, a box that is too narrow for its words, the dialog or the page scrolling sideways */
const misfits = (page: Page) =>
  you(page).evaluate((d) => {
    const out: string[] = [];
    if (document.documentElement.scrollWidth > innerWidth) out.push('the page scrolls sideways');
    const panel = d.querySelector('.you-panel')!;
    for (const e of [d, panel]) if (e.scrollWidth > e.clientWidth + 1) out.push(`${e.className} is ${e.scrollWidth - e.clientWidth} px too wide`);
    const frame = d.getBoundingClientRect();
    const name = (e: Element) => `${e.tagName.toLowerCase()}.${e.className.toString().split(' ')[0]} "${(e.textContent ?? '').trim().slice(0, 30)}"`;
    for (const e of d.querySelectorAll<HTMLElement>('*')) {
      if (!e.checkVisibility() || e.closest('.sr-only, svg, thead, [aria-hidden=true]')) continue;
      const own = [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.nodeValue!.trim());
      const box = e.getBoundingClientRect();
      if (own) {
        const range = document.createRange();
        range.selectNodeContents(e);
        const words = range.getBoundingClientRect();
        if (words.left < frame.left || words.right > frame.right + 0.5) out.push(`${name(e)} past the side`);
        if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') out.push(`${name(e)} is wider than its box`);
      }
      if (e.matches('.modal-head button') && (box.left < frame.left || box.right > frame.right)) out.push(`${name(e)} past the side`);
    }
    return [...new Set(out)];
  });

const WIDTHS = [160, 195, 240, 320, 390, 1280];
for (const lang of ['en', 'nb', 'es', 'de', 'fr'] as const)
  test.describe(`it can be read at every width (${lang})`, () => {
    test.use({ viewport: { width: 390, height: 640 }, hasTouch: true, isMobile: true });

    test('every page, with large figures and the longest title: no word cut, nothing past the side', async ({ page }) => {
      test.setTimeout(60_000);
      await open(page, { ...LONG, settings: { ratingShown: 'sudokui', lang, langNewsSeen: true } });
      const dialog = await openYou(page);
      const wrong: string[] = [];
      const look = async (what: string) => {
        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: 640 });
          for (const one of [...(await misfits(page)), ...(await cut(page, '.you-dialog'))]) wrong.push(`${what} at ${width}: ${one}`);
        }
        await page.setViewportSize({ width: 390, height: 640 });
      };
      await look('home');
      for (const to of ['rating', 'five', 'records', 'daily', 's', 'finds', 'options', 'copy']) {
        await row(page, to).click();
        await at(page, to);
        if (to === 'rating') {
          await dialog.locator('summary').click();
          await dialog.locator('.rating-copy button').first().click();
          await expect(dialog.locator('.rating-copy-ask')).toBeVisible();
        }
        await look(to);
        if (to !== 'copy') await page.keyboard.press('Escape');
      }
      // somebody else's copy, as long: other names, other puzzles
      const [download] = await Promise.all([page.waitForEvent('download'), dialog.locator('.you-row').first().click()]);
      const copy = JSON.parse(readFileSync(await download.path(), 'utf8'));
      copy.counts = copy.counts.map((one: string) => one.replace(/^\w+/, 'zzzzzzzzzzzzz'));
      copy.finished = finished(Array(12).fill(2550), [], { from: 12 });
      copy.daily = ['2026-10-01', '2026-10-02'];
      await choose(page, JSON.stringify(copy));
      await at(page, 'found');
      await expect(dialog.locator('.you-gains tbody tr')).toHaveCount(5);
      await look('found');
      const names = await dialog.locator('.you-gains tbody th').evaluateAll((all) => [...new Set(all.map((th) => getComputedStyle(th).textAlign))]);
      if (`${names}` !== 'start') wrong.push(`found: the names of the rows stand at the ${names}`);
      await dialog.locator('.you-ask .aim-find').first().click();
      await expect(dialog.getByRole('status')).toBeFocused();
      await look('in');
      // and hidden: the switches and the foot
      await dialog.locator('.pref-back').click();
      await dialog.locator('.pref-back').click();
      await row(page, 'options').click();
      await dialog.locator('.setting-row').first().click();
      await expect(dialog.locator('.you-foot')).toBeVisible();
      await look('hidden');
      expect(wrong).toEqual([]);
    });
  });

test.describe('under a finger', () => {
  test.use({ viewport: { width: 390, height: 640 }, hasTouch: true, isMobile: true });

  test('every button of every page is 44 px high or more', async ({ page }) => {
    await open(page);
    const dialog = await openYou(page);
    const low: string[] = [];
    const look = async (what: string) => {
      const all = await dialog.locator('button, summary').evaluateAll((all) =>
        // (a switch is pressed anywhere on its row)
        all.filter((e) => e.checkVisibility()).map((e) => [(e.textContent || e.getAttribute('aria-label'))!, Math.round((e.closest('label') ?? e).getBoundingClientRect().height)] as const)
      );
      expect(all.length).toBeGreaterThan(0);
      for (const [name, height] of all) if (height < 44) low.push(`${what}: ${name} is ${height} px high`);
    };
    await look('home');
    for (const to of ['rating', 'five', 'records', 'daily', 's', 'finds', 'options', 'copy']) {
      await row(page, to).click();
      await at(page, to);
      await look(to);
      if (to === 'rating') {
        await dialog.locator('.rating-copy button').first().click();
        await look('starting over');
      }
      if (to !== 'copy') await page.keyboard.press('Escape');
    }
    const copy = JSON.parse(await savedCopy(page));
    await choose(page, JSON.stringify({ ...copy, daily: [...copy.daily, '2026-10-01'] }));
    await look('found');
    await dialog.getByRole('button', { name: 'Bring it in' }).click();
    await expect(dialog.getByRole('status')).toBeFocused();
    await look('in');
    expect(low).toEqual([]);
  });
});

// Same qualifying puzzles, but another device has an earlier finish with help.
// The number of records is unchanged even when the rating itself changes.
for (const zero of [false, true])
  test(`an overlapping copy previews ${zero ? 'a lost qualifying solve' : 'a rating drop'} with zero puzzles added`, async ({ page }) => {
    const lines = finished(Array(TOLD_FROM).fill(1850));
    await open(page, { settings: { ratingShown: 'sudokui' }, lines });
    const dialog = await openYou(page);
    await row(page, 'copy').click();
    const earlier = JSON.parse(await savedCopy(page));
    earlier.finished = lines.map((line, i) => {
      const fields = line.split(' ');
      fields[0] = 'b' + fields[0].slice(1);
      fields[2] = '2026-11-30';
      fields[4] = zero && !i ? fields[5].split('.')[0] + '.0.0.0.0.1' : '0.0.0.1.0.0';
      return fields.join(' ');
    });
    await choose(page, JSON.stringify(earlier));
    await at(page, 'found');
    expect(await gains(page)).toContain(`Puzzles in rating history ${TOLD_FROM} 0 ${TOLD_FROM}`);
    await expect(dialog).toContainText(zero ? `fewer than ${TOLD_FROM} qualifying puzzles` : 'about 1750');
    await expect(dialog).toContainText('about 1850');
    // Text-only zoom leaves the viewport at 320px. Check the nested
    // scroll area too, otherwise the last column can be out of sight.
    await page.setViewportSize({ width: 320, height: 640 });
    const content = dialog.locator('.you-panel');
    await content.evaluate(panel => {
      const sizes = [panel as HTMLElement, ...panel.querySelectorAll<HTMLElement>('*')].map(
        e => [e, parseFloat(getComputedStyle(e).fontSize)] as const
      );
      for (const [e, size] of sizes) e.style.fontSize = size * 2 + 'px';
    });
    expect(await content.evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
    await expect(content.getByRole('columnheader', { name: 'Together' })).toHaveCount(1);
    await expect(dialog.getByRole('button', { name: 'Bring it in' })).toBeVisible();
  });
