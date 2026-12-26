/**
 * Whether a finished game's time counts, in a real browser
 * (src/state/timing.ts; the Steps report of 19 December 2026): Steps asks
 * first, a jump to the last step and one digit is a finish with no time,
 * no best, no estimate and no time to beat, its share is the puzzle alone,
 * and a daily finished that way sends nothing, the automatic switch on.
 * Every request the page makes is watched, not only the buttons.
 */
import { test, expect, Page, Request } from '@playwright/test';
import { parseGrid, gridToString } from '../../src/engine/board';
import { solve } from '../../src/engine/bruteForce';
import { encodePosition } from '../../src/state/positionCode';
import { gameOnBoard } from './ready';
import { readFileSync } from 'node:fs';
import { localDateKey } from '../../src/content/dailies';
import type { Daily } from '../../src/content/dailies';

const dailies: Daily[] = JSON.parse(new TextDecoder().decode(readFileSync('src/content/dailies.json')));

/** the generated Easy (HoDoKu 438) of the report */
const REPORT = '.39.7..4.8....3...........7.71.4.2..9.......6..8.3.97.2...........9....4.4..8.51.';

const solutionOf = (puzzle: string) => gridToString(solve(parseGrid(puzzle)!)!);

/** the page, its clipboard kept, every request written down, the settings given */
async function open(page: Page, path: string, settings: Record<string, unknown> = {}) {
  const requests: Request[] = [];
  page.on('request', (r) => requests.push(r));
  await page.addInitScript((settings) => {
    localStorage.setItem('sudokui-welcomed', '1');
    if (Object.keys(settings).length) localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: settings, version: 0 }));
    (window as unknown as { copied: string[] }).copied = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (text: string) => void (window as unknown as { copied: string[] }).copied.push(text) }
    });
  }, settings);
  await page.goto(path);
  await gameOnBoard(page, path.startsWith('/#p=') ? REPORT : undefined);
  return requests;
}
const copied = (page: Page) => page.evaluate(() => (window as unknown as { copied: string[] }).copied);

const cellBox = async (page: Page, cell: number) => {
  const box = (await page.locator('svg.board').boundingBox())!;
  const size = box.width / 9;
  return { x: box.x + ((cell % 9) + 0.5) * size, y: box.y + (Math.floor(cell / 9) + 0.5) * size };
};
async function enter(page: Page, cell: number, digit: string) {
  const c = await cellBox(page, cell);
  await page.mouse.click(c.x, c.y);
  await page.keyboard.press(`Digit${digit}`);
}
/** the cells still empty on the board, as saved */
const emptyNow = (page: Page) =>
  page.evaluate(() => (JSON.parse(localStorage.getItem('sudokui-game-v1')!).state.cells as { value: number }[]).map((c, i) => (c.value ? -1 : i)).filter((i) => i >= 0));

/** Steps, the warning accepted, every group opened, and the last step jumped to */
async function jumpToLast(page: Page) {
  await page.getByRole('button', { name: 'Steps', exact: true }).click();
  const warning = page.getByRole('dialog', { name: 'View the solution?' });
  await expect(warning).toContainText('Viewing the solution will exclude this time from records and challenges.');
  await warning.getByRole('button', { name: 'View steps' }).click();
  const path = page.getByRole('dialog', { name: 'Solution path' });
  await expect(path.locator('.path-row').first()).toBeVisible();
  await expect(path).toContainText('This solve is now untimed');
  // open the groups of singles until every step is a row of its own
  while ((await path.locator('.path-group').count()) > 0) await path.locator('.path-group .path-label').last().click();
  await path.locator('.path-row').last().click();
}

const winScreen = (page: Page) => page.getByRole('dialog', { name: 'Puzzle solved' });

test.describe('a time that counts, or not', () => {
  test('the report’s Easy 438: one digit after a jump to the last step is a finish with no time, no best and the puzzle alone to share', async ({ page }) => {
    const requests = await open(page, `/#p=${REPORT}`);
    await jumpToLast(page);
    const left = await emptyNow(page);
    expect(left).toHaveLength(1);
    await enter(page, left[0], solutionOf(REPORT)[left[0]]);
    const won = winScreen(page);
    await expect(won).toBeVisible();
    await expect(page.locator('.toast')).toHaveCount(0);
    await expect(won).toContainText('Untimed: the solution was shown during play');
    await expect(won).not.toContainText(/World class|faster than|new best/);
    await expect(won.getByRole('button', { name: /Challenge a friend/ })).toHaveCount(0);
    await won.getByRole('button', { name: /Share puzzle/ }).click();
    await expect.poll(() => copied(page)).toHaveLength(1);
    const [text] = await copied(page);
    // the puzzle's share address alone: it previews in a chat and names the band and the score
    expect(text).toBe(`https://sudokui.app/p/${REPORT}?b=easy&s=438`);
    expect(text).not.toContain('vs=');
    // the record: a finish, no timed best
    await won.locator('.win-toggle').click();
    await won.getByRole('button', { name: /Your record/ }).click();
    const row = page.locator('.practice-record tr[data-level="Easy"]');
    await expect(row.locator('td').nth(1)).toHaveText('1');
    await expect(row.locator('td').nth(3)).toHaveText('–');
    await expect(page.getByText('Best and Average count timed solves only.')).toBeVisible();
    // nothing went out but what any game sends
    expect(requests.filter((r) => r.method() === 'POST' && /\/api\/daily\//.test(r.url()))).toEqual([]);
  });

  test('a shared position explains why the time is excluded and cannot be sent as a challenge', async ({ page }) => {
    const solution = solutionOf(REPORT);
    const cells = [...REPORT].map((digit, i) => ({
      given: digit !== '.', value: i === 0 ? 0 : Number(solution[i]), corner: 0, center: 0, excluded: 0, colors: []
    }));
    await open(page, `/#s=${encodePosition(cells, false)}`);
    await enter(page, 0, solution[0]);
    const won = winScreen(page);
    await expect(won).toContainText('You started partway through this puzzle.');
    await expect(won).not.toContainText(/Unassisted solve|new best/);
    await won.getByRole('button', { name: 'Share puzzle' }).click();
    await expect.poll(() => copied(page)).toHaveLength(1);
    expect((await copied(page))[0]).not.toContain('vs=');
  });

  test('Cancel on the warning leaves the time counting: an unassisted solve, a challenge to send', async ({ page }) => {
    await open(page, `/#p=${REPORT}`);
    await page.getByRole('button', { name: 'Steps', exact: true }).click();
    await page.getByRole('dialog', { name: 'View the solution?' }).getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('dialog', { name: 'Solution path' })).toHaveCount(0);
    const solution = solutionOf(REPORT);
    for (const cell of await emptyNow(page)) await enter(page, cell, solution[cell]);
    const won = winScreen(page);
    await expect(won).toContainText('Unassisted solve');
    await won.getByRole('button', { name: /Challenge a friend/ }).click();
    await expect.poll(() => copied(page)).toHaveLength(1);
    expect((await copied(page))[0]).toMatch(/no assists, every mark my own on sudokUI\. Can you beat that\? .*vs=\d+/);
  });

  test('with earlier help and the question switched off, Steps still warns once', async ({ page }) => {
    await open(page, `/#p=${REPORT}`, { confirmAssist: false });
    await page.getByRole('button', { name: 'Check', exact: true }).click();
    await page.getByRole('button', { name: 'Steps', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'View the solution?' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Use, and stop asking' })).toHaveCount(0);
  });

  test('a daily finished after a jump sends nothing, with the automatic switch on, and shares the day’s puzzle alone', async ({ page }) => {
    const today = localDateKey();
    const daily = dailies.find((d) => d.date === today)!;
    expect(daily, `a published daily for ${today}`).toBeTruthy();
    const requests = await open(page, `/daily/${today}`, { autoSendDaily: true });
    await expect
      .poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1') ?? '{}').state?.info?.dailyKey ?? null))
      .toBe(today);
    await jumpToLast(page);
    const solution = solutionOf(daily.puzzle);
    for (const cell of await emptyNow(page)) await enter(page, cell, solution[cell]);
    const won = winScreen(page);
    await expect(won).toContainText('Untimed');
    await expect(won).toContainText('A daily keeps the help used on it, so this time stays out of everyone’s times');
    await expect(won.getByRole('button', { name: /Send my time/ })).toHaveCount(0);
    await won.getByRole('button', { name: /Share puzzle/ }).click();
    await expect.poll(() => copied(page)).toHaveLength(1);
    const [line] = await copied(page);
    expect(line).toMatch(/^sudokUI Daily #\d+ · \w+ \(HoDoKu \d+\) · https:\/\/sudokui\.app\/daily\/\d{4}-\d\d-\d\d$/);
    // a moment for anything the switch would send
    await page.waitForTimeout(1000);
    expect(requests.filter((r) => r.method() === 'POST' && /\/api\/daily\/\d+\/(?:send|result)/.test(r.url())).map((r) => r.url())).toEqual([]);
  });
});
