import { expect, test, type Page } from '@playwright/test';

test.use({ hasTouch: true, isMobile: true, serviceWorkers: 'block' });

async function visit(page: Page, lang = 'en') {
  await page.clock.setFixedTime(new Date('2027-03-05T12:00:00Z'));
  await page.route('**/api/**', (route) => route.fulfill({ status: 204 }));
  await page.goto(lang === 'en' ? '/' : `/${lang}/`);
  await expect(page.locator('svg.board text').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

const toggle = (page: Page) => page.locator('.zone-fold');

for (const lang of ['en', 'nb', 'es', 'de', 'fr']) {
  test(`Assist fits the screen until a player chooses in ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await visit(page, lang);
    for (const [width, height, open] of [[320, 568, false], [360, 640, false], [375, 667, false], [390, 844, true], [412, 839, true], [320, 568, false]] as const) {
      await page.setViewportSize({ width, height });
      await expect(toggle(page)).toHaveAttribute('aria-expanded', String(open));
      await expect(page.locator('.menu-row')).toBeInViewport({ ratio: 0.99 });
      await expect(page.locator('.num-btn').last()).toBeInViewport({ ratio: 1 });
      await expect(page.locator('.layout')).toHaveJSProperty('scrollTop', 0);
      expect((await page.locator('.num-btn').first().boundingBox())!.height).toBeGreaterThanOrEqual(44);
      expect(await page.evaluate(() => localStorage.getItem('sudokui-assist-folded'))).toBeNull();
    }
    const before = await page.locator('.mode-row').boundingBox();
    await page.locator('.hide-btn').tap();
    const note = (await page.locator('.marks-hidden').boundingBox())!;
    expect(await page.locator('.mode-row').boundingBox()).toEqual(before);
    expect(note.y + note.height).toBeLessThanOrEqual(before!.y);
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(toggle(page)).toHaveCount(0);
    await expect(page.locator('#assist-buttons')).toBeVisible();
    await page.setViewportSize({ width: 320, height: 568 });
    await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(page.locator('.zone-hint')).toBeVisible();
  });
}

test('opening or folding Assist explicitly survives reloads and changes of screen size', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await visit(page);
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false');
  const key = page.locator('.num-btn').first();
  const at = await key.boundingBox();
  await toggle(page).tap();
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
  expect(await key.boundingBox()).toEqual(at);
  await page.reload();
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
  await toggle(page).tap();
  await page.setViewportSize({ width: 430, height: 932 });
  await page.reload();
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'false');
});

test('a returning player without a stored fold key keeps the box open', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { theme: 'dark' }, version: 2 })));
  await visit(page);
  await expect(toggle(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#assist-buttons')).toBeVisible();
});
