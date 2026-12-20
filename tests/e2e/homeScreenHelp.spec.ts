import { expect, test } from '@playwright/test';

const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1';

const android = 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36';
for (const [width, height, prefix, browser] of [
  [320, 568, '/nb/', iphone], [390, 844, '/', iphone],
  [820, 1180, '/fr/', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Safari/605.1.15'],
  [360, 740, '/de/', android], [412, 915, '/es/', android]
] as const) {
  test.describe(`Mobile browser tab at ${width}px`, () => {
    test.use({ viewport: { width, height }, isMobile: true, hasTouch: true,
      userAgent: browser });

    test('the guide opens on request in Settings and Help and never covers the board', async ({ page }) => {
      if (width === 820) await page.addInitScript(() => {
        Object.defineProperties(navigator, { platform: { value: 'MacIntel' }, maxTouchPoints: { value: 5 } });
      });
      await page.goto(prefix);
      const guide = page.locator('.home-screen-help');
      await expect(page.locator('svg.board text').first()).toBeVisible();
      await expect(guide).toHaveCount(0);
      for (const trigger of ['.topbar .gear', '.topbar .gear', '.topbar button:has(+ .gear)']) {
        await page.locator(trigger).tap();
        if (trigger !== '.topbar .gear') await page.locator('.help-chip').last().tap();
        await expect(guide.locator('summary')).toBeInViewport();
        if (trigger === '.topbar .gear') {
          await expect(page.locator('.pref-index > .home-screen-help:first-child')).toBeVisible();
        }
        if (prefix === '/') await expect(guide.locator('summary')).toHaveText('Install app');
        await expect(guide).not.toHaveAttribute('open');
        await expect(guide.locator('ol:visible')).toHaveCount(0);
        await guide.locator('summary').tap();
        await expect(guide.locator('ol:visible')).toHaveCount(2);
        await expect(guide.locator('li')).toHaveCount(6);
        await expect(guide.locator('ol')).toContainText(browser === android ? ['Chrome', 'Safari'] : ['Safari', 'Chrome']);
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
