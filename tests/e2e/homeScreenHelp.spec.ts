import { expect, test } from '@playwright/test';

const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1';

for (const [width, height, prefix] of [[320, 568, '/nb/'], [390, 844, '/'], [820, 1180, '/fr/']] as const) {
  test.describe(`Apple browser tab at ${width}px`, () => {
    test.use({ viewport: { width, height }, isMobile: true, hasTouch: true,
      userAgent: width === 820 ? 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Safari/605.1.15' : iphone });

    test('the guide opens on request in Settings and Help and never covers the board', async ({ page }) => {
      if (width === 820) await page.addInitScript(() => {
        Object.defineProperties(navigator, { platform: { value: 'MacIntel' }, maxTouchPoints: { value: 5 } });
      });
      await page.goto(prefix);
      const guide = page.locator('.home-screen-help');
      await expect(page.locator('svg.board text').first()).toBeVisible();
      await expect(guide).toHaveCount(0);
      for (const trigger of ['.topbar .gear', '.topbar button:has(+ .gear)']) {
        await page.locator(trigger).tap();
        await expect(guide.locator('summary')).toBeInViewport();
        await expect(guide.locator('ol')).toBeHidden();
        await guide.locator('summary').tap();
        await expect(guide.locator('ol')).toBeVisible();
        await expect(guide.locator('li')).toHaveCount(3);
        await expect(guide.locator('li').first()).toContainText('Safari');
        expect(await guide.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
        await page.keyboard.press('Escape');
        await expect(guide).toHaveCount(0);
      }
    });
  });
}

test.describe('installed Apple web app', () => {
  test.use({ userAgent: iphone });
  test('does not ask to be installed again', async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
    await page.goto('/');
    await page.locator('.gear').click();
    await expect(page.locator('.settings-dialog')).toBeVisible();
    await expect(page.locator('.home-screen-help')).toHaveCount(0);
  });
});
