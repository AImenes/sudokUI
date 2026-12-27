/**
 * A daily, and a door of the advent calendar, keeps its help
 * (src/state/gameStore.ts, keepHelp; tests/helpedDaily.test.ts holds the
 * rule itself), as the player meets it: Restart's question says so, the
 * solve after it is offered and sent by nothing, with the automatic switch
 * on, and the win screen says why, kindly, with no word of a restart; New
 * and then the daily again says it once, under the board's own notice; and
 * a tab that comes back to a daily another tab helped has it too, without
 * writing over what that tab kept of the other days.
 */
import { test, expect, Page } from '@playwright/test';
import { parseGrid, gridToString } from '../../src/engine/board';
import { solve } from '../../src/engine/bruteForce';
import { gameOnBoard } from './ready';
import { readFileSync } from 'node:fs';
import { localDateKey } from '../../src/content/dailies';
import { encodePosition } from '../../src/state/positionCode';
import type { Daily } from '../../src/content/dailies';

const dailies: Daily[] = JSON.parse(new TextDecoder().decode(readFileSync('src/content/dailies.json')));
const today = localDateKey();
const daily = dailies.find((d) => d.date === today)!;
const no = dailies.indexOf(daily) + 1;

const TOLD = 'You have used help on this daily, so its time stays out of everyone’s times';

/** a save as it stands; nothing while the page is between two documents (it reloads as it takes the play back) */
const state = (page: Page, key: string) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}').state ?? {}, key).catch(() => ({}) as any);
const game = (page: Page) => state(page, 'sudokui-game-v1');
const kept = (page: Page) => state(page, 'sudokui-daily-v1');

/** the page at an address with a daily's game on it, every time sent written down */
async function open(page: Page, path: string, settings: Record<string, unknown> = {}) {
  const sent: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('/api/daily/')) sent.push(r.url());
  });
  await page.addInitScript((settings) => {
    localStorage.setItem('sudokui-welcomed', '1');
    if (Object.keys(settings).length && !localStorage.getItem('sudokui-settings-v1')) localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: settings, version: 0 }));
  }, settings);
  await page.goto(path);
  await gameOnBoard(page);
  return sent;
}
const onDaily = (page: Page) => expect.poll(async () => (await game(page)).info?.dailyKey ?? null).toBe(today);

async function hint(page: Page) {
  await page.getByRole('button', { name: 'Hint', exact: true }).first().click();
  await page.getByRole('button', { name: 'Use Hint' }).click();
  await expect.poll(async () => (await game(page)).assisted).toBe(true);
}
async function solveBoard(page: Page) {
  const { info, cells } = (await game(page)) as { info: { puzzle: string }; cells: { value: number }[] };
  const solution = gridToString(solve(parseGrid(info.puzzle)!)!);
  // (a phone has scrolled down to the menu row for Restart)
  await page.locator('svg.board').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const box = (await page.locator('svg.board').boundingBox())!;
  const size = box.width / 9;
  for (const [cell, c] of cells.entries()) {
    if (c.value) continue;
    await page.mouse.click(box.x + ((cell % 9) + 0.5) * size, box.y + (Math.floor(cell / 9) + 0.5) * size);
    await page.keyboard.press(`Digit${solution[cell]}`);
  }
}
const won = (page: Page) => page.getByRole('dialog', { name: 'Puzzle solved' });

test.describe('a daily keeps its help', () => {
  test.use({ viewport: { width: 1280, height: 900 } });
  test.beforeAll(() => expect(daily, `a published daily for ${today}`).toBeTruthy());

  /** the page goes behind another window or tab, or comes back */
  const shown = (page: Page, visible: boolean) =>
    page.evaluate((v) => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (v ? 'visible' : 'hidden') });
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => !v });
      document.dispatchEvent(new Event('visibilitychange'));
    }, visible);
  const scan = (page: Page) => page.getByRole('dialog', { name: "What's in this position?" });
  /** a click on the first cell still empty; answers its digit. A game with an entry pauses as the page goes away */
  const firstOpen = async (page: Page): Promise<string> => {
    const { info, cells } = await game(page);
    const cell = cells.findIndex((c: { value: number }) => !c.value);
    const box = (await page.locator('svg.board').boundingBox())!;
    await page.mouse.click(box.x + ((cell % 9) + 0.5) * (box.width / 9), box.y + (Math.floor(cell / 9) + 0.5) * (box.width / 9));
    return info.solution[cell];
  };

  // Scan waits behind the pause card. A game that takes the board there
  // must not get it, nor the help it counts as.
  for (const way of ['Back to it', 'Today’s daily', 'a link'] as const) {
    test(`Scan waiting behind the pause card goes with its game: ${way}`, async ({ page }) => {
      const other = '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79';
      if (way === 'Back to it') {
        // the daily under way goes aside for a friend's puzzle
        await open(page, `/daily/${today}`);
        await onDaily(page);
        await page.keyboard.press(`Digit${await firstOpen(page)}`);
        await page.goto(`/p/${other}`);
        await gameOnBoard(page, other);
      } else await open(page, way === 'a link' ? `/#p=${other}` : `/daily/${dailies[no - 3].date}`);
      await page.keyboard.press(`Digit${await firstOpen(page)}`);
      await page.getByRole('button', { name: 'Scan', exact: true }).click();
      await page.getByRole('button', { name: 'Use Scan' }).click();
      await expect(scan(page).locator('.path-list')).toBeVisible();
      await shown(page, false);
      await shown(page, true);
      await expect(page.locator('.pause-card')).toBeVisible();
      await expect(scan(page)).toHaveCount(0);
      if (way === 'a link') await page.evaluate((d) => (location.hash = `#daily=${d}`), today);
      else if (way === 'Back to it') await page.getByRole('button', { name: way }).click();
      else await page.locator('.past-daily a').click();
      await onDaily(page);
      // what Scan would do, it does within a frame or two
      await page.waitForTimeout(300);
      await expect(scan(page)).toHaveCount(0);
      expect((await game(page)).assisted).toBe(false);
      expect((await kept(page)).helped?.[no]).toBeUndefined();
    });
  }

  test('a friend’s position of the same puzzle is another game: Scan open on it does not come back over the player’s own', async ({ page }) => {
    const puzzle = '53..7....6..195....98....6.8...6...34..8.3..17...2...6.6....28....419..5....8..79';
    await open(page, `/p/${puzzle}`);
    await page.keyboard.press(`Digit${await firstOpen(page)}`);
    await expect.poll(async () => (await game(page)).cells.filter((c: { value: number }) => c.value).length).toBe(31);
    const own = await game(page);
    // the friend is one digit further on
    const cell = own.cells.findLastIndex((c: { value: number }) => !c.value);
    const cells = own.cells.map((c: object, i: number) => (i === cell ? { ...c, value: Number(own.info.solution[cell]) } : c));
    await page.evaluate((code) => (location.hash = `#s=${code}`), encodePosition(cells, false));
    await expect.poll(async () => (await game(page)).info.fromPosition).toBe(true);
    await page.keyboard.press(`Digit${await firstOpen(page)}`);
    await page.getByRole('button', { name: 'Scan', exact: true }).click();
    await page.getByRole('button', { name: 'Use Scan' }).click();
    await expect(scan(page).locator('.path-list')).toBeVisible();
    await shown(page, false);
    await shown(page, true);
    await page.getByRole('button', { name: 'Back to it' }).click();
    await expect.poll(async () => (await game(page)).info.fromPosition ?? false).toBe(false);
    await page.waitForTimeout(300);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect((await game(page)).assisted).toBe(false);
  });

  for (const way of ['Today’s daily', 'Restart'] as const)
    test(`the guide’s question on a paused game goes with it: ${way}`, async ({ page }) => {
      await open(page, `/daily/${dailies[no - 3].date}`);
      await page.keyboard.press(`Digit${await firstOpen(page)}`);
      await page.getByRole('button', { name: 'Pause game' }).click();
      await page.locator('.topbar .score-btn').click();
      await page.locator('.rating-reading button').click();
      await page.getByRole('tab', { name: 'Techniques' }).click();
      const technique = page.locator('#learn-NAKED_SINGLE');
      await technique.locator('summary').press('Enter');
      await technique.getByRole('button', { name: 'Is it on my board?' }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      if (way === 'Restart') {
        await page.locator('.menu-row button', { hasText: 'Restart' }).click();
        await page.locator('.restart-dialog').getByRole('button', { name: 'Restart', exact: true }).click();
      } else {
        await page.locator('.past-daily a').click();
        await onDaily(page);
      }
      await expect(page.locator('.pause-card')).toHaveCount(0);
      await page.waitForTimeout(300);
      // neither the question nor, as after Cancel, Learn
      await expect(page.getByRole('dialog')).toHaveCount(0);
      expect((await game(page)).assisted).toBe(false);
    });

  test('putting the past daily’s note away behind the pause card keeps Scan, which is still of the same game', async ({ page }) => {
    await open(page, `/daily/${dailies[no - 3].date}`);
    await page.keyboard.press(`Digit${await firstOpen(page)}`);
    await page.getByRole('button', { name: 'Scan', exact: true }).click();
    await page.getByRole('button', { name: 'Use Scan' }).click();
    await expect(scan(page).locator('.path-list')).toBeVisible();
    await shown(page, false);
    await shown(page, true);
    await expect(scan(page)).toHaveCount(0);
    await page.locator('.past-daily button').click();
    await expect(page.locator('.past-daily')).toHaveCount(0);
    await page.locator('.pause-card').getByRole('button', { name: /Resume/ }).click();
    await expect(scan(page).locator('.path-list')).toBeVisible();
  });

  test('Scan comes back after a pause with what was typed in it, and asks about pencil marks only when play goes on', async ({ page }) => {
    await open(page, `/daily/${today}`);
    await onDaily(page);
    // a mark of the player's own, so Scan must ask how to read them
    await firstOpen(page);
    await page.keyboard.press('KeyC');
    await page.keyboard.press('Digit1');
    await page.getByRole('button', { name: 'Scan', exact: true }).click();
    await page.getByRole('button', { name: 'Use Scan' }).click();
    const answers = scan(page).locator('.dialog-note');
    await expect(answers).toContainText('only you know which');
    await shown(page, false);
    await shown(page, true);
    await expect(scan(page)).toHaveCount(0);
    expect((await game(page)).assisted).toBe(false);
    await page.locator('.pause-card').getByRole('button', { name: /Resume/ }).click();
    await expect(answers).toContainText('only you know which');
    expect((await game(page)).assisted).toBe(false);
    await scan(page).locator('button').filter({ hasText: 'They are partial notes' }).click();
    const typed = page.getByRole('searchbox', { name: 'Technique to look for' });
    await typed.fill('Single');
    await expect.poll(async () => (await game(page)).assisted).toBe(true);
    await shown(page, false);
    await shown(page, true);
    await expect(scan(page)).toHaveCount(0);
    await page.locator('.pause-card').getByRole('button', { name: /Resume/ }).click();
    await expect(typed).toHaveValue('Single');
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Scan', exact: true }).click();
    await expect(typed).toHaveValue('');
  });

  test('the guide’s Scan waits for a paused daily, asks first, and goes back to its card when cancelled', async ({ page }) => {
    await open(page, `/daily/${today}`);
    await onDaily(page);
    const technique = page.locator('#learn-NAKED_SINGLE');
    const find = technique.getByRole('button', { name: 'Is it on my board?' });
    const openTechnique = async () => {
      await page.locator('.topbar .score-btn').click();
      await page.locator('.rating-reading button').click();
      await page.getByRole('tab', { name: 'Techniques' }).click();
      await technique.locator('summary').press('Enter');
      await expect(technique).toHaveAttribute('open', '');
    };

    // on a paused game nothing is asked or shown until play goes on
    await page.getByRole('button', { name: 'Pause game' }).click();
    await openTechnique();
    await find.click();
    const question = page.getByRole('dialog', { name: 'Use Scan?' });
    await expect(page.locator('.pause-card')).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Learn' })).toHaveCount(0);
    await expect(question).toHaveCount(0);
    await expect(scan(page)).toHaveCount(0);
    await page.locator('.topbar').getByRole('button', { name: 'Resume game' }).click();
    await question.getByRole('button', { name: 'Cancel' }).click();

    // Cancel goes back to the card, still open
    await expect(technique).toHaveAttribute('open', '');
    await expect(technique.locator('summary')).toBeInViewport();
    expect((await game(page)).assisted).toBe(false);
    expect((await kept(page)).helped?.[no]).toBeUndefined();
    await find.click();
    await question.getByRole('button', { name: 'Cancel' }).click();
    await expect(technique).toHaveAttribute('open', '');
    await page.keyboard.press('Escape');
    await expect(technique).toHaveCount(0);

    // A cancelled search in Learn must not filter the regular Scan button.
    await page.getByRole('button', { name: 'Scan', exact: true }).click();
    await question.getByRole('button', { name: 'Use Scan' }).click();
    await expect(page.getByRole('searchbox', { name: 'Technique to look for' })).toHaveValue('');
    await expect.poll(async () => (await kept(page)).helped?.[no]).toBe('used');
  });

  test('a hint, then Restart, then a clean solve: said before it starts again, sent by nothing, and explained at the end', async ({ page }) => {
    test.setTimeout(60_000);
    const sent = await open(page, `/daily/${today}`, { autoSendDaily: true });
    await onDaily(page);
    // Restart of a daily without help says nothing of it
    await page.locator('.menu-row button', { hasText: 'Restart' }).click();
    const question = page.getByRole('dialog', { name: 'Restart puzzle?' });
    await expect(question).toBeVisible();
    await expect(question).not.toContainText('help');
    await question.getByRole('button', { name: 'Keep playing' }).click();
    await hint(page);
    await page.locator('.menu-row button', { hasText: 'Restart' }).click();
    await expect(question).toContainText('You have used help on this daily. It keeps that help after a restart, so its time stays out of everyone’s times.');
    await question.getByRole('button', { name: 'Restart' }).click();
    await expect.poll(async () => (await game(page)).assisted).toBe(true);
    expect((await kept(page)).helped).toEqual({ [no]: 'told' });
    await solveBoard(page);
    await expect(won(page)).toContainText('Solved with assistance');
    await expect(won(page)).toContainText('A daily keeps the help used on it, so this time stays out of everyone’s times. Your solve still counts for the day and your streak');
    await expect(won(page)).not.toContainText(/restart|unassisted run/i);
    await expect(won(page).getByRole('button', { name: /Send my time/ })).toHaveCount(0);
    // a moment for anything the switch would send, and the queue at a new start
    await page.waitForTimeout(500);
    await page.reload();
    await expect(won(page)).toContainText('A daily keeps the help used on it');
    expect(sent).toEqual([]);
    expect(await kept(page)).toMatchObject({ pending: {}, submitted: {}, played: { [no]: { assisted: true } } });
  });

  test('New, then the daily again: it has its help, and says so once', async ({ page }) => {
    await open(page, `/daily/${today}`);
    await onDaily(page);
    await hint(page);
    const menu = page.getByRole('dialog', { name: 'New game' });
    const level = async () => {
      await page.locator('.menu-row button', { hasText: 'New' }).click();
      await menu.locator('.level-row[data-level="Easy"]').click();
      await expect.poll(async () => (await game(page)).info?.dailyKey ?? null).toBeNull();
      expect((await game(page)).assisted).toBe(false);
    };
    const again = async () => {
      await page.locator('.menu-row button', { hasText: 'New' }).click();
      await menu.getByRole('button', { name: /Daily puzzle/ }).click();
      await onDaily(page);
      expect((await game(page)).assisted).toBe(true);
    };
    await level();
    await again();
    await expect(page.locator('.toast')).toContainText(TOLD);
    await level();
    await again();
    await expect(page.locator('.toast')).toContainText('Everyone gets this same board today');
    await expect(page.locator('.toast')).not.toContainText('help');
  });

  // the tab that takes the play back reads the saves again in a reload when
  // it had its game up, and in place when it was never looked at
  for (const looked of [true, false])
    test(`a tab ${looked ? 'back in front' : 'opened behind'} takes over a daily helped by a build that noted nothing: it notes the help, and writes over nothing`, async ({ page, context }) => {
      const other = await context.newPage();
      if (looked) await open(page, '/');
      await open(other, `/daily/${today}`);
      await onDaily(other);
      if (!looked) {
        await page.addInitScript(() => {
          localStorage.setItem('sudokui-welcomed', '1');
          Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
          Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
        });
        await page.goto('/');
        await expect(page.locator('svg.board')).toBeVisible();
      }
      await hint(other);
      const solved = { 5: { date: '2026-10-12', level: 'Easy', score: 200, seconds: 321, assisted: false } };
      await other.evaluate((played) => {
        // (the page writes once more as it closes: the dailies' save must stay as the older build's)
        const set = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key: string, value: string) {
          if (key !== 'sudokui-daily-v1') set.call(this, key, value);
        };
        const save = { state: { tokens: {}, submitted: {}, pending: {}, summaries: {}, played }, version: 2 };
        set.call(localStorage, 'sudokui-daily-v1', JSON.stringify(save));
        localStorage.removeItem('sudokui-daily-help-v1');
      }, solved);
      await other.close();
      if (looked) await page.bringToFront();
      else
        await page.evaluate(() => {
          Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
          Object.defineProperty(document, 'hidden', { configurable: true, get: () => false });
          document.dispatchEvent(new Event('visibilitychange'));
        });
      await expect.poll(async () => (await kept(page)).helped ?? null).toEqual({ [no]: 'used' });
      expect((await kept(page)).played).toEqual(solved);
      await gameOnBoard(page);
      await onDaily(page);
      await page.locator('.menu-row button', { hasText: 'Restart' }).click();
      await expect(page.getByRole('dialog', { name: 'Restart puzzle?' })).toContainText('You have used help on this daily.');
    });
});

test.describe('a door of the advent calendar keeps its help', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test('Restart’s question and the win screen say it of the door', async ({ page }) => {
    test.setTimeout(60_000);
    await page.clock.setFixedTime(new Date('2026-12-05T10:00:00'));
    const sent = await open(page, '/advent/2026/5');
    await expect.poll(async () => (await game(page)).info?.adventDoor ?? null).toBe(5);
    await hint(page);
    await page.locator('.menu-row button', { hasText: 'Restart' }).click();
    const question = page.getByRole('dialog', { name: 'Restart puzzle?' });
    await expect(question).toContainText('You have used help on this door. It keeps that help after a restart, so its time stays out of everyone’s times.');
    // the note fits a phone's dialog
    expect(await question.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await question.getByRole('button', { name: 'Restart' }).click();
    await solveBoard(page);
    await expect(won(page)).toContainText('A door keeps the help used on it, so this time stays out of everyone’s times. Your calendar still marks it as solved');
    await expect(won(page).getByRole('button', { name: /Send my time/ })).toHaveCount(0);
    expect(sent).toEqual([]);
  });
});
