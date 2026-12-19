/**
 * Links made before the app took HoDoKu's rating (19 December 2026;
 * docs/hodoku-rater.md, 3.75; the owner: "verify that now that ratings
 * change that URLs still work from shares"), in a real browser:
 *
 * - a shared puzzle's address carries the figure it had when it was shared
 *   (?b=&s=), which only a chat app's preview reads; the app rates the
 *   puzzle again, shows HoDoKu's figure and writes it into the address,
 *   in every language, with the challenger's time and the techniques too;
 * - a daily keeps its puzzle and shows HoDoKu's figure, a day whose level
 *   changed included;
 * - an advent door keeps its puzzle and shows HoDoKu's figure;
 * - a game begun before keeps the figure it began with.
 */
import { test, expect, Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Daily } from '../../src/content/dailies';
import type { AdventDoor } from '../../src/content/advent';

test.use({ serviceWorkers: 'block' });

const read = <T>(file: string): T => JSON.parse(new TextDecoder().decode(readFileSync(file)));
const dailies = read<Daily[]>('src/content/dailies.json');
const doors = read<AdventDoor[]>('src/content/advent.json');
const day = (date: string) => dailies.find((d) => d.date === date)!;
const door = (n: number) => doors.find((d) => d.date === `2026-12-${String(n).padStart(2, '0')}`)!;

/** the Washington Post puzzle of November 2026: Unfair 1322 by sudokUI's engine, Extreme 3376 by HoDoKu */
const WAPO = '.4......1...7.5...9...3.........15.6.....2..8.79......4.2....3...53..8...9..4...7';

const badge = (page: Page) => page.locator('.game-meta .level-badge');
const score = (page: Page) => page.locator('.game-meta .score-btn strong');
/** the puzzle on the board, as it was saved */
const onBoard = (page: Page) =>
  page.evaluate(
    () => (JSON.parse(localStorage.getItem('sudokui-game-v1') ?? '{}').state?.info?.puzzle ?? null) as string | null
  );

async function open(page: Page, path: string, date = '2026-12-19') {
  await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
  await page.clock.setFixedTime(new Date(`${date}T10:00:00`));
  await page.goto(path);
  await expect(page.locator('svg.board')).toBeVisible();
}

test.describe('a shared puzzle', () => {
  for (const [path, level] of [
    [`/p/${WAPO}?b=unfair&s=1322`, 'Extreme'],
    [`/p/${WAPO}/?b=unfair&s=1322`, 'Extreme'],
    [`/nb/p/${WAPO}?b=unfair&s=1322`, 'Ekstrem'],
    [`/es/p/${WAPO}?b=unfair&s=1322`, 'Extremo'],
    [`/de/p/${WAPO}?b=unfair&s=1322`, 'Extrem'],
    [`/fr/p/${WAPO}?b=unfair&s=1322`, 'Extrême']
  ] as const) {
    test(`shared with its old figure opens the same puzzle with HoDoKu's, and says so in its address: ${path.replace(WAPO, '<puzzle>')}`, async ({
      page
    }) => {
      await open(page, path);
      await expect.poll(() => onBoard(page)).toBe(WAPO);
      await expect(badge(page)).toHaveText(level);
      await expect(score(page)).toHaveText('3376');
      await expect.poll(() => page.evaluate(() => new URLSearchParams(location.search).get('s'))).toBe('3376');
      expect(await page.evaluate(() => new URLSearchParams(location.search).get('b'))).toBe('extreme');
    });
  }

  test('a challenge made before, with its time and techniques, opens the same puzzle with HoDoKu’s figure', async ({
    page
  }) => {
    await open(page, `/p/${WAPO}?b=unfair&s=1322&t=x-chain&vs=900`);
    await expect.poll(() => onBoard(page)).toBe(WAPO);
    await expect(badge(page)).toHaveText('Extreme');
    await expect(score(page)).toHaveText('3376');
  });

  test('a puzzle shared with no figure at all is rated as it opens', async ({ page }) => {
    await open(page, `/p/${WAPO}`);
    await expect.poll(() => onBoard(page)).toBe(WAPO);
    await expect(score(page)).toHaveText('3376');
  });
});

test.describe('a daily', () => {
  test('a day already played keeps its puzzle and shows HoDoKu’s figure, a level that changed included', async ({
    page
  }) => {
    // 11 December 2026: Hard 1386 by sudokUI's engine, Extreme 1946 by HoDoKu's
    const changed = day('2026-12-11');
    expect([changed.level, changed.score]).toEqual(['Extreme', 1946]);
    await open(page, '/daily/2026-12-11');
    await expect.poll(() => onBoard(page)).toBe(changed.puzzle);
    await expect(badge(page)).toHaveText('Extreme');
    await expect(score(page)).toHaveText('1946');
  });

  test('a day whose level held shows HoDoKu’s score for the same puzzle', async ({ page }) => {
    const held = day('2026-10-27');
    expect([held.level, held.score]).toEqual(['Hard', 1138]);
    await open(page, '/nb/daily/2026-10-27');
    await expect.poll(() => onBoard(page)).toBe(held.puzzle);
    await expect(badge(page)).toHaveText('Vanskelig');
    await expect(score(page)).toHaveText('1138');
  });
});

test.describe('an advent door', () => {
  test('keeps its puzzle and shows HoDoKu’s figure', async ({ page }) => {
    await open(page, '/advent/2026/5');
    await expect.poll(() => onBoard(page)).toBe(door(5).puzzle);
    await expect(badge(page)).toHaveText(door(5).level);
    await expect(score(page)).toHaveText(String(door(5).score));
  });

  test('door 24, on its day, is HoDoKu’s Hard 1018', async ({ page }) => {
    expect([door(24).level, door(24).score]).toEqual(['Hard', 1018]);
    await open(page, '/advent/2026/24', '2026-12-24');
    await expect.poll(() => onBoard(page)).toBe(door(24).puzzle);
    await expect(badge(page)).toHaveText('Hard');
    await expect(score(page)).toHaveText('1018');
  });
});

test('a game begun before the switch keeps the figure it began with', async ({ page }) => {
  await open(page, `/p/${WAPO}`);
  await expect(score(page)).toHaveText('3376');
  // the save as an earlier version left it, with the engine's figure, as the
  // next page finds it (the page going away saves its own board first)
  await page.addInitScript(() => {
    if (sessionStorage.getItem('as-before') !== '1') return;
    sessionStorage.removeItem('as-before');
    const save = JSON.parse(localStorage.getItem('sudokui-game-v1')!);
    save.state.info = { ...save.state.info, level: 'Unfair', score: 1322 };
    localStorage.setItem('sudokui-game-v1', JSON.stringify(save));
  });
  await page.evaluate(() => sessionStorage.setItem('as-before', '1'));
  await page.goto('/');
  await expect(page.locator('svg.board')).toBeVisible();
  await expect.poll(() => onBoard(page)).toBe(WAPO);
  await expect(badge(page)).toHaveText('Unfair');
  await expect(score(page)).toHaveText('1322');
});
