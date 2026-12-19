import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { gridToString, parseGrid } from '../../src/engine/board';
import { solve } from '../../src/engine/bruteForce';
import type { Daily } from '../../src/content/dailies';

const day = '2026-10-15';
const { puzzle } = (JSON.parse(readFileSync('src/content/dailies.json', 'utf8')) as Daily[]).find((d) => d.date === day)!;
const solution = gridToString(solve(parseGrid(puzzle)!)!);
const empty = [...puzzle].flatMap((c, i) => c === '.' ? [i] : []);

test.use({ viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5, isMobile: true, hasTouch: true, serviceWorkers: 'block' });

// At this size the Norwegian daily's Share button opens under the
// final key. Exercise number-first entry on the board as well.
for (const armed of [false, true]) {
  test(`the finishing tap on ${armed ? 'a cell' : 'a number key'} never clicks the result dialog`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.clock.setFixedTime(new Date(day + 'T12:00:00'));
    await page.addInitScript(() => {
      localStorage.setItem('sudokui-welcomed', '1');
      const state = { lang: 'nb', theme: 'charcoal', themePicked: true, buttonStyle: 'smooth', appFont: 'dm', font: 'dm', dontCount: true, celebrate: false };
      localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state, version: 3 }));
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text: string) => sessionStorage.setItem('copied', text) } });
      document.addEventListener('click', (e) => {
        if (e.target instanceof Element && e.target.closest('.solved-backdrop')) sessionStorage.setItem('resultClick', e.target.textContent ?? 'backdrop');
      }, true);
    });
    const posts: string[] = [];
    await page.route('**/api/daily/**', (route) => {
      if (route.request().method() === 'POST') posts.push(route.request().url());
      return route.continue();
    });
    await page.goto('/nb/#daily');
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1') ?? '{}').state?.info?.dailyKey)).toBe(day);
    await page.evaluate(() => document.fonts.ready);
    const grid = (await page.locator('svg.board').boundingBox())!;
    const size = grid.width / 9;
    const tapCell = (i: number) => page.touchscreen.tap(grid.x + (i % 9 + 0.5) * size, grid.y + (Math.floor(i / 9) + 0.5) * size);
    const last = armed ? 76 : empty[empty.length - 1];
    expect(empty).toContain(last);
    for (const i of empty.filter((cell) => cell !== last)) {
      await tapCell(i);
      await page.keyboard.press('Digit' + solution[i]);
    }
    await page.clock.setFixedTime(new Date(day + 'T12:11:23'));
    if (armed) await page.keyboard.press('d');
    else await tapCell(last);
    const key = (await page.locator('.num-btn').nth(Number(solution[last]) - 1).boundingBox())!;
    await page.touchscreen.tap(key.x + key.width / 2, key.y + key.height / 2);
    if (armed) await tapCell(last);
    const win = page.locator('.victory');
    await expect(win).toBeVisible();
    await expect(win).toContainText('11:23');
    expect(await page.evaluate(() => sessionStorage.getItem('resultClick'))).toBeNull();
    expect(await page.evaluate(() => sessionStorage.getItem('copied'))).toBeNull();
    expect(posts).toEqual([]);
    // No time-based lockout. A deliberate tap on Share still works.
    await win.getByRole('button', { name: 'Utfordre en venn' }).tap();
    await expect.poll(() => page.evaluate(() => sessionStorage.getItem('copied'))).toContain('sudokui.app');
  });
}
