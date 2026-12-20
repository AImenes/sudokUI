import { expect, test, type Page } from '@playwright/test';
import { PNG } from 'pngjs';
import { gameOnBoard } from './ready';

// The native status bar in the supplied 15 Pro screenshot occupies the
// first 59 CSS px. Chromium can check our 393×793 viewport, not the blur.
const puzzle = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
test.use({ viewport: { width: 393, height: 793 }, hasTouch: true, isMobile: true, serviceWorkers: 'block', contextOptions: { reducedMotion: 'reduce' } });

async function open(page: Page, installed: boolean) {
  await page.clock.setFixedTime(new Date(2026, 11, 20, 15));
  await page.addInitScript(standalone => {
    Object.defineProperty(navigator, 'standalone', { value: standalone });
    localStorage.setItem('sudokui-welcomed', '1');
    localStorage.setItem('sudokui-settings-v1', JSON.stringify({
      version: 3, state: { lang: 'nb', theme: 'night', themePicked: true, appFont: 'dm', font: 'dm', buttonStyle: 'regular', fitAssist: true }
    }));
  }, installed);
  await page.goto('/nb/#p=' + puzzle);
  await gameOnBoard(page, puzzle);
  await page.evaluate(() => document.fonts.ready);
}

for (const installed of [false, true]) {
  test(`Norwegian phone header in ${installed ? 'an iOS Home Screen launch' : 'a browser tab'}`, async ({ page }) => {
    await open(page, installed);
    const mark = page.locator('.brand-mark');
    const top = async () => (await mark.boundingBox())!.y;
    expect(Math.round(await top())).toBe(installed ? 34 : 10);
    expect((await page.locator('svg.board').boundingBox())!.width).toBe(373);
    await expect(page.locator('.menu-row')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.app-footer .dedication')).toBeInViewport({ ratio: 1 });
    await page.setViewportSize({ width: 375, height: 647 });
    expect(Math.round(await top())).toBe(10);
    await expect(page.locator('.assist-zone')).toBeInViewport({ ratio: 1 });
    await page.setViewportSize({ width: 844, height: 390 });
    expect(await top()).toBeLessThan(20);
  });
}

test('New and Learn keep a continuous top rule across their sticky titles', async ({ page }) => {
  await open(page, true);
  for (const [index, name] of ['new', 'learn'].entries()) {
    await page.locator('.menu-row button').nth(index).tap();
    const dialog = page.locator(`.modal.${name}-dialog`);
    await expect(dialog).toBeVisible();
    for (const scroll of [0, 205]) {
      await dialog.evaluate((el, top) => { el.scrollTop = top; }, scroll);
      expect(await dialog.evaluate(el => el.scrollTop)).toBe(scroll);
      const rect = (await dialog.boundingBox())!;
      const shot = PNG.sync.read(await page.screenshot({ scale: 'css' }));
      const pixel = (x: number, y: number) => {
        const start = (Math.round(rect.y + y) * shot.width + Math.round(rect.x + x)) * 4;
        return [...shot.data.subarray(start, start + 3)];
      };
      const mid = rect.width / 2;
      expect(pixel(mid, 0)).not.toEqual(pixel(mid, 4));
      expect(pixel(mid, 0)).toEqual(pixel(0, 30));
    }
    await page.keyboard.press('Escape');
  }
});
