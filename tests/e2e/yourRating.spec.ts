/**
 * The player's own rating as a player meets it (docs/sudokui-rating-app.md,
 * section 3): it comes with sudokUI's rating, can be switched off beside it,
 * stands in the guide and in the record and nowhere else, tells on the win
 * screen what a puzzle counted as, and can be copied out, removed and
 * brought back. With HoDoKu's rating chosen nothing of it is shown or kept.
 */
import { readFileSync } from 'node:fs';
import { test, expect, Page } from '@playwright/test';
import { parseGrid, gridToString } from '../../src/engine/board';
import { solve } from '../../src/engine/bruteForce';
import { lineText, type Line } from '../../src/personalRating/history';
import { report } from '../../src/sudokuiRating';
import { gameOnBoard } from './ready';

const WORKED = '..6.....3.5.4...7..7.2...61.3.81.6..5.......7..8.59.4.12...4.8..4...8.3.6.....1..';
const KEY = 'sudokui-rating-v1';

/** as many finished puzzles as there are ratings, solved alone or not: this many days ago, the last one today */
function finished(ratings: number[], helped: number[] = []): string[] {
  const { fixedForm, parts } = report(WORKED);
  const work = parts!.digits + parts!.simple + parts!.hard;
  return ratings.map((rating, i) => {
    // the same puzzle's text with two digits changed places, then its work made to fit the number
    const [a, b] = [1 + (i % 9), 1 + ((i + 1 + Math.floor(i / 9)) % 9)].map(String);
    const puzzle = [...fixedForm!].map((c) => (c === a ? b : c === b ? a : c)).join('');
    const share = (100_000 * (2 ** (rating / 500) - 1)) / work;
    const line: Line = {
      id: i.toString(36).padStart(8, '0'),
      puzzle,
      day: '2026-12-01',
      no: i + 1,
      alone: !helped.includes(i),
      ...(helped.includes(i) ? { help: { digits: 0, simple: 0, hard: 1, marks: false, checks: 0, shown: false } } : {}),
      parts: { ...parts!, digits: Math.round(parts!.digits * share), simple: Math.round(parts!.simple * share), hard: Math.round(parts!.hard * share) }
    };
    return lineText(line);
  });
}

async function open(page: Page, settings: Record<string, unknown> = {}, lines: string[] = []) {
  await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  await page.addInitScript(
    ([state, kept, key]) => {
      localStorage.setItem('sudokui-welcomed', '1');
      if (!localStorage.getItem('sudokui-settings-v1')) localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state, version: 3 }));
      if (!localStorage.getItem(key as string) && (kept as string[]).length) localStorage.setItem(key as string, JSON.stringify({ state: { engine: '1.0', lines: kept, notes: {} }, version: 1 }));
    },
    [settings, lines, KEY] as const
  );
  await page.goto(`/#p=${WORKED}`);
  await gameOnBoard(page, WORKED);
}

const mine = (page: Page) => page.locator('.your-rating');
const guide = (page: Page) => page.locator('.topbar .score-btn').click();
const kept = (page: Page) => page.evaluate((key) => (JSON.parse(localStorage.getItem(key) ?? '{"state":{"lines":[]}}').state.lines as string[]).length, KEY);

/** solves the puzzle ten minutes after it was opened: faster than anyone reads it does not count */
async function solveIt(page: Page) {
  await page.clock.fastForward('10:00');
  const solution = gridToString(solve(parseGrid(WORKED)!)!);
  const box = (await page.locator('svg.board').boundingBox())!;
  const size = box.width / 9;
  for (let cell = 0; cell < 81; cell++) {
    if (WORKED[cell] !== '.') continue;
    await page.mouse.click(box.x + ((cell % 9) + 0.5) * size, box.y + (Math.floor(cell / 9) + 0.5) * size);
    await page.keyboard.press(`Digit${solution[cell]}`);
  }
  const won = page.locator('.victory[role=dialog]');
  await expect(won).toBeVisible();
  return won;
}

/** the switch in Settings, Playing, right under the choice it depends on */
async function settings(page: Page) {
  await page.locator('.topbar .gear').click();
  await page.locator('[data-section="playing"]').click();
  return page.getByRole('switch', { name: 'Personal rating' });
}
const done = (page: Page) => page.locator('.pref-done').click();

test.describe('without a service worker', () => {
  test.use({ serviceWorkers: 'block' });

  test('it comes with sudokUI’s rating, on, and goes with its switch or with HoDoKu’s; what is kept stays', async ({ page }) => {
    await open(page);
    const toggle = await settings(page);
    await expect(toggle).toBeDisabled();
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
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
    await expect(mine(page)).toContainText('5 puzzles to go');
    await page.keyboard.press('Escape');
    // nowhere in the bar
    await expect(page.locator('.topbar')).not.toContainText('to go');

    await settings(page);
    await toggle.click();
    await done(page);
    await guide(page);
    await expect(page.locator('.current-rating')).toBeVisible();
    await expect(mine(page)).toHaveCount(0);
    expect(await kept(page)).toBe(0);
  });

  test('a puzzle solved alone counts as its rating; the fifth brings the number', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-25T10:00:00') });
    await open(page, { ratingShown: 'sudokui' }, finished([1500, 1600, 1550, 1200]));
    await guide(page);
    await expect(mine(page)).toContainText('1 puzzle to go');
    await page.keyboard.press('Escape');
    const won = await solveIt(page);
    await expect(won).toContainText('It counts as 1730 for your rating. Your rating is here: about 1550.');
    await expect(won).toContainText('Your first title: Knight');
    expect(await kept(page)).toBe(5);
    await page.reload();
    await won.getByRole('button', { name: 'Close' }).first().click();
    await guide(page);
    await expect(mine(page).locator('.own-rating-value')).toHaveText('about 1550');
    await mine(page).getByText('Your best five').click();
    await expect(mine(page).locator('.best-five')).toContainText('1730 · 1600 · 1550 · 1500 · 1200');
    await page.keyboard.press('Escape');
    // and in the record, where the solves by level are
    await page.locator('.menu-row button').filter({ hasText: 'Learn' }).click();
    await page.locator('.hub-tabs button').first().click();
    await expect(page.locator('.practice-record')).toBeVisible();
    await expect(mine(page).locator('.own-rating-value')).toHaveText('about 1550');
  });

  test('a title stands with the number, all nine are a tap away, and the solve that reaches a new one says so once', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-25T10:00:00') });
    await open(page, { ratingShown: 'sudokui' }, finished([1300, 1560, 1570, 1570, 1400, 1500, 1520, 1100, 1450, 1570]));
    await guide(page);
    await expect(mine(page).locator('.own-rating-line')).toHaveText('Knightabout 1550');
    await expect(mine(page)).toContainText('50 points to Tactician');
    await mine(page).getByText('The nine titles').click();
    const nine = mine(page).getByRole('listitem');
    await expect(nine).toHaveCount(9);
    await expect(mine(page).locator('[aria-current]')).toHaveText('4 Knightfrom 1400');
    await expect(nine.last()).toHaveText('9 Grandmasterfrom 2500');
    // three by three, as a sudoku box is, where there is room for it
    const at = await nine.evaluateAll((all) => all.map((e) => e.getBoundingClientRect()).map(({ x, y }) => [Math.round(x), Math.round(y)]));
    expect(new Set(at.map(([x]) => x)).size).toBe(3);
    await page.setViewportSize({ width: 360, height: 740 });
    await expect.poll(() => nine.evaluateAll((all) => new Set(all.map((e) => Math.round(e.getBoundingClientRect().x))).size)).toBe(1);
    await page.keyboard.press('Escape');
    const won = await solveIt(page);
    await expect(won.locator('.new-title')).toHaveText('New title: Tactician');
    await expect(won).toHaveAccessibleDescription(/It counts as 1730 for your rating\. New title: Tactician$/);
    await page.reload();
    await expect(won).toBeVisible();
    await expect(won.locator('.new-title')).toHaveCount(0);
    await won.getByRole('button', { name: 'Close' }).first().click();
    await guide(page);
    await expect(mine(page).locator('.own-rating-line')).toHaveText('Tacticianabout 1600');
  });

  for (const [name, reducedMotion, celebrate, moves] of [
    ['draws itself', 'no-preference', true, true],
    ['stands still where less motion is asked for', 'reduce', true, false],
    ['stands still where nothing is to be celebrated', 'no-preference', false, false]
  ] as const)
    test(`a new title ${name}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      await page.clock.install({ time: new Date('2026-12-25T10:00:00') });
      await open(page, { ratingShown: 'sudokui', celebrate }, finished([1500, 1600, 1550, 1200]));
      const won = await solveIt(page);
      await expect(won.locator('.new-title')).toBeVisible();
      expect(await won.locator('.new-title').evaluate((e) => getComputedStyle(e).animationName !== 'none')).toBe(moves);
    });

  test('help lowers what the puzzle counts as, and the win screen says so', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-25T10:00:00') });
    await open(page, { ratingShown: 'sudokui', confirmAssist: false });
    await page.getByRole('button', { name: 'Check', exact: true }).first().click();
    const won = await solveIt(page);
    await expect(won).toContainText('With the help you had, it counts as 1720 for your rating.');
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
    await mine(page).getByText('How your rating works').click();
    await expect(mine(page).locator('.help-prices')).toContainText('A harder step480Candidates filled in for you100Check10');
    await page.keyboard.press('Escape');
    const won = await solveIt(page);
    await expect(won).toContainText('You had help with this puzzle earlier, so it counts as 1720 for your rating.');
  });

  test('the prices are for the next help: pencil marks are paid for once', async ({ page }) => {
    await open(page, { ratingShown: 'sudokui', confirmAssist: false, autoOffPromptDone: true });
    await page.getByRole('button', { name: /Auto candidates/ }).first().click();
    await guide(page);
    await mine(page).getByText('How your rating works').click();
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
    const said = await page.evaluate(() => (window as unknown as { said: string[] }).said);
    for (const what of [/counts as 1730/, /sudokUI 1730/]) expect(said.filter((text) => what.test(text))).toHaveLength(1);
  });

  test('each question takes the focus and gives it back', async ({ page }) => {
    await open(page, { ratingShown: 'sudokui' }, finished([1500, 1600, 1550, 1200, 1400]));
    await guide(page);
    await mine(page).getByText('How your rating works').click();
    const button = (name: string) => mine(page).getByRole('button', { name, exact: true });
    const [download] = await Promise.all([page.waitForEvent('download'), button('Save a copy').click()]);
    const copy = Buffer.from(readFileSync(await download.path(), 'utf8'));

    await button('Start over').click();
    await expect(button('Cancel')).toBeFocused();
    await expect(button('Cancel')).toHaveAccessibleDescription(/^This removes your rating/);
    await page.keyboard.press('Enter');
    await expect(button('Start over')).toBeFocused();
    await expect(button('Remove my rating')).toHaveCount(0);
    await page.keyboard.press('Enter');
    await button('Remove my rating').click();
    await expect(button('Bring in a copy')).toBeFocused();

    for (const answer of ['Cancel', 'Bring it in']) {
      await mine(page).locator('input[type=file]').setInputFiles({ name: 'copy.json', mimeType: 'application/json', buffer: copy });
      await expect(button('Cancel')).toBeFocused();
      await expect(button('Cancel')).toHaveAccessibleDescription(/^Finished puzzles in the copy: 5/);
      await button(answer).click();
      await expect(button('Bring in a copy')).toBeFocused();
    }
    await expect(mine(page).locator('.own-rating-value')).toHaveText('about 1500');
  });

  test('a copy brings back what was removed; a file that is something else changes nothing', async ({ page }) => {
    await open(page, { ratingShown: 'sudokui' }, finished([1500, 1600, 1550, 1200, 1400, 1000, 1650], [4]));
    await guide(page);
    await expect(mine(page).locator('.own-rating-value')).toHaveText('about 1550');
    await mine(page).getByText('How your rating works').click();
    // what help takes is told of this puzzle, all of it at once
    await expect(mine(page).locator('.help-prices')).toContainText('A harder step480');
    const [download] = await Promise.all([page.waitForEvent('download'), mine(page).getByRole('button', { name: 'Save a copy' }).click()]);
    expect(download.suggestedFilename()).toMatch(/^sudokui-rating-\d{4}-\d\d-\d\d\.json$/);
    const copy = readFileSync(await download.path(), 'utf8');
    expect(JSON.parse(copy).finished).toHaveLength(7);

    await mine(page).getByRole('button', { name: 'Start over' }).click();
    await expect(mine(page)).toContainText('Your other records stay.');
    await mine(page).getByRole('button', { name: 'Remove my rating' }).click();
    await expect(mine(page)).toContainText('5 puzzles to go');
    await expect(mine(page).getByRole('status')).toHaveText('Your rating starts over.');
    expect(await kept(page)).toBe(0);

    const file = mine(page).locator('input[type=file]');
    await file.setInputFiles({ name: 'other.json', mimeType: 'application/json', buffer: Buffer.from('{"kind":"shopping"}') });
    await expect(mine(page).getByRole('status')).toHaveText('This file is not a copy of a rating history.');
    await file.setInputFiles({ name: 'cut.json', mimeType: 'application/json', buffer: Buffer.from(copy.replace('alone', 'alike')) });
    await expect(mine(page).getByRole('status')).toHaveText('This copy is damaged, so nothing was brought in.');
    expect(await kept(page)).toBe(0);

    for (const news of [7, 0]) {
      await file.setInputFiles({ name: 'copy.json', mimeType: 'application/json', buffer: Buffer.from(copy) });
      await expect(mine(page)).toContainText(`Finished puzzles in the copy: 7. New here: ${news}.`);
      await mine(page).getByRole('button', { name: 'Bring it in' }).click();
      await expect(mine(page).locator('.own-rating-value')).toHaveText('about 1550');
      expect(await kept(page)).toBe(7);
    }
  });

  test('while the difficulty is hidden the prices of the puzzle on the board are not told', async ({ page }) => {
    await open(page, { ratingShown: 'sudokui', hideRating: true }, finished([1500, 1600, 1550, 1200, 1400]));
    await page.locator('.menu-row button').filter({ hasText: 'Learn' }).click();
    await page.locator('.hub-tabs button').last().click();
    await page.locator('.learn-tabs [role=tab]').last().click();
    await expect(mine(page).locator('.own-rating-value')).toHaveText('about 1500');
    await mine(page).getByText('How your rating works').click();
    await expect(mine(page)).toContainText('Help takes the work it saved you');
    await expect(mine(page).locator('.help-prices')).toHaveCount(0);
  });
});

/** the words that are cut in the middle where they stand: a new line begins inside them, and no soft hyphen is there */
const cut = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((all) =>
    all.flatMap((e) => {
      const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      const out: string[] = [];
      for (let node = walk.nextNode(); node; node = walk.nextNode()) {
        const text = node.nodeValue!;
        const top = (i: number) => {
          const range = document.createRange();
          range.setStart(node!, i);
          range.setEnd(node!, i + 1);
          // (the first letter of a line has the end of the line before as a place too)
          return [...range.getClientRects()].pop()?.top ?? 0;
        };
        for (let i = 1; i < text.length; i++) if (/[\p{L}\d]{2}/u.test(text.slice(i - 1, i + 1)) && top(i) > top(i - 1) + 5) out.push(`${text.slice(0, i)}/${text.slice(i)}`);
      }
      return out;
    })
  );

for (const lang of ['en', 'nb', 'es', 'de', 'fr'])
  test(`every title can be read whole on a phone at 200% (${lang})`, async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-25T18:00:00') });
    await page.setViewportSize({ width: 390, height: 844 });
    // a rating of 2550: the longest name is the title held, and then the one just reached
    await open(page, { ratingShown: 'sudokui', lang, langNewsSeen: true }, finished([2550, 2550, 2550, 2550]));
    await solveIt(page);
    await page.setViewportSize({ width: 160, height: 640 });
    await expect(page.locator('.new-title')).toBeVisible();
    for (const width of [160, 195]) {
      await page.setViewportSize({ width, height: 640 });
      expect(await cut(page, '.new-title'), `${width}`).toEqual([]);
    }
    await page.keyboard.press('Escape');
    await page.setViewportSize({ width: 390, height: 844 });
    await guide(page);
    await mine(page).locator('summary').first().click();
    for (const width of [160, 195, 240, 280, 320]) {
      await page.setViewportSize({ width, height: 640 });
      await expect(mine(page).locator('.titles li')).toHaveCount(9);
      expect(await cut(page, '.titles strong, .titles small, .your-title'), `${width}`).toEqual([]);
      expect(await page.locator('.titles').evaluate((e) => [e, ...e.querySelectorAll('strong, small')].some((x) => x.scrollWidth > x.clientWidth + 1 || !x.clientWidth)), `${width}`).toBe(false);
    }
  });

for (const lang of ['en', 'nb', 'es', 'de', 'fr'])
  test(`it keeps inside the narrowest phones (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, { ratingShown: 'sudokui', lang, langNewsSeen: true }, finished([1500, 1600, 1550, 1200, 1400, 1000, 1650, 1700], [4, 6]));
    await guide(page);
    await expect(mine(page).locator('summary')).toHaveCount(3);
    for (const more of await mine(page).locator('summary').all()) await more.click();
    await mine(page).locator('.rating-copy button').last().click();
    await expect(mine(page).locator('.rating-copy-ask')).toBeVisible();
    const over = (selector: string) => page.locator(selector).first().evaluate((e) => e.scrollWidth - e.clientWidth);
    for (const selector of ['.learn-dialog', '.your-rating', '.titles', '.best-five', '.help-prices', '.rating-copy']) expect(await over(selector), selector).toBeLessThanOrEqual(1);
  });
