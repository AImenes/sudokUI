import { expect, test } from '@playwright/test';

for (const prefix of ['/', '/nb/', '/es/', '/de/', '/fr/']) {
  test(`a reader's colour choice carries from HoDoKu to the checker in ${prefix}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.emulateMedia({ colorScheme: 'light' });
    await page.goto(prefix + 'hodoku/');
    const reader = page.locator('header.site select#reader-theme');
    const root = page.locator('html');
    await expect(reader).toHaveAccessibleName(/.+/);
    await expect(reader).toHaveValue('system');
    // Check before interacting. WebKit can let the hidden select extend beyond the header.
    expect(await page.locator('header.site').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    await expect(root).toHaveCSS('color-scheme', 'light');
    const credit = page.locator('main .credit');
    await expect(credit).toContainText('Bernhard Hobiger');
    for (const href of ['https://sourceforge.net/projects/hodoku/', 'https://github.com/yoki123/hodoku', 'https://github.com/PseudoFish/Hodoku']) {
      await expect(credit.locator(`a[href="${href}"]`)).toHaveCount(1);
    }
    await reader.selectOption('dark');
    await expect(root).toHaveCSS('color-scheme', 'dark');
    const checker = page.locator('main .cta + .cta');
    await expect(checker).toHaveAttribute('href', prefix + 'sudoku-difficulty-rating/');
    expect(await root.evaluate(el => el.scrollWidth)).toBeLessThanOrEqual(320);
    await checker.click();
    await expect(page.locator('#puzzle')).toBeVisible();
    await expect(reader).toHaveValue('dark');
    await expect(root).toHaveCSS('color-scheme', 'dark');
    await reader.selectOption('light');
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto(prefix + 'learn/');
    await expect(root).toHaveCSS('color-scheme', 'light');
    await reader.selectOption('system');
    await expect(root).toHaveCSS('color-scheme', 'dark');
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(root).toHaveCSS('color-scheme', 'light');
    expect(await page.evaluate(() => localStorage.getItem('sudokui-reader-theme'))).toBeNull();
  });
}

test('a blocked preference store still allows changing the current page', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new Error('unavailable'); } });
  });
  await page.goto('/learn/');
  await page.locator('#reader-theme').selectOption('dark');
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
});

test.describe('without scripting', () => {
  test.use({ javaScriptEnabled: false, colorScheme: 'light' });

  test('the guide stays readable and has no inert control', async ({ page }) => {
    await page.goto('/hodoku/');
    await expect(page.locator('main h1')).toBeVisible();
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'light');
    await expect(page.locator('#reader-theme')).toBeHidden();
    await expect(page.locator('main .cta + .cta')).toBeVisible();
  });
});
