import { expect, test, type Page } from '@playwright/test';
import { FIRST_PUZZLE } from '../../src/content/firstPuzzle';
import { gameOnBoard } from './ready';

async function open(page: Page, prefs: Record<string, boolean> = {}, puzzle: string = FIRST_PUZZLE.puzzle) {
  await page.addInitScript((settings) => {
    localStorage.setItem('sudokui-welcomed', '1');
    if (!localStorage.getItem('sudokui-settings-v1')) {
      localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { lang: 'en', dontCount: true, ...settings }, version: 3 }));
    }
    const send = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (data: any, ...args: any[]) {
      if (data.kind === 'developerRating') sessionStorage.setItem('compared', data.puzzle);
      if (data.profile) sessionStorage.setItem('profiled', 'yes');
      return Reflect.apply(send, this, [data, ...args]);
    };
  }, prefs);
  await page.goto('/#p=' + puzzle);
  await gameOnBoard(page, puzzle);
}

async function advanced(page: Page) {
  await page.locator('.topbar .gear').click();
  await page.locator('[data-section="data"]').click();
  const dev = page.locator('.dev-tools');
  await expect(dev).not.toHaveAttribute('open');
  await dev.locator('summary').click();
  return dev.getByRole('switch');
}

test('developer mode and the comparison are separate opt-ins, remembered locally and gated together', async ({ page }) => {
  await open(page);
  const dev = page.locator('.dev-button');
  const compared = () => page.evaluate(() => sessionStorage.getItem('compared'));
  await expect(dev).toHaveCount(0);
  expect(await compared()).toBeNull();
  const switches = await advanced(page);
  await expect(switches).toHaveCount(1);
  await switches.first().click();
  await expect(switches).toHaveCount(2);
  await page.locator('.pref-done').click();
  await dev.click();
  await expect(page.locator('.dev-dialog')).toContainText('30 / 81');
  await expect(page.locator('.dev-dialog')).toContainText('Not measured');
  await expect(page.locator('.dev-comparison')).toHaveCount(0);
  expect(await compared()).toBeNull();
  await page.keyboard.press('Escape');

  await (await advanced(page)).nth(1).click();
  await page.locator('.pref-done').click();
  // the sum of sudokUI's own step prices, under its own name: never a sudokUI rating, which is another number (24 December 2026)
  await expect(dev).toContainText('Path cost 214 (dev)');
  await expect(dev).not.toContainText('sudokUI');
  expect(await compared()).toBe(FIRST_PUZZLE.puzzle);
  await expect(page.locator('.topbar .score-btn strong')).toHaveText('234');
  await dev.click();
  // the two numbers side by side, and no subtraction of one from the other
  await expect(page.locator('.dev-comparison > div')).toHaveText(['HoDoKu234', 'Path cost (dev)214']);
  await expect(page.locator('.dev-dialog')).not.toContainText(/[-−+]\s?20|sudokUI rating|official/);
  await expect(page.locator('.dev-dialog dt')).toHaveText(['Givens', 'Generation + rating', 'sudokUI steps', 'Path cost time']);
  await expect(page.locator('.dev-dialog p')).toContainText('HoDoKu’s rating is the app’s default.');
  await expect(page.locator('.dev-dialog dd').nth(2)).toHaveText('51');
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(dev).toContainText('214');
  await (await advanced(page)).first().click();
  await expect(switches).toHaveCount(1);
  await page.locator('.pref-done').click();
  await expect(dev).toHaveCount(0);
  await page.evaluate(() => sessionStorage.clear());
  await page.reload();
  await gameOnBoard(page);
  await page.locator('.topbar .level-chip').click();
  await page.locator('.level-row[data-level="Easy"]').click();
  await expect(page.locator('.new-dialog')).toHaveCount(0);
  await expect(dev).toHaveCount(0);
  expect(await compared()).toBeNull();
  expect(await page.evaluate(() => sessionStorage.getItem('profiled'))).toBeNull();
});

test('developer details stay out of hidden and Surprise games', async ({ page }) => {
  await open(page, { developerMode: true, showDevRating: true, hideRating: true });
  const dev = page.locator('.dev-button');
  await expect(page.locator('.topbar .hidden-rating')).toBeVisible();
  await expect(dev).toHaveCount(0);
  expect(await page.evaluate(() => sessionStorage.getItem('compared'))).toBeNull();
  await page.locator('.topbar .gear').click();
  await page.locator('[data-section="playing"]').click();
  await page.getByRole('switch', { name: /^Hide difficulty while playing/ }).click();
  await page.locator('.pref-done').click();
  await expect(dev).toContainText('214');
  await page.locator('.topbar .level-chip').click();
  await page.evaluate(() => {
    sessionStorage.removeItem('compared');
    const random = Math.random;
    Math.random = () => { Math.random = random; return 0; };
  });
  await page.getByRole('button', { name: 'Surprise me' }).click();
  await expect(page.locator('.topbar .hidden-rating')).toBeVisible({ timeout: 20000 });
  await expect(dev).toHaveCount(0);
  expect(await page.evaluate(() => sessionStorage.getItem('compared'))).toBeNull();
});

test('developer header fits on a phone and shows worker time only for a measured board', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await open(page, { developerMode: true, showDevRating: true });
  const dev = page.locator('.dev-button');
  await expect(dev).toContainText('214');
  await page.locator('.topbar .level-chip').click();
  await page.locator('.level-row[data-level="Easy"]').click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1')!).state.info.generation?.ms),
    { timeout: 20000 }).toBeGreaterThanOrEqual(0);
  await dev.click();
  await expect(page.locator('.dev-dialog dd').nth(1)).toHaveText(/[\d.]+ ms/);
  for (const selector of ['.topbar', '.game-meta', '.dev-dialog']) {
    expect(await page.locator(selector).evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  }
});

test('a board with no logical solution shows a dash and says there is no path cost, in place of a number', async ({ page }) => {
  // the worker's answer for a board its solver cannot finish (src/engine/worker.ts, developerRating)
  await page.addInitScript(() => {
    const send = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (data: any, ...args: any[]) {
      if (data.kind === 'developerRating') return void setTimeout(() => this.onmessage?.({ data: { id: data.id, type: 'developerRating', result: null } } as MessageEvent));
      return Reflect.apply(send, this, [data, ...args]);
    };
  });
  await open(page, { developerMode: true, showDevRating: true });
  const dev = page.locator('.dev-button');
  await expect(dev).toContainText('Path cost — (dev)');
  await dev.click();
  await expect(page.locator('.dev-comparison > div')).toHaveText(['HoDoKu234', 'Path cost (dev)—', 'No path cost available']);
  await expect(page.locator('.dev-dialog dt')).toHaveText(['Givens', 'Generation + rating']);
});

for (const lang of ['en', 'nb', 'es', 'de', 'fr'])
  test(`path cost fits a 320 px phone’s header, dialog and Settings, its number level with HoDoKu’s, in ${lang}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.addInitScript((lang) => {
      if (!localStorage.getItem('sudokui-settings-v1'))
        localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { lang, dontCount: true, langNewsSeen: true, developerMode: true, showDevRating: true }, version: 3 }));
    }, lang);
    await open(page);
    const over = (selector: string) => page.locator(selector).first().evaluate((el) => el.scrollWidth - el.clientWidth);
    const dev = page.locator('.dev-button');
    await expect(dev).toContainText('214');
    for (const selector of ['.topbar', '.dev-button']) expect(await over(selector), selector).toBeLessThanOrEqual(1);
    await dev.click();
    await expect(page.locator('.dev-dialog dd')).toHaveCount(4);
    for (const selector of ['.dev-dialog', '.dev-comparison']) expect(await over(selector), selector).toBeLessThanOrEqual(1);
    const [hodoku, path] = await page.locator('.dev-comparison strong').evaluateAll((all) => all.map((el) => el.getBoundingClientRect().top));
    expect(Math.abs(hodoku - path)).toBeLessThanOrEqual(1);
    await page.keyboard.press('Escape');
    await advanced(page);
    expect(await over('.dev-tools')).toBeLessThanOrEqual(1);
  });

for (const lang of ['en', 'nb', 'es', 'de', 'fr'])
  test(`path cost’s number is in sight at 160 px, in the header and in the details, in ${lang}`, async ({ page }) => {
    // a 320 px phone at 200%, where the longer names once pushed the number past the screen's edge
    await page.setViewportSize({ width: 160, height: 568 });
    await page.addInitScript((lang) => {
      if (!localStorage.getItem('sudokui-settings-v1'))
        localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { lang, dontCount: true, langNewsSeen: true, developerMode: true, showDevRating: true }, version: 3 }));
    }, lang);
    // four digits: HoDoKu rates it Hard 1018 (door 24 of the 2026 calendar)
    await open(page, {}, '5.3.6...2......9...6...1.5.....82....18...7.....4........876...9.......54.2.5..68');
    const dev = page.locator('.dev-button');
    await expect(dev).toContainText('998');
    const box = (await dev.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(160);
    await dev.click();
    await expect(page.locator('.dev-dialog dd')).toHaveCount(4);
    await expect(page.locator('.dev-comparison strong')).toHaveText(['1018', '998']);
    // each figure on one line, never a digit under a digit
    const lines = await page.locator('.dev-comparison strong').evaluateAll((all) =>
      all.map((el) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size;
      })
    );
    expect(lines).toEqual([1, 1]);
  });
