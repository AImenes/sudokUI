import { test, expect } from '@playwright/test';
import { gameOnBoard } from './ready';
import { RATING_EXAMPLES } from '../../src/content/ratingGuide';

for (const [lang, width, height] of [
  ['en', 390, 844], ['nb', 820, 1180], ['es', 1440, 900], ['fr', 375, 667], ['de', 320, 568], ['nb', 160, 284]
] as const) {
  test(`a reader can compare the two puzzles locally without changing their own input (${lang}, ${width} px)`, async ({ page }) => {
    const root = lang === 'en' ? '/' : `/${lang}/`;
    const workers: string[] = [];
    page.on('worker', w => workers.push(w.url()));
    await page.setViewportSize({ width, height });
    await page.goto(`${root}sudoku-difficulty-rating/#sudokui`);
    await expect(page.locator('a[href="#sudokui"]')).not.toContainText('||');
    await expect(page.locator('.example-settings')).not.toContainText('||');
    const panel = page.locator('.rating-example');
    const visible = panel.locator('.example-state:visible');
    const input = page.locator('#puzzle');
    await input.fill('123');
    const check = async (n: 0 | 1) => {
      const example = RATING_EXAMPLES[n];
      await expect(visible).toHaveCount(1);
      await expect(visible.getByRole('link')).toHaveAttribute('href', root + '#p=' + example.grid);
      await expect(visible.locator('strong')).toHaveText('sudokUI ' + example.rating);
      expect((await visible.locator('dd').allInnerTexts()).map(v => parseInt(v, 10))).toEqual([example.work, ...example.shares]);
      // nine whole rows, whatever the width
      expect(await visible.locator('.example-grid').evaluate(e => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(1);
      const bars = await visible.locator('.example-work i').evaluateAll(b => b.map(i => Math.round((100 * i.getBoundingClientRect().width) / i.parentElement!.getBoundingClientRect().width)));
      expect(bars).toEqual([example.work, ...example.shares]);
      expect(await visible.locator('.example-grid span').evaluateAll(cells => cells.map(c => c.textContent || '.').join(''))).toBe(example.grid);
      expect(await panel.evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    };
    await check(0);
    await panel.locator('label[for=extra]').click();
    await check(1);
    await page.keyboard.press('ArrowLeft');
    await check(0);
    await expect(input).toHaveValue('123');
    // The same worked example in the article uses only HTML and CSS.
    await page.goto(root + 'sudokui-rating/');
    await expect(panel.locator('#original')).toHaveCSS('position', 'absolute');
    if (width > 220) {
      const [first, second] = await panel.locator('label').evaluateAll(labels => labels.map(e => e.getBoundingClientRect().top));
      expect(Math.abs(first - second)).toBeLessThanOrEqual(1);
    }
    await check(0);
    await panel.locator('label[for=extra]').click();
    await check(1);
    expect(workers).toEqual([]);
  });
}

// Confirm that the in-app preview matches both public examples.
for (const i of [0, 1] as const) {
  test(`opening example ${i + 1} shows its real score and work on the board when opted in`, async ({ page }) => {
    const { grid, rating, shares } = RATING_EXAMPLES[i];
    await page.route('**/api/**', route => route.fulfill({ status: 204 }));
    await page.addInitScript(() => {
      localStorage.setItem('sudokui-welcomed', '1');
      localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { ratingShown: 'sudokui' }, version: 3 }));
    });
    await page.goto('/sudoku-difficulty-rating/#sudokui');
    if (i) await page.locator('label[for=extra]').click();
    await page.locator('.example-state:visible a').click();
    await gameOnBoard(page, grid);
    await expect(page.locator('.topbar .score-btn strong')).toHaveText(String(rating));
    await page.locator('.topbar .score-btn').click();
    const details = page.locator('.work-disclosure summary');
    await expect(details).toBeVisible();
    await expect(page.locator('.own-rating-work')).toHaveCount(0);
    expect(await page.locator('.own-rating').ariaSnapshot()).not.toContain('Placing digits');
    await details.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.own-rating-work dd')).toHaveText(shares.map(n => n + '%'));
    await page.keyboard.press('Escape');
    await page.locator('.topbar .score-btn').click();
    await expect(details).toBeVisible();
    await expect(page.locator('.own-rating-work')).toHaveCount(0);
  });
}
