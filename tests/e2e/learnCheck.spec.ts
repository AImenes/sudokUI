import { test, expect, type Page } from '@playwright/test';
import { SETTLE_MS } from '../../src/ui/send';
import { gameOnBoard } from './ready';

const HARD = '1.2...6....5..1.7.6.4..7.51...3..1...6..9..3...3..6...38.2..7.5.2.5..4....6...2.8';
const snapshot = (page: Page) => page.evaluate(() => {
  const { info, cells, setAside, assisted } = JSON.parse(localStorage.getItem('sudokui-game-v1')!).state;
  return { info, cells, setAside, assisted };
});

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-03-05T12:00:00Z'));
});

for (const [path, width, height] of [
  ['/', 1366, 768], ['/nb/', 320, 568], ['/fr/', 390, 844], ['/de/', 768, 1024], ['/es/', 568, 320]
] as const) {
  test.describe(`Learn checker at ${path} ${width}×${height}`, () => {
    test.use({ viewport: { width, height }, isMobile: width < 1000, hasTouch: width < 1000 });
    test('keeps the position, focus, score and footer choice', async ({ page }) => {
      const files: string[] = [];
      const events: string[] = [];
      if (width < 1000) {
        await page.exposeFunction('receivePicture', (filename: string) => { files.push(filename); });
        await page.addInitScript(() => {
          Object.defineProperties(navigator, {
            canShare: { value: () => true },
            share: { value: async ({ files }: ShareData) => {
              await (window as Window & typeof globalThis & { receivePicture: (name: string) => Promise<void> }).receivePicture(files![0].name);
            } }
          });
        });
      }
      await page.route('**/api/**', route => {
        events.push(route.request().postData() ?? '');
        return route.fulfill({ status: 204 });
      });
      await page.goto(path);
      await gameOnBoard(page);
      const before = await snapshot(page);
      const open = page.locator('.learn-check');
      const checker = page.locator('.learn-checker');
      const current = page.locator('.current-rating');
      const box = checker.locator('textarea');
      await page.locator('.score-btn').click();
      const tick = current.locator('input[type=checkbox]');
      await expect(tick).toBeChecked();
      if (width < 1000) await open.tap();
      else await open.press('Enter');
      await expect(page.getByRole('dialog')).toHaveCount(1);
      await box.fill(HARD);
      expect(await box.evaluate(e => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(1);
      await expect(checker.locator('.rated-gauge')).toHaveCount(0);
      await checker.locator('.import-reveal').click();
      await expect(checker.locator('.import-figure')).toContainText('1148');
      const rotor = checker.locator('.rated-gauge .rotor');
      await expect(rotor).toBeVisible();
      await expect(rotor).toHaveCSS('animation-name', 'read-dial');
      const board = (await checker.locator('.import-board').boundingBox())!;
      expect((await rotor.boundingBox())!.x).toBeGreaterThan(board.x + board.width);
      await expect(checker.locator('.import-save')).toBeVisible();
      expect(await checker.evaluate(m => m.scrollWidth - m.clientWidth)).toBeLessThanOrEqual(1);
      await box.fill('incomplete');
      await expect(checker.locator('.import-save')).toBeHidden();
      await page.keyboard.press('Escape');
      await expect(open).toBeFocused();
      await open.click();
      await box.fill(HARD);
      expect(await box.evaluate(e => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(1);
      await expect(checker.locator('.rated-gauge')).toHaveCount(0);
      await checker.locator('.import-reveal').click();
      // Reveal ignores the second half of a double tap.
      await page.waitForTimeout(SETTLE_MS + 20);
      await checker.locator('.import-site input').uncheck();
      if (path === '/') await expect(checker.locator('.import-load')).toHaveText('Back to this puzzle');
      await checker.locator('.import-load').click();
      await expect(tick).not.toBeChecked();
      await expect(current.locator('.import-figure')).toContainText(String(before.info.score));
      const save = current.locator('.import-save:not([aria-disabled])');
      const filename = `hodoku-rating-easy-${before.info.score}.png`;
      if (width < 1000) {
        await save.tap();
        await expect.poll(() => files).toEqual([filename]);
      } else {
        const [file] = await Promise.all([page.waitForEvent('download'), save.click()]);
        expect(file.suggestedFilename()).toBe(filename);
      }
      expect(events.join('')).not.toContain('"rated"');
      expect(await snapshot(page)).toEqual(before);
    });
  });
}

for (const hidden of ['setting', 'surprise']) {
  test(`no checker or export leaks the score of a hidden game (${hidden})`, async ({ page }) => {
    await page.goto('/');
    await gameOnBoard(page);
    if (hidden === 'surprise') {
      await page.locator('.level-chip').click();
      await page.locator('.surprise-btn').click();
    } else {
      await page.evaluate(() => {
        const key = 'sudokui-settings-v1';
        const record = JSON.parse(localStorage.getItem(key) ?? '{"state":{},"version":3}');
        record.state.hideRating = true;
        localStorage.setItem(key, JSON.stringify(record));
      });
      await page.reload();
    }
    await expect(page.locator('.level-chip .level-hidden')).toBeVisible({ timeout: 20_000 });
    await page.locator('.menu-row button').nth(1).click();
    await expect(page.locator('.practice-search')).toBeVisible();
    await expect(page.locator('.learn-check')).toHaveCount(0);
    await page.locator('.hub-tabs button').last().click();
    await page.locator('.learn-tabs [role=tab]').last().click();
    await expect(page.locator('.learn-panel .band-table')).toBeVisible();
    await expect(page.locator('.learn-check, .current-rating')).toHaveCount(0);
  });
}

test('both rating routes work on an offline reload with the app cached', async ({ page, context }) => {
  await page.goto('/');
  await gameOnBoard(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await context.setOffline(true);
  await page.reload();
  await gameOnBoard(page);
  await page.locator('.score-btn').click();
  await expect(page.locator('.current-rating .import-save')).toBeVisible();
  await page.locator('.learn-check').click();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.locator('.learn-checker textarea').fill(HARD);
  await page.locator('.learn-checker .import-reveal').click();
  await expect(page.locator('.learn-checker .rotor')).toHaveCSS('animation-name', 'none');
  await expect(page.locator('.learn-checker .import-figure')).toContainText('1148');
  await expect(page.locator('.learn-checker .import-save')).toBeVisible();
});

for (const [lang, width, height] of [['fr', 320, 568], ['de', 375, 548]] as const) {
  test.describe(`Import on a short phone in ${lang}`, () => {
    test.use({ viewport: { width, height }, isMobile: true, hasTouch: true });
    test('the prompt and all 81 characters fit without hiding Load', async ({ page }) => {
      await page.goto(`/${lang}/`);
      await gameOnBoard(page);
      await page.locator('.menu-row button').nth(2).tap();
      const field = page.locator('.import-dialog textarea');
      const fits = async () => {
        expect(await field.evaluate(e => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(1);
        await expect(page.locator('.import-load')).toBeInViewport({ ratio: 1 });
      };
      await fits();
      await field.fill(HARD);
      await page.locator('.import-reveal').tap();
      await expect(page.locator('.rated-gauge')).toBeVisible();
      await fits();
    });
  });
}
