import { expect, test, type Page } from '@playwright/test';
import { PNG } from 'pngjs';
import { gameOnBoard } from './ready';

// The native status bar in the supplied 15 Pro screenshot occupies the
// first 59 CSS px. Chromium can check our 393×793 viewport, not the blur.
const puzzle = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
test.use({ viewport: { width: 393, height: 793 }, hasTouch: true, isMobile: true, serviceWorkers: 'block', contextOptions: { reducedMotion: 'reduce' } });

async function open(page: Page, installed: boolean) {
  await page.clock.setFixedTime(new Date(2026, 11, 20, 15));
  await page.addInitScript(({ standalone, phone }) => {
    Object.defineProperty(navigator, 'standalone', { value: standalone });
    // the phone's own screen: in the app the page starts 59 px down it, under the status bar
    if (phone) Object.defineProperty(window, 'screen', { value: { width: 393, height: 852 } });
    localStorage.setItem('sudokui-welcomed', '1');
    localStorage.setItem('sudokui-settings-v1', JSON.stringify({
      version: 3, state: { lang: 'nb', theme: 'night', themePicked: true, appFont: 'dm', font: 'dm', buttonStyle: 'regular', fitAssist: true }
    }));
  }, { standalone: installed, phone: page.viewportSize()!.width === 393 });
  await page.goto('/nb/#p=' + puzzle);
  await gameOnBoard(page, puzzle);
  await page.evaluate(() => document.fonts.ready);
}

for (const installed of [false, true]) {
  test(`Norwegian phone header in ${installed ? 'an iOS Home Screen launch' : 'a browser tab'}`, async ({ page }) => {
    await open(page, installed);
    const mark = page.locator('.brand-mark');
    const top = async () => (await mark.boundingBox())!.y;
    expect(Math.round(await top())).toBe(installed ? 26 : 10);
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

// The owner's phone, 28 December 2026: turned on its side and back, the bar
// stood above the screen. Chromium moves no page by itself, so what iOS
// leaves behind is made here: an offset of the page, and a page that reaches
// up behind the status bar.
test('turned on its side and back, the top bar stands where it stood', async ({ page }) => {
  await open(page, true);
  const top = async () => Math.round((await page.locator('.brand-mark').boundingBox())!.y);
  const push = (by: number) => page.evaluate((px) => {
    document.documentElement.style.height = `${innerHeight + px}px`;
    window.scrollTo(0, px);
  }, by);
  const before = await top();
  expect(before).toBe(26);
  await page.setViewportSize({ width: 852, height: 393 });
  await push(80);
  await page.setViewportSize({ width: 393, height: 793 });
  await push(80);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect.poll(top).toBe(before);
  // behind the status bar, as tall as the screen: down by the bar's own height
  await page.evaluate(() => { document.documentElement.style.height = ''; });
  await page.setViewportSize({ width: 393, height: 852 });
  await expect.poll(top).toBe(before - 5 + 59);
  // and under it again
  await page.setViewportSize({ width: 393, height: 793 });
  await expect.poll(top).toBe(before);
});

test('the page stays where iOS moved it for a text field, until the field is left', async ({ page }) => {
  await open(page, false);
  await page.evaluate(() => {
    const field = document.createElement('input');
    field.id = 'field';
    document.body.append(field);
    field.focus({ preventScroll: true });
    document.documentElement.style.height = `${innerHeight + 80}px`;
    window.scrollTo(0, 80);
  });
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => scrollY)).toBe(80);
  await page.evaluate(() => document.getElementById('field')!.blur());
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});

test.describe('an iPad on its side', () => {
  test.use({ viewport: { width: 1180, height: 796 } });
  test('an app on its Home Screen keeps the bar a little further down, and the board still clears the foot of the window', async ({ page }) => {
    const places = async () => [(await page.locator('.brand-mark').boundingBox())!.y, (await page.locator('svg.board').boundingBox())!].map((x) => (typeof x === 'number' ? Math.round(x) : Math.round(x.y + x.height)));
    await open(page, false);
    const [tabMark, tabFoot] = await places();
    page = await page.context().newPage();
    await open(page, true);
    const [mark, foot] = await places();
    expect(mark - tabMark).toBe(12);
    expect(Math.abs(foot - tabFoot)).toBeLessThanOrEqual(1);
  });
});
