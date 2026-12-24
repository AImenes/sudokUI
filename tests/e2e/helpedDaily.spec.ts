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

  test('the guide cannot scan a paused daily and asks before its first Scan', async ({ page }) => {
    await open(page, `/daily/${today}`);
    await onDaily(page);
    const technique = page.locator('#learn-NAKED_SINGLE');
    const find = technique.getByRole('button', { name: 'Is it on my board?' });
    const openTechnique = async () => {
      await page.locator('.topbar .score-btn').click();
      await page.getByRole('tab', { name: 'Techniques' }).click();
      await technique.locator('summary').press('Enter');
      await expect(technique).toHaveAttribute('open', '');
    };

    await page.getByRole('button', { name: 'Pause game' }).click();
    await openTechnique();
    await expect(find).toHaveCount(0);
    await page.keyboard.press('Escape');
    await page.locator('.topbar').getByRole('button', { name: 'Resume game' }).click();

    await openTechnique();
    await find.click();
    const question = page.getByRole('dialog', { name: 'Use Scan?' });
    await question.getByRole('button', { name: 'Cancel' }).click();
    expect((await game(page)).assisted).toBe(false);
    expect((await kept(page)).helped?.[no]).toBeUndefined();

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
