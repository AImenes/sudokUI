/**
 * The player's own rating as a player meets it (docs/sudokui-rating-app.md,
 * section 3): it comes with sudokUI's rating, can be switched off beside it,
 * stands in You with its titles and its best five, and in one line in the
 * guide, tells on the win screen what a puzzle counted as, and can be
 * removed and brought back with a copy. You itself, its other pages and the
 * copy are in you.spec.ts.
 */
import { readFileSync } from 'node:fs';
import { test, expect, Page } from '@playwright/test';
import { gameOnBoard } from './ready';
import { cut, enterFresh, finished, RATING, solveBoard, withPast, WORKED } from './progress';
import { gridToString, parseGrid } from '../../src/engine/board';
import { solve } from '../../src/engine/bruteForce';
import { encodePosition } from '../../src/state/positionCode';

async function open(page: Page, settings: Record<string, unknown> = {}, lines?: string[], title?: number) {
  await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  await withPast(page, { settings, lines, title });
  await page.goto(`/#p=${WORKED}`);
  await gameOnBoard(page, WORKED);
}

/** the part of the rating's page in the guide that is the player's own */
const mine = (page: Page) => page.locator('.your-rating');
/** You, over whatever opened it */
const you = (page: Page) => page.locator('.you-dialog');
const guide = (page: Page) => page.locator('.topbar .score-btn').click();
/** from the guide's line to the rating's own page in You */
async function rating(page: Page) {
  await guide(page);
  await mine(page).locator('.your-rating-open').click();
  await expect(you(page).locator('[data-page=rating]')).toBeVisible();
  return you(page);
}
const kept = (page: Page) => page.evaluate((key) => (JSON.parse(localStorage.getItem(key) ?? '{"state":{"lines":[]}}').state.lines as string[]).length, RATING);

/** solves the puzzle ten minutes after it was opened: faster than anyone reads it does not count */
async function solveIt(page: Page) {
  await page.clock.fastForward('10:00');
  await solveBoard(page);
  return page.locator('.victory[role=dialog]');
}

/** the switch in Settings, Ratings, right under the choice it depends on */
async function settings(page: Page) {
  await page.locator('.topbar .gear').click();
  await page.locator('[data-section="ratings"]').click();
  return page.getByRole('switch', { name: 'Personal rating' });
}
const done = (page: Page) => page.locator('.pref-done').click();

test.describe('without a service worker', () => {
  test.use({ serviceWorkers: 'block' });

  test('an unsaved move warns once, stays playable, and the next successful save clears the warning', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await open(page);
    await page.evaluate(() => {
      const save = Storage.prototype.setItem;
      Storage.prototype.setItem = function (name, value) {
        if (name === 'sudokui-game-v1') throw new DOMException('No room', 'QuotaExceededError');
        save.call(this, name, value);
      };
      (window as any).restoreSave = () => { Storage.prototype.setItem = save; };
    });
    await enterFresh(page, WORKED, 1);
    await expect(page.locator('.toast')).toContainText('Could not save this game');
    await expect(page.locator('.toast')).toHaveCSS('pointer-events', 'none');
    await page.evaluate(() => (window as any).restoreSave());
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Digit9');
    await expect(page.getByText(/Could not save this game/)).toHaveCount(0);
    await expect.poll(() => page.evaluate(() =>
      JSON.parse(localStorage.getItem('sudokui-game-v1')!).state.cells.slice(0, 2).map((cell: { value: number }) => cell.value)
    )).toEqual([2, 9]);
  });

  test('personal rating is optional with HoDoKu and appears with sudokUI unless switched off', async ({ page }) => {
    await open(page);
    const toggle = await settings(page);
    await expect(toggle).toBeEnabled();
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await done(page);
    await guide(page);
    await expect(page.locator('.current-rating')).toBeVisible();
    await expect(mine(page)).toHaveCount(0);
    await page.keyboard.press('Escape');

    await settings(page);
    await page.getByRole('button', { name: 'sudokUI (preview)' }).click();
    await expect(toggle).toBeEnabled();
    await done(page);
    await guide(page);
    await expect(mine(page).locator('.your-rating-open')).toHaveText('0 of 10 puzzles');
    await page.keyboard.press('Escape');
    // nowhere in the bar while there is no title
    await expect(page.locator('.you-chip')).toHaveCount(0);

    await settings(page);
    await toggle.click();
    await done(page);
    await guide(page);
    await expect(page.locator('.current-rating')).toBeVisible();
    await expect(mine(page)).toHaveCount(0);
    expect(await kept(page)).toBe(0);
  });

  test('a puzzle solved alone counts as its rating; the tenth brings the number', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-25T10:00:00') });
    await open(page, { ratingShown: 'sudokui' }, finished([1500, 1600, 1550, 1500, 1200, 1100, 1000, 1150, 1250]));
    await guide(page);
    await expect(mine(page).locator('.your-rating-open')).toHaveText('9 of 10 puzzles');
    await page.keyboard.press('Escape');
    const won = await solveIt(page);
    await expect(won).toContainText('It counts as 1730 for your rating. Your rating is here: about 1500.');
    await expect(won).toContainText('Your first title: Knight');
    expect(await kept(page)).toBe(10);
    await page.reload();
    await won.getByRole('button', { name: 'Close' }).first().click();
    // one line in the guide, which opens the rest
    await guide(page);
    await expect(mine(page).locator('.your-rating-open')).toHaveText('Knight · about 1500');
    await mine(page).locator('.your-rating-open').click();
    await expect(you(page).locator('.own-rating-value')).toHaveText('about 1500');
    // the first page has it too, and a page for the best five
    await you(page).getByRole('button', { name: 'You', exact: true }).click();
    await expect(you(page).locator('.own-rating-value')).toHaveText('about 1500');
    await you(page).locator('.you-row[data-to=five]').click();
    await expect(you(page).locator('.best-five')).toContainText('1730\u00a0· 1600\u00a0· 1550\u00a0· 1500\u00a0· 1500');
  });

  test('a title stands with the number, all nine are a tap away, and the solve that reaches a new one says so once', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-25T10:00:00') });
    await open(page, { ratingShown: 'sudokui' }, finished([1300, 1640, 1650, 1610, 1400, 1500, 1520, 1100, 1450, 1620]));
    await rating(page);
    await expect(you(page).locator('.own-rating-line')).toHaveText('Highest title KnightRating now about 1500');
    await expect(you(page)).toContainText('4 of 5 puzzles worth 1600 or more. Next title: Tactician');
    const nine = you(page).locator('.titles').getByRole('listitem');
    await expect(nine).toHaveCount(9);
    await expect(you(page).locator('.titles [aria-current]')).toHaveText('4 Knightfrom 1400');
    await expect(nine.last()).toHaveText('9 Grandmasterfrom 2500');
    // three by three, as a sudoku box is, where there is room for it
    const at = await nine.evaluateAll((all) => all.map((e) => e.getBoundingClientRect()).map(({ x, y }) => [Math.round(x), Math.round(y)]));
    expect(new Set(at.map(([x]) => x)).size).toBe(3);
    await page.setViewportSize({ width: 360, height: 740 });
    await expect.poll(() => nine.evaluateAll((all) => new Set(all.map((e) => Math.round(e.getBoundingClientRect().x))).size)).toBe(1);
    // (You closes, then the guide)
    await page.keyboard.press('Escape');
    await expect(you(page)).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    const won = await solveIt(page);
    await expect(won.locator('.new-title')).toHaveText('New title: Tactician');
    // which opens the nine, over the win screen
    await won.getByRole('button', { name: 'New title: Tactician' }).click();
    await expect(you(page).locator('.titles [aria-current]')).toContainText('Tactician');
    await page.keyboard.press('Escape');
    await expect(you(page)).toHaveCount(0);
    await expect(won).toHaveAccessibleDescription(/It counts as 1730 for your rating\. New title: Tactician$/);
    await page.reload();
    await expect(won).toBeVisible();
    await expect(won.locator('.new-title')).toHaveCount(0);
    await won.getByRole('button', { name: 'Close' }).first().click();
    await rating(page);
    await expect(you(page).locator('.own-rating-line')).toHaveText('Highest title TacticianRating now about 1600');
  });

  test('the explanation uses the nearest title even when it skips two thresholds', async ({ page }) => {
    // Four Master scores stay in its window. Only two remain in the windows
    // for Strategist and Expert, where the later 1650s take places too.
    const scores = [...Array(5).fill(1650), ...Array(4).fill(2300), ...Array(18).fill(1650)];
    await open(page, { ratingShown: 'sudokui' }, finished(scores));
    await rating(page);
    await expect(you(page).locator('.titles [aria-current]')).toContainText('Tactician');
    await expect(you(page)).toContainText('4 of 5 puzzles worth 2250 or more. Next title: Master');
    await expect(you(page)).toContainText('For Master, only your last 20 qualifying puzzles rated 1850 or higher count.');
    await expect(you(page)).toContainText('Earn at least 2250 points on 5 of them after help is deducted.');
  });

  test('a title from before there was a number stands beside how far there is to go, and the next one is not called the first', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-26T10:00:00') });
    // (as a tester has it who had come to Scout by the first rule, with nine puzzles)
    await open(page, { ratingShown: 'sudokui' }, finished([1500, 1600, 1550, 1500, 1200, 1100, 1000, 1150, 1250]), 2);
    await expect(page.locator('.you-chip')).toHaveCount(0);
    await rating(page);
    await expect(you(page).locator('.own-rating-line')).toHaveText('Highest title ScoutRating now 9 of 10');
    await expect(you(page).locator('.titles [aria-current]')).toHaveText('3 Scoutfrom 1200');
    await page.keyboard.press('Escape');
    await expect(you(page)).toHaveCount(0);
    await page.keyboard.press('Escape');
    const won = await solveIt(page);
    await expect(won).toContainText('Your rating is here: about 1500.');
    await expect(won.locator('.new-title')).toHaveText('New title: Knight');
  });

  for (const [name, reducedMotion, celebrate, moves] of [
    ['draws itself', 'no-preference', true, true],
    ['stands still where less motion is asked for', 'reduce', true, false],
    ['stands still where nothing is to be celebrated', 'no-preference', false, false]
  ] as const)
    test(`a new title ${name}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      await page.clock.install({ time: new Date('2026-12-25T10:00:00') });
      await open(page, { ratingShown: 'sudokui', celebrate }, finished([1500, 1600, 1550, 1500, 1200, 1100, 1000, 1150, 1250]));
      const won = await solveIt(page);
      await expect(won.locator('.new-title')).toBeVisible();
      expect(await won.locator('.new-title').evaluate((e) => getComputedStyle(e).animationName !== 'none')).toBe(moves);
    });

  test('Chain and Scan disclose costs before giving any help', async ({ page }) => {
    await open(page, { ratingShown: 'sudokui', confirmAssist: true });
    for (const [button, message] of [
      ['Chain', 'Opening Chain fills candidates. This costs up to 100 points once per puzzle.'],
      ['Scan', 'Naming a technique can cost credit for this puzzle. Seeing the step can cost more.']
    ]) {
      await page.getByRole('button', { name: button, exact: true }).first().click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toContainText(message);
      await dialog.getByRole('button', { name: 'Cancel' }).click();
    }
  });

  test('the first Check explains the credit for this puzzle before any help is used', async ({ page }) => {
    await open(page, { ratingShown: 'sudokui', confirmAssist: true });
    await page.getByRole('button', { name: 'Check', exact: true }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Use Check?' });
    await expect(dialog).toContainText('Each check costs up to 10 points of credit for this puzzle.');
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await page.getByRole('button', { name: 'Hint', exact: true }).first().click();
    await expect(page.getByRole('dialog')).toContainText('Naming a technique can cost credit for this puzzle. Seeing the step can cost more.');
    // and how much at most: the dearest of the prices on the rating's card, which does not say what comes next
    await expect(page.getByRole('dialog')).toContainText(/One step takes at most \d+ points here\./);
    const most = Number(/at most (\d+) points/.exec(await page.getByRole('dialog').innerText())![1]);
    await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
    await guide(page);
    await mine(page).locator('summary').click();
    const prices = (await mine(page).locator('.help-prices dd').allInnerTexts()).map(Number);
    expect(most).toBe(Math.max(...prices.slice(0, -2)));
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Hint', exact: true }).first().click();
    await page.getByRole('button', { name: 'Use Hint', exact: true }).click();
    await page.locator('.hint-panel').getByRole('button', { name: 'Show me', exact: true }).click();
    const body = page.locator('.hint-panel .hint-body');
    const cell = /r([1-9])c([1-9])/.exec(await body.locator(':scope > p').first().innerText());
    expect(cell).not.toBeNull();
    await expect(body.locator('.hint-key')).toHaveText(`${cell![0]} means row ${cell![1]}, column ${cell![2]}, counted from the top left.`);
  });

  const NINE = [1500, 1600, 1550, 1500, 1200, 1100, 1000, 1150, 1250];
  test('with HoDoKu’s score the win screen offers the title once, from the tenth puzzle; a yes shows it there and then', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.clock.install({ time: new Date('2026-12-25T10:00:00') });
    await open(page, { ratingShown: 'hodoku', countPlaysAsked: true }, finished(NINE));
    const won = await solveIt(page);
    const offer = won.locator('.rating-offer');
    await expect(offer).toContainText('Turn on Personal rating?');
    await expect(offer).toContainText('HoDoKu stays on the board.');
    await expect(won).not.toContainText('Your first title');
    for (const name of ['Turn it on', 'No thanks']) expect(await offer.getByRole('button', { name }).evaluate((el) => (el as HTMLElement).offsetHeight)).toBeGreaterThanOrEqual(44);
    expect(await won.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    await offer.getByRole('button', { name: 'Turn it on' }).click();
    await expect(won).toContainText('Your sudokUI rating · It counts as 1730 for your rating. Your rating is here: about 1500.');
    // the title stands in one place, and the focus does not fall out of the screen
    await expect(won.getByText('Your first title: Knight', { exact: true }).first()).toBeVisible();
    await expect(offer).toHaveText('See the nine titles');
    await expect(offer).toBeFocused();
    await offer.getByRole('button').click();
    await expect(you(page).locator('[data-page=rating]')).toBeVisible();
    // the board keeps HoDoKu's score, and Settings says what is on
    await page.keyboard.press('Escape');
    await expect(you(page)).toHaveCount(0);
    await won.getByRole('button', { name: 'Close' }).first().click();
    await expect(page.locator('.topbar .score-btn strong')).toHaveText('862');
    await expect(await settings(page)).toBeChecked();
  });

  test('a tenth saved puzzle with no credit leaves nine qualifying solves', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-25T10:00:00') });
    // One open cell is worth 10 points. Check uses all 10.
    const puzzle = '.' + gridToString(solve(parseGrid(WORKED)!)!).slice(1);
    await withPast(page, { settings: { ratingShown: 'hodoku', countPlaysAsked: true, confirmAssist: false }, lines: finished(NINE) });
    await page.goto(`/#p=${puzzle}`);
    await gameOnBoard(page, puzzle);
    await page.getByRole('button', { name: 'Check', exact: true }).first().click();
    const won = await solveIt(page);
    const offer = won.locator('.rating-offer');
    await expect(offer).toContainText('after 10 qualifying solves');
    await offer.getByRole('button', { name: 'Turn it on' }).click();
    await expect(won).toContainText('It does not count for your rating');
    await expect(won.locator('.new-title')).toHaveCount(0);
    await offer.getByRole('button', { name: '9 of 10 puzzles' }).click();
    await expect(you(page).locator('.own-rating-value')).toHaveText('9 of 10');
    expect(await kept(page)).toBe(10);
  });

  test('turned off again while the win screen is open, the offer says where to turn it on, and is not left working', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-25T10:00:00') });
    await open(page, { ratingShown: 'hodoku', countPlaysAsked: true }, finished(NINE));
    const won = await solveIt(page);
    const offer = won.locator('.rating-offer');
    await offer.getByRole('button', { name: 'Turn it on' }).click();
    await offer.getByRole('button', { name: 'See the nine titles' }).click();
    await you(page).locator('.pref-back').first().click();
    await you(page).getByRole('button', { name: 'What is shown' }).click();
    await you(page).getByRole('switch', { name: /^Show my progress/ }).click();
    await page.keyboard.press('Escape');
    if (await you(page).count()) await page.keyboard.press('Escape');
    await expect(you(page)).toHaveCount(0);
    await expect(offer).toHaveText('You can turn it on later in Settings, under Ratings.');
  });

  test('No thanks is the end of it: nothing is turned on, and it is not offered again', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-25T10:00:00') });
    await open(page, { ratingShown: 'hodoku', countPlaysAsked: true }, finished([...NINE, 1300]));
    const won = await solveIt(page);
    await won.getByRole('button', { name: 'No thanks' }).click();
    await expect(won.locator('.rating-offer')).toHaveText('You can turn it on later in Settings, under Ratings.');
    await expect(won).not.toContainText(/Your sudokUI rating|Knight/);
    await page.reload();
    await expect(won).toBeVisible();
    await expect(won.locator('.rating-offer')).toHaveCount(0);
    await won.getByRole('button', { name: 'Close' }).first().click();
    await expect(await settings(page)).not.toBeChecked();
  });

  for (const [why, more, lines] of [
    ['with nine puzzles', {}, NINE.slice(1)],
    ['with sudokUI’s score', { ratingShown: 'sudokui' }, NINE],
    ['with the personal rating switched off', { personalRating: false }, NINE],
    ['with the progress hidden', { showProgress: false }, NINE],
    ['while the line on counting plays is there', { countPlaysAsked: false }, NINE]
  ] as const) {
    test(`no offer ${why}`, async ({ page }) => {
      await page.clock.install({ time: new Date('2026-12-25T10:00:00') });
      await open(page, { ratingShown: 'hodoku', countPlaysAsked: true, ...more }, finished([...lines]));
      const won = await solveIt(page);
      await expect(won).toBeVisible();
      await expect(won.locator('.rating-offer')).toHaveCount(0);
    });
  }

  test('until there is a number, the win screen says how far there is to it; a hidden difficulty tells no price', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-25T10:00:00') });
    await open(page, { ratingShown: 'sudokui', confirmAssist: true, hideRating: true }, finished([1500, 1600, 1550]));
    await page.getByRole('button', { name: 'Hint', exact: true }).first().click();
    await expect(page.getByRole('dialog')).toContainText('Seeing the step can cost more.');
    await page.waitForTimeout(500);
    await expect(page.getByRole('dialog')).not.toContainText('at most');
    await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
    const won = await solveIt(page);
    await expect(won).toContainText('It counts as 1730 for your rating. So far: 4 of 10.');
  });

  test('help lowers what the puzzle counts as, and the win screen says so', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-25T10:00:00') });
    await open(page, { ratingShown: 'sudokui', confirmAssist: false });
    await page.getByRole('button', { name: 'Check', exact: true }).first().click();
    const won = await solveIt(page);
    await expect(won).toContainText('With the help you had, it counts as 1720 for your rating.');
    await expect(won).toContainText('Only your first finish counts for your rating.');
    await expect(won).not.toContainText('Your rating is here');
    // a screen reader hears it as the dialog opens, or in the line that was there to say it later
    const heard = await won.evaluate((e) => [...(e.getAttribute('aria-describedby') ?? '').split(' ').map((id) => document.getElementById(id)), ...e.querySelectorAll('[role=status]')].map((n) => n?.textContent).join(' '));
    expect(heard.match(/counts as 1720/g)).toHaveLength(1);
  });

  test('help stays with the puzzle through Restart, which says so, and the win screen says which time it was', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-25T10:00:00') });
    await open(page, { ratingShown: 'sudokui', confirmAssist: false });
    const restart = page.locator('.menu-row').getByRole('button', { name: 'Restart' });
    const stays = page.getByText('For your rating, the help you had stays with this puzzle.');
    await page.getByRole('button', { name: 'Check', exact: true }).first().click();
    await restart.click();
    await expect(stays).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Restart' }).click();
    await guide(page);
    await mine(page).getByText('What help takes from this puzzle').click();
    await expect(mine(page).locator('.help-prices')).toContainText('A harder step480Candidates filled in for you100Check10');
    await page.keyboard.press('Escape');
    const won = await solveIt(page);
    await expect(won).toContainText('You had help with this puzzle earlier, so it counts as 1720 for your rating.');
  });

  test('the prices are for the next help: pencil marks are paid for once', async ({ page }) => {
    await open(page, { ratingShown: 'sudokui', confirmAssist: false, autoOffPromptDone: true });
    await page.getByRole('button', { name: /Auto candidates/ }).first().click();
    await guide(page);
    await mine(page).getByText('What help takes from this puzzle').click();
    await expect(mine(page).locator('.help-prices')).toContainText('Candidates filled in for you0Check10');
  });

  test('the question before the solution says that it ends the puzzle for your rating, and then it does not count', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-25T10:00:00') });
    await open(page, { ratingShown: 'sudokui' });
    await page.getByRole('button', { name: 'Steps', exact: true }).first().click();
    await expect(page.getByRole('dialog')).toContainText('The puzzle will not count for your rating either.');
    await page.getByRole('button', { name: 'View steps' }).click();
    await expect(page.getByRole('dialog', { name: 'View the solution?' })).toHaveCount(0);
    await page.keyboard.press('Escape');
    await guide(page);
    await expect(mine(page)).toContainText('This puzzle no longer counts toward your rating.');
    await expect(mine(page).locator('.help-prices')).toHaveCount(0);
    await page.keyboard.press('Escape');
    const won = await solveIt(page);
    await expect(won).toContainText('It does not count for your rating, because of the help it had.');
    expect(await kept(page)).toBe(0);
  });

  test('Steps asks also where the time counts no more but the puzzle still does', async ({ page }) => {
    await open(page, { ratingShown: 'sudokui', confirmAssist: false });
    // a wrong digit, and the proof that it is wrong plays a digit on the way: the time is gone, not the rating
    const box = (await page.locator('svg.board').boundingBox())!;
    await page.mouse.click(box.x + box.width / 18, box.y + (3.5 * box.width) / 9);
    await page.keyboard.press('Digit7');
    await page.getByRole('button', { name: 'Check', exact: true }).first().click();
    await page.getByRole('button', { name: 'Show me', exact: true }).click();
    await page.getByRole('button', { name: 'Steps', exact: true }).first().click();
    const question = page.getByRole('dialog', { name: 'View the solution?' });
    await expect(question).toContainText('Then the puzzle will not count for your rating.');
    await expect(question).not.toContainText('records and challenges');
  });

  test('a puzzle whose solution was opened, restarted and solved alone: the win screen tells the two times apart', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-25T10:00:00') });
    await open(page, { ratingShown: 'sudokui', confirmAssist: false });
    await page.getByRole('button', { name: 'Steps', exact: true }).first().click();
    await page.getByRole('button', { name: 'View steps' }).click();
    await page.keyboard.press('Escape');
    await page.locator('.menu-row').getByRole('button', { name: 'Restart' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Restart' }).click();
    const won = await solveIt(page);
    await expect(won).toContainText('Unassisted solve');
    await expect(won).toContainText('You had help with this puzzle earlier, so it does not count for your rating.');
  });

  test('a puzzle pasted with its pencil marks keeps the help it had as any other does: the solution shown there, then Restart', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-25T10:00:00') });
    await open(page, { ratingShown: 'sudokui', confirmAssist: false });
    await page.locator('.menu-row').getByRole('button', { name: 'Import' }).click();
    const box = page.getByRole('dialog');
    await box.locator('textarea').fill(`:0000:x:${WORKED}:::`);
    await box.getByRole('button', { name: 'Load puzzle' }).click();
    await expect(box).toHaveCount(0);
    await gameOnBoard(page, WORKED);
    await page.getByRole('button', { name: 'Steps', exact: true }).first().click();
    // the question before it says so here too: started again from its givens, the puzzle could still count
    const question = page.getByRole('dialog', { name: 'View the solution?' });
    await expect(question).toContainText('The puzzle will not count for your rating either.');
    await question.getByRole('button', { name: 'View steps' }).click();
    await expect(page.getByRole('dialog', { name: 'Solution path' })).toBeVisible();
    await page.keyboard.press('Escape');
    await page.locator('.menu-row').getByRole('button', { name: 'Restart' }).click();
    const restart = page.getByRole('dialog');
    await expect(restart).toContainText('For your rating, the help you had stays with this puzzle.');
    await restart.getByRole('button', { name: 'Restart' }).click();
    const won = await solveIt(page);
    await expect(won).toContainText('You had help with this puzzle earlier, so it does not count for your rating.');
    expect(await kept(page)).toBe(0);
  });

  test('a game under way from a version that noted no help: the help it had stays with the puzzle, through Restart', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-25T10:00:00') });
    await open(page, { ratingShown: 'sudokui', confirmAssist: false });
    await page.getByRole('button', { name: 'Check', exact: true }).first().click();
    // (as such a version leaves it: the game with its help, and no save of the rating)
    await page.evaluate((key) => localStorage.removeItem(key), RATING);
    await page.reload();
    await gameOnBoard(page, WORKED);
    await page.locator('.menu-row').getByRole('button', { name: 'Restart' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Restart' }).click();
    const won = await solveIt(page);
    await expect(won).toContainText('You had help with this puzzle earlier, so it does not count for your rating.');
    expect(await kept(page)).toBe(0);
  });

  test('a puzzle that could not be worked out: You says so and offers another try, and opening it is one', async ({ page }) => {
    let broken = true;
    let asked = 0;
    await page.route(/ownRating.*\.js/, (r) => (asked++, broken ? r.abort() : r.continue()));
    await open(page, { ratingShown: 'sudokui' }, [...finished([1700], [], { worked: false }), ...finished(Array(10).fill(1700), [], { from: 1 })]);
    const dialog = await rating(page);
    const value = dialog.locator('.own-rating-value');
    const again = dialog.getByRole('button', { name: 'Try again' });
    await expect(value).toHaveText('no number');
    await expect(dialog).toContainText('Puzzles still to be worked out: 1');
    await expect(dialog).toContainText('Not worked out this time.');
    await expect(dialog).not.toContainText('Working it out');
    // pressed in vain, it is there again
    const before = asked;
    await again.click();
    await expect.poll(() => asked).toBeGreaterThan(before);
    await expect(again).toBeVisible();
    broken = false;
    await again.click();
    await expect(value).toHaveText('about 1700');
    await expect(again).toHaveCount(0);
    // the button is gone, and the keyboard's place is on the line it stood under
    await expect(dialog.locator('.you-panel p:focus')).toContainText('Your rating reflects the puzzles');
  });

  test('with a number there already, another try in vain is told, and one that only a reload can help offers it', async ({ page }) => {
    // (a new version of the app has taken the worker's file away)
    await page.route(/ownRating.*\.js/, (r) => r.fulfill({ status: 404, body: '' }));
    await open(page, { ratingShown: 'sudokui' }, [...finished(Array(10).fill(1700)), ...finished([1700], [], { from: 10, day: '2026-12-02', worked: false })]);
    const dialog = await rating(page);
    await expect(dialog.locator('.own-rating-value')).toHaveText('about 1700');
    const again = dialog.getByRole('button', { name: 'Try again' });
    const told = dialog.locator('[role=status]').filter({ hasText: 'Not worked out this time.' });
    await expect(told).toBeVisible();
    // opening You was a try nobody asked for: no bar for that
    await expect(page.locator('.update-bar')).toHaveCount(0);
    const status = await told.elementHandle();
    await again.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.update-bar')).toContainText('Reload to continue');
    await expect(again).toBeVisible();
    await expect(dialog.locator('p:focus')).toHaveText('Puzzles still to be worked out: 1');
    // (the same place on the page, so a screen reader hears what comes into it)
    expect(await status!.evaluate((e) => e.isConnected && /Not worked out/.test(e.textContent!))).toBe(true);
  });

  test('a number that could not be worked out is there as soon as the engine answers for the next puzzle', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-25T10:00:00') });
    let broken = true;
    await page.route(/ownRating.*\.js/, (r) => (broken ? r.abort() : r.continue()));
    await open(page, { ratingShown: 'sudokui' }, finished(Array(9).fill(1700)));
    const won = await solveIt(page);
    await expect(won).toBeVisible();
    await expect(page.locator('.you-chip')).toHaveCount(0);
    broken = false;
    await page.goto(`/#p=..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..`);
    await expect(page.locator('.you-chip')).toBeVisible();
  });

  test('a finished puzzle that can’t count says why: a board that opened partly filled in, and a puzzle beyond the rating', async ({ page }) => {
    test.setTimeout(90_000);
    await page.clock.install({ time: new Date('2026-12-25T10:00:00') });
    await open(page, { ratingShown: 'sudokui' }, finished(Array(9).fill(1500)));
    const solution = gridToString(solve(parseGrid(WORKED)!)!);
    const begun = solution.slice(0, 2) + WORKED.slice(2);
    const cells = [...WORKED].map((sign, i) => ({ given: sign !== '.', value: Number(begun[i]) || 0, corner: 0, center: 0, excluded: 0, colors: [] }));
    // (Loki, one of the hardest there are)
    const beyond = '57....9..........8.1.........168..4......28.9..2.9416.....2.....6.9.82.4...41.6..';
    for (const [hash, puzzle, board, line] of [
      [`#s=${encodePosition(cells, false)}`, WORKED, begun, 'This game started with entries or pencil marks already in place, so it does not count toward your rating.'],
      [`#p=${beyond}`, beyond, beyond, 'This puzzle is beyond the sudokUI rating, so it does not count for your rating.']
    ]) {
      await page.goto('about:blank');
      await page.goto(`/${hash}`);
      // The previous game can already be visible while Loki is still
      // being rated. Wait for its givens, even on a busy CI worker.
      if (puzzle === beyond) {
        await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1')!).state.info?.puzzle), { timeout: 20_000 }).toBe(beyond);
      }
      await gameOnBoard(page, puzzle);
      await page.clock.fastForward('10:00');
      await enterFresh(page, board, 81);
      const won = page.locator('.victory[role=dialog]');
      await expect(won).toContainText(line, { timeout: 30_000 });
      await expect(won).not.toContainText('counts as');
      await page.keyboard.press('Escape');
      await guide(page);
      await expect(mine(page).locator('.your-rating-open')).toHaveText('9 of 10 puzzles');
      await page.keyboard.press('Escape');
    }
  });

  test('what is known only after the win screen opened is said once', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-25T10:00:00') });
    await open(page, { ratingShown: 'sudokui', hideRating: true });
    await page.evaluate(() => {
      const said = ((window as unknown as { said: string[] }).said = []) as string[];
      const last = new Map<Element, string>();
      new MutationObserver(() =>
        document.querySelectorAll('[role=dialog] [role=status]').forEach((e) => {
          const text = e.textContent!.trim();
          if (text && last.get(e) !== text) said.push(text);
          last.set(e, text);
        })
      ).observe(document.body, { subtree: true, childList: true, characterData: true });
    });
    // the engine is late by design: on a quick machine it would answer before the win screen is up
    await page.route('**/ownRatingWorker*', async (route) => {
      await page.locator('.victory').waitFor();
      await route.continue();
    });
    const won = await solveIt(page);
    await expect(won).toContainText('It counts as 1730 for your rating.');
    const said = () => page.evaluate(() => (window as unknown as { said: string[] }).said);
    // (heard a moment after it is seen)
    for (const what of [/counts as 1730/, /sudokUI 1730/]) await expect.poll(async () => (await said()).filter((text) => what.test(text)).length, `${what}`).toBeGreaterThan(0);
    for (const what of [/counts as 1730/, /sudokUI 1730/]) expect((await said()).filter((text) => what.test(text))).toHaveLength(1);
  });

  test('starting over asks first, takes the focus and gives it back; a copy brings back what was removed', async ({ page }) => {
    await open(page, { ratingShown: 'sudokui' }, finished([1500, 1600, 1550, 1200, 1400, 1000, 1650, 1580, 1560, 1100], [4]));
    await rating(page);
    const button = (name: string) => you(page).getByRole('button', { name, exact: true });
    await expect(you(page).locator('.own-rating-value')).toHaveText('about 1550');
    // a copy first, from the page the first one leads to
    await button('You').click();
    await you(page).locator('.you-foot').click();
    const [download] = await Promise.all([page.waitForEvent('download'), you(page).getByRole('button', { name: /^Save a copy/ }).click()]);
    const copy = readFileSync(await download.path(), 'utf8');
    expect(JSON.parse(copy).finished).toHaveLength(10);
    await button('You').click();
    await you(page).locator('button.you-rating').click();

    await button('Start over').click();
    await expect(button('Cancel')).toBeFocused();
    await expect(button('Cancel')).toHaveAccessibleDescription(/^This removes your rating/);
    await expect(you(page)).toContainText('Your other records stay.');
    await page.keyboard.press('Enter');
    await expect(button('Start over')).toBeFocused();
    await expect(button('Remove my rating')).toHaveCount(0);
    await page.keyboard.press('Enter');
    await button('Remove my rating').click();
    await expect(you(page).locator('.rating-copy-said')).toHaveText('Your rating starts over.');
    await expect(you(page).locator('.rating-copy-said')).toBeFocused();
    await expect(button('Start over')).toHaveCount(0);
    await expect(you(page).locator('.own-rating-value')).toHaveText('0 of 10');
    expect(await kept(page)).toBe(0);

    await button('You').click();
    await you(page).locator('.you-foot').click();
    for (const added of ['+10', '0']) {
      await you(page).locator('input[type=file]').setInputFiles({ name: 'copy.json', mimeType: 'application/json', buffer: Buffer.from(copy) });
      const row = you(page).locator('.you-gains tr', { hasText: 'Puzzles in rating history' });
      await expect(row.locator('td').nth(1)).toHaveText(added);
      if (added === '0') await expect(you(page)).toContainText('Everything in this copy is already here.');
      else await button('Bring it in').click();
      await button('Back up and restore').click();
      expect(await kept(page)).toBe(10);
    }
    await button('You').click();
    await expect(you(page).locator('.own-rating-value')).toHaveText('about 1550');
  });

  test('while the difficulty is hidden the prices of the puzzle on the board are not told', async ({ page }) => {
    await open(page, { ratingShown: 'sudokui', hideRating: true }, finished([1500, 1600, 1550, 1200, 1400, 1510, 1520, 1000, 1100, 1150]));
    await page.locator('.menu-row button').filter({ hasText: 'Learn' }).click();
    await page.locator('.hub-tabs button').last().click();
    await page.locator('.learn-tabs [role=tab]').last().click();
    await expect(mine(page).locator('.your-rating-open')).toHaveText('Knight · about 1500');
    await expect(mine(page).locator('summary, .help-prices')).toHaveCount(0);
  });
});

for (const lang of ['en', 'nb', 'es', 'de', 'fr'])
  test(`every title can be read whole on a phone at 200% (${lang})`, async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-25T18:00:00') });
    await page.setViewportSize({ width: 390, height: 844 });
    // a rating of 2550: the longest name is the title held, and then the one just reached
    await open(page, { ratingShown: 'sudokui', lang, langNewsSeen: true }, finished([2550, 2550, 2550, 2550, 2550, 2550, 2550, 2550, 2550]));
    await solveIt(page);
    await page.setViewportSize({ width: 160, height: 640 });
    await expect(page.locator('.new-title')).toBeVisible();
    for (const width of [160, 195]) {
      await page.setViewportSize({ width, height: 640 });
      expect(await cut(page, '.new-title'), `${width}`).toEqual([]);
    }
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 390, height: 844 });
    await rating(page);
    for (const width of [160, 195, 240, 280, 320]) {
      await page.setViewportSize({ width, height: 640 });
      await expect(you(page).locator('.titles li')).toHaveCount(9);
      expect(await cut(page, '.titles strong, .titles small, .your-title'), `${width}`).toEqual([]);
      expect(await page.locator('.titles').evaluate((e) => [e, ...e.querySelectorAll('strong, small')].some((x) => x.scrollWidth > x.clientWidth + 1 || !x.clientWidth)), `${width}`).toBe(false);
    }
  });

test.describe('on a phone', () => {
  // (whose scroll bar takes no room, where a computer's takes some on both sides of Learn)
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true });
  for (const lang of ['en', 'nb', 'es', 'de', 'fr'])
    for (const width of [320, 160])
      test(`in the guide it keeps inside a phone ${width} px wide, no word cut (${lang})`, async ({ page }) => {
        // (2550: the longest name)
        await open(page, { ratingShown: 'sudokui', lang, langNewsSeen: true }, finished([2550, 2550, 2550, 2550, 2550, 2550, 2550, 1000, 1650, 1700], [8]));
        await guide(page);
        await mine(page).locator('summary').click();
        await expect(mine(page).locator('.help-prices')).toBeVisible();
        await page.setViewportSize({ width, height: 640 });
        const over = (selector: string) => page.locator(selector).first().evaluate((e) => e.scrollWidth - e.clientWidth);
        for (const selector of ['.puzzle-ratings', '.your-rating', '.your-rating-open', '.help-prices']) expect(await over(selector), selector).toBeLessThanOrEqual(1);
        expect(await cut(page, '.your-rating-open, .your-rating summary, .help-prices')).toEqual([]);
      });
});

test('the daily or a linked puzzle arriving while Steps is open starts with no help', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-26T11:00:00') });
  await open(page, { confirmAssist: true, ratingShown: 'sudokui' });
  const fresh = async () => page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('sudokui-game-v1')!).state;
    return { puzzle: state.info.puzzle, assisted: state.assisted, untimed: state.untimed };
  });
  for (const target of ['#daily', '#p=..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..']) {
    const before = await fresh();
    await page.getByRole('button', { name: 'Steps', exact: true }).click();
    await page.getByRole('button', { name: 'View steps' }).click();
    await expect(page.locator('.path-list')).toBeVisible();
    await page.goto(page.url().split('#')[0] + target);
    await expect.poll(async () => (await fresh()).puzzle).not.toBe(before.puzzle);
    await expect(page.locator('.path-list')).toHaveCount(0);
    await gameOnBoard(page);
    expect(await fresh()).toMatchObject({ assisted: false, untimed: false });
  }
});

test('a saved board with no room for its rating warns before the page closes', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-26T11:00:00') });
  await open(page, { ratingShown: 'sudokui' });
  await page.evaluate(key => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, text) {
      if (name === key) throw new DOMException('Full', 'QuotaExceededError');
      original.call(this, name, text);
    };
  }, RATING);
  const won = await solveIt(page);
  await expect(won).toContainText('Some progress could not be saved.');
  await expect(won).not.toContainText('Could not save this game.');
  expect(await kept(page)).toBe(0);
});

test('a solve the browser had no room for is in the history once the board can be saved again, after a reload too', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-26T11:00:00') });
  await open(page, { ratingShown: 'sudokui' }, finished([1500, 1600, 1550, 1500, 1200, 1100, 1000, 1150, 1250]));
  await page.evaluate(() => {
    const set = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, text) {
      if ((window as any).full && name.startsWith('sudokui-')) throw new DOMException('Full', 'QuotaExceededError');
      set.call(this, name, text);
    };
    (window as any).full = true;
  });
  await page.clock.fastForward('10:00');
  await enterFresh(page, WORKED, 81);
  const won = page.locator('.victory[role=dialog]');
  await expect(won).toContainText('It counts as 1730 for your rating.');
  await expect(won).toContainText('Some progress could not be saved.');
  expect(await kept(page)).toBe(9);
  await page.evaluate(() => ((window as any).full = false));
  await won.getByRole('button', { name: 'Close' }).first().click();
  await page.locator('svg.board').click();
  await expect.poll(() => kept(page)).toBe(10);
  await page.reload();
  await gameOnBoard(page);
  expect(await kept(page)).toBe(10);
});

test('personal progress alongside HoDoKu uses sudokUI and a two-day solve earns full credit', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-25T10:00:00') });
  await open(page, { ratingShown: 'hodoku' }, finished([1500, 1600, 1550, 1500, 1200, 1100, 1000, 1150, 1250]));
  const toggle = await settings(page);
  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await done(page);
  await expect(page.locator('.topbar .score-btn strong')).toHaveText('862');
  await guide(page);
  await expect(mine(page)).toContainText('Your sudokUI rating');
  await expect(mine(page).locator('.your-rating-open')).toHaveText('9 of 10 puzzles');
  await page.keyboard.press('Escape');
  await page.clock.fastForward(48 * 60 * 60 * 1000);
  await solveBoard(page);
  const won = page.locator('.victory[role=dialog]');
  await expect(won).toContainText('Your sudokUI rating · It counts as 1730 for your rating. Your rating is here: about 1500.');
  await expect(won).toContainText('Your first title: Knight');
  expect(await kept(page)).toBe(10);
  await won.getByRole('button', { name: 'Close' }).first().click();
  // the title in the bar, and no number of another scale beside HoDoKu's
  await expect(page.locator('.you-chip')).toHaveText('Knight');
  await expect(page.locator('.you-chip')).toHaveAccessibleName('You: Knight');
  await rating(page);
  await expect(you(page)).toContainText('Every number here is on sudokUI’s scale.');
  await page.keyboard.press('Escape');
  await expect(you(page)).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await settings(page);
  await toggle.click();
  await done(page);
  await guide(page);
  await page.locator('.rating-option[data-system=sudokui]').click();
  await expect(page.locator('.topbar .score-btn strong')).toHaveText('1730');
  await expect(mine(page)).toHaveCount(0);
  expect(await kept(page)).toBe(10);
});
