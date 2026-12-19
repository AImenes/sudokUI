import { expect, test, type Page } from '@playwright/test';

const puzzle = '..9347.1..24......57........4627......75.46......6914........75......89..9.1254..';

async function open(page: Page, root = '/') {
  await page.clock.setFixedTime(new Date('2026-10-20T12:00:00Z'));
  await page.addInitScript(() => {
    localStorage.setItem('sudokui-welcomed', '1');
    // A player returning with a board preference saved before app fonts existed.
    if (!localStorage.getItem('sudokui-settings-v1')) {
      localStorage.setItem('sudokui-settings-v1', JSON.stringify({
        state: { font: 'mono', theme: 'dark', themePicked: true, langNewsSeen: true }, version: 2
      }));
    }
  });
  await page.goto(`${root}#p=${puzzle}`);
  await expect(page.locator('svg.board text').first()).toBeVisible();
}

for (const [width, height, path] of [[320, 568, '/fr/'], [1366, 768, '/']] as const) {
  test(`the build links sit left of the dedication and match Settings at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, path);
    const footer = page.locator('.app-footer');
    await footer.scrollIntoViewIfNeeded();
    await expect(footer.locator('nav,button')).toHaveCount(0);
    const label = footer.locator('.dedication');
    await expect(label).toContainText('thth');
    const version = footer.getByRole('link').first();
    const tag = await version.innerText();
    expect(tag).toMatch(/^v\d+\.\d+\.\d+/);
    await expect(version).toHaveAttribute('href', `https://github.com/AImenes/sudokUI/releases/tag/${tag}`);
    const links = await footer.locator('a').evaluateAll((anchors) => anchors.map(a => (a as HTMLAnchorElement).href));
    if (links.length === 2) {
      const revision = footer.getByRole('link').last();
      const short = await revision.innerText();
      expect(short).toMatch(/^[a-f0-9]{7}$/);
      expect(links[1]).toMatch(/^https:\/\/github\.com\/AImenes\/sudokUI\/commit\/[0-9a-f]{7,40}$/);
      expect(links[1].split('/').pop()!.startsWith(short)).toBe(true);
    }
    const left = (await footer.locator('.build-links').boundingBox())!;
    const right = (await label.boundingBox())!;
    expect(left.x + left.width).toBeLessThan(right.x);
    expect(Math.abs(left.y + left.height / 2 - right.y - right.height / 2)).toBeLessThan(2);
    const muted = await label.evaluate(el => getComputedStyle(el).color);
    for (const link of await footer.locator('a').all()) await expect(link).toHaveCSS('color', muted);
    await page.locator('.topbar .gear').click();
    const settings = page.locator('.settings-dialog');
    await expect(settings.locator('.project-links > *')).toHaveCount(4);
    await expect(settings.locator('.project-links a[href$="/issues"]')).toHaveCount(1);
    expect(await settings.locator('.build-links a').evaluateAll((anchors) =>
      anchors.map(a => (a as HTMLAnchorElement).href))).toEqual(links);
  });
}

test('app and board typefaces can be chosen independently offline and survive a relaunch', async ({ page, context }) => {
  await open(page);
  await expect(page.locator('html')).toHaveAttribute('data-font', 'mono');
  await expect(page.locator('html')).toHaveAttribute('data-app-font', 'classic');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await context.setOffline(true);
  await page.reload();
  const boardDigit = page.locator('svg.board text').first();
  await expect(boardDigit).toHaveCSS('font-family', /monospace/);
  const ui = page.locator('body');
  const original = await ui.evaluate(el => getComputedStyle(el).fontFamily);
  await page.locator('.topbar .gear').click();
  const options = page.locator('.settings-dialog .font-options');
  await expect(options.first().locator('button')).toHaveCount(7);
  await options.first().getByRole('button', { name: 'Bitter' }).click();
  await expect(boardDigit).toHaveCSS('font-family', /Bitter/);
  await expect(ui).toHaveCSS('font-family', original);
  await options.last().getByRole('button', { name: 'DM Sans' }).click();
  await expect(ui).toHaveCSS('font-family', /DM Sans/);
  await expect(boardDigit).toHaveCSS('font-family', /Bitter/);
  await page.reload();
  await expect(ui).toHaveCSS('font-family', /DM Sans/);
  await expect(boardDigit).toHaveCSS('font-family', /Bitter/);
  expect(await page.evaluate(async () => {
    const faces = await Promise.all([document.fonts.load('600 18px Bitter', '1478'), document.fonts.load('16px "DM Sans"')]);
    return faces.every(list => list.length > 0 && list.every(f => f.status === 'loaded'));
  })).toBe(true);
});

for (const [root, label] of [
  ['/', 'Fill once'], ['/nb/', 'Fyll én gang'], ['/es/', 'Rellenar una vez'],
  ['/de/', 'Einmal füllen'], ['/fr/', 'Remplir une fois']
]) {
  test(`both candidate actions fit and have distinct touch targets in ${root}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await open(page, root);
    const row = page.locator('#assist-buttons .candidate-row');
    const fill = row.getByRole('button', { name: label, exact: true });
    await fill.scrollIntoViewIfNeeded();
    const a = (await row.locator('button[aria-pressed]').boundingBox())!;
    const f = (await fill.boundingBox())!;
    expect(f.y).toBeCloseTo(a.y, 0);
    expect(f.width).toBeGreaterThanOrEqual(44);
    expect(f.height).toBeGreaterThanOrEqual(44);
    expect(a.width).toBeGreaterThan(f.width);
    expect(a.x + a.width).toBeLessThan(f.x);
    expect(f.x + f.width).toBeLessThanOrEqual(320);
    expect(await row.locator('button').evaluateAll(buttons => buttons.every(b => b.scrollWidth <= b.clientWidth + 1))).toBe(true);
    if (root === '/') {
      const order = page.locator('#assist-buttons .action-row').first().locator('button > span:last-child');
      await expect(order).toHaveText(['Check', 'Hint', 'Scan', 'Steps', 'Chain']);
      await fill.click();
      await page.getByRole('button', { name: 'Use Fill once' }).click();
      await expect(row.locator('button[aria-pressed]')).toHaveAttribute('aria-pressed', 'false');
    }
  });
}
