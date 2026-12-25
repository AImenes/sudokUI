import { test, expect, type Page } from '@playwright/test';
import { gameOnBoard } from './ready';
import { finished, HISTORY, RATING } from './progress';

const puzzle = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const games = 'sudokui-game-v1';
const daily = 'sudokui-daily-v1';
const stats = 'sudokui-stats-v1';
const queue = 'sudokui-telemetry-v1';
const settings = 'sudokui-settings-v1';
const read = (page: Page, key: string) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), key);

/** the player's own rating, with its title, and what a copy from another device brought in (src/state/ratingHistory.ts, history.ts) */
const LINES = finished([1500, 1600, 1550, 1200, 1400, 1650]);
const own = { version: 1, state: { engine: '1.0', lines: LINES, notes: {}, title: 3 } };
const brought = { version: 1, state: {
  name: 'thisdevice01', since: '2026-12-01', start: '', counted: true, own: {}, others: { otherdevice1: 'Hard.alone=30 Hard.solved=40 X_WING.own=12' },
  bests: { Hard: 30_000 }, s: { 's1-Easy-3': 99_000 }, days: ['2027-01-02'], doors: ['2026-5'], stops: [130]
} };
/** neither is there, but for what counts from now on: this device under a new name */
async function newRecords(page: Page) {
  expect((await read(page, RATING))?.state.lines ?? []).toEqual([]);
  expect((await read(page, RATING))?.state.title ?? null).toBeNull();
  const { name, ...left } = (await read(page, HISTORY))?.state ?? {};
  expect(name).not.toBe('thisdevice01');
  for (const of of ['others', 'own', 'bests', 's', 'days', 'doors', 'stops']) expect(Object.keys(left[of] ?? {}), of).toEqual([]);
}

async function openData(page: Page) {
  await page.getByRole('button', { name: 'Settings', exact: true }).first().click();
  await page.locator('.pref-index [data-section="data"]').click();
  await expect(page.locator('.erase-open')).toBeVisible();
}

async function seed(page: Page) {
  await page.clock.setFixedTime(new Date('2027-03-05T12:00:00Z'));
  await page.goto('/');
  await gameOnBoard(page);
  await page.evaluate(({ stats, daily, queue, settings, records }) => {
    for (const [key, save] of Object.entries(records)) localStorage.setItem(key, JSON.stringify(save));
    localStorage.setItem('sudokui-welcomed', '1');
    localStorage.setItem('unrelated', 'keep');
    localStorage.setItem('sudokui-logo-v1-Hard', '[2,3,4]');
    localStorage.setItem('sudokui-daily-help-v1', JSON.stringify({ 3: 'used' }));
    localStorage.setItem(settings, JSON.stringify({ version: 3, state: {
      theme: 'charcoal', themePicked: true, countPlays: true, autoSendDaily: false, lang: 'en'
    } }));
    localStorage.setItem(stats, JSON.stringify({ version: 0, state: {
      dailyDays: ['2027-03-04'], bands: { Hard: { solves: 11, unassisted: 9, bestMs: 40000, totalMs: 2570000 } },
      logoRecords: { 's1-Easy-2': 123000 }, techs: { X_WING: { unaided: 5, hinted: 1, lastUsed: '2027-03-04' } }
    } }));
    localStorage.setItem(daily, JSON.stringify({ version: 2, state: {
      played: {}, summaries: {}, tokens: { '1': 'local-token' }, submitted: { '1': 320 },
      pending: { '2': { no: 2, seconds: 345, token: 'pending-token' } }
    } }));
    localStorage.setItem(queue, JSON.stringify({ firstSeen: '2026-11-01', queue: [{ event: 'started' }] }));
  }, { stats, daily, queue, settings, records: { [RATING]: own, [HISTORY]: brought } });
}

test('erasing requires confirmation, survives an offline reload, and never resends the old queue', async ({ page, context }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await seed(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await context.setOffline(true);
  await page.goto('/#p=' + puzzle);
  await page.reload();
  await gameOnBoard(page, puzzle);
  await openData(page);
  const box = page.locator('.erase-history');
  await box.locator('.hint-order-help').click();
  await expect(box).toContainText('Other devices, and copies you have saved, are unaffected');
  await expect(box.locator('#erase-server')).toBeVisible();
  await box.locator('.erase-open').click();
  await expect(box.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await box.getByRole('button', { name: 'Cancel' }).click();
  await expect(box.locator('.erase-open')).toBeFocused();
  expect((await read(page, stats)).state.logoRecords).toEqual({ 's1-Easy-2': 123000 });
  expect((await read(page, daily)).state.pending['2'].token).toBe('pending-token');
  expect((await read(page, queue)).queue).toHaveLength(1);
  expect((await read(page, RATING)).state.lines).toEqual(LINES);
  expect((await read(page, HISTORY)).state).toMatchObject({ others: brought.state.others, days: ['2027-01-02'] });
  await box.locator('.erase-open').click();
  expect(await box.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await Promise.all([page.waitForEvent('domcontentloaded'), box.locator('.erase-accept').click()]);
  await gameOnBoard(page);
  expect((await read(page, games)).state.info.puzzle).not.toBe(puzzle);
  expect((await read(page, games)).state.setAside).toBeNull();
  expect((await read(page, stats))?.state ?? {}).not.toHaveProperty('logoRecords.s1-Easy-2');
  expect((await read(page, stats))?.state.dailyDays ?? []).toEqual([]);
  expect((await read(page, stats))?.state.techs ?? {}).toEqual({});
  expect((await read(page, stats))?.state.bands ?? {}).toEqual({});
  expect((await read(page, daily))?.state.pending ?? {}).toEqual({});
  expect((await read(page, daily))?.state.tokens ?? {}).toEqual({});
  expect(await read(page, 'sudokui-daily-help-v1')).toBeNull();
  await newRecords(page);
  expect(await read(page, 'sudokui-logo-v1-Hard')).toBeNull();
  expect(await read(page, queue)).toBeNull();
  expect((await read(page, settings)).state).toMatchObject({ theme: 'charcoal', autoSendDaily: false, countPlays: true });
  expect(await page.evaluate(() => localStorage.getItem('unrelated'))).toBe('keep');
  expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  const sent: string[] = [];
  page.on('request', (r) => { if (r.method() === 'POST') sent.push(r.url()); });
  await context.setOffline(false);
  await page.reload();
  await gameOnBoard(page);
  expect(sent.filter((url) => url.includes('/api/daily/') || url.endsWith('/api/t'))).toEqual([]);
});

test('another tab cannot restore the old game or records after erasure', async ({ page, context }) => {
  await seed(page);
  await page.evaluate(({ daily, queue }) => {
    localStorage.removeItem(daily);
    localStorage.removeItem(queue);
  }, { daily, queue });
  await page.goto('/#p=' + puzzle);
  await gameOnBoard(page, puzzle);
  const other = await context.newPage();
  await other.clock.setFixedTime(new Date('2027-03-05T12:00:00Z'));
  await other.goto('/');
  await gameOnBoard(other, puzzle);
  await openData(other);
  await other.locator('.erase-open').click();
  await Promise.all([page.waitForEvent('domcontentloaded'), other.waitForEvent('domcontentloaded'), other.locator('.erase-accept').click()]);
  await gameOnBoard(other);
  const fresh = (await read(other, games)).state.info.puzzle;
  expect(fresh).not.toBe(puzzle);
  await other.close();
  await page.bringToFront();
  await gameOnBoard(page, fresh);
  await page.reload();
  await gameOnBoard(page, fresh);
  expect((await read(page, stats))?.state.logoRecords ?? {}).toEqual({});
  await newRecords(page);
});

test('an erase in a tab of an older build, which knows neither the help notes nor the rating and the copies, clears them here', async ({ page, context }) => {
  await seed(page);
  const older = await context.newPage();
  await older.goto('/robots.txt');
  const erase = (all: boolean) => older.evaluate(({ all, known }) => {
    localStorage.setItem('sudokui-erase-history', '1');
    if (all) for (const key of known) localStorage.removeItem(key);
    localStorage.removeItem('sudokui-erase-history');
  }, { all, known: [games, stats, daily, queue] });
  // a tab that hears of an erase late, with a day played since: its note stays, and its records
  await Promise.all([page.waitForEvent('domcontentloaded'), erase(false)]);
  await gameOnBoard(page);
  expect(await read(page, 'sudokui-daily-help-v1')).toEqual({ 3: 'used' });
  expect((await read(page, RATING)).state.lines).toEqual(LINES);
  expect((await read(page, HISTORY)).state.others).toEqual(brought.state.others);
  await Promise.all([page.waitForEvent('domcontentloaded'), erase(true)]);
  await gameOnBoard(page);
  expect(await read(page, 'sudokui-daily-help-v1')).toBeNull();
  await newRecords(page);
});

test('unavailable storage leaves the game in place and shows an error', async ({ page }) => {
  await page.goto('/#p=' + puzzle);
  await gameOnBoard(page, puzzle);
  await openData(page);
  await page.locator('.erase-open').click();
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'sudokui-erase-history') throw new DOMException('Storage unavailable', 'SecurityError');
      original.call(this, key, value);
    };
  });
  await page.locator('.erase-accept').click();
  await expect(page.locator('.erase-history [role="alert"]')).toBeVisible();
  expect((await read(page, games)).state.info.puzzle).toBe(puzzle);
});
