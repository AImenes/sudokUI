import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test, expect } from '@playwright/test';

// Render the Worker in Node with the fake data. Never ask for access to /admin.
let html: string;
test.beforeAll(({}, info) => {
  const output = info.outputPath('admin-sample.html');
  const cli = fileURLToPath(import.meta.resolve('vite-node/cli'));
  execFileSync(process.execPath, [cli, 'scripts/admin-preview.ts', output]);
  html = readFileSync(output, 'utf8');
});

for (const [width, height, colorScheme] of [[320,568,'dark'],[390,844,'light'],[768,1024,'light'],[1366,768,'dark']] as const) {
  test.describe(`private report at ${width}px`, () => {
    test.use({ viewport: {width, height}, colorScheme, javaScriptEnabled: false, hasTouch: width < 1000 });
    test('comparisons, navigation, tables and manual export work offline without script', async ({ page }) => {
      // Open every large reference table and check jump targets at each size.
      // A full pass with Playwright traces can take over 30s on a busy runner.
      test.slow();
      const requests: string[] = [];
      page.on('request', r => requests.push(r.url()));
      await page.context().setOffline(true);
      await page.setContent(html);
      const panels = page.locator('.metric-panel:visible');
      for (const id of ['starts', 'finishes', 'landings', 'ratings']) {
        const label = page.locator(`label[for="metric-${id}"]`);
        if (width < 1000) await label.tap();
        else await label.click();
        await expect(panels).toHaveCount(1);
        await expect(panels).toHaveAttribute('id', 'panel-'+id);
        await expect(panels.locator('.pair')).toHaveCount(7);
        expect(await panels.locator('.mix').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
      }
      await page.locator('#metric-ratings').focus();
      await page.keyboard.press('ArrowLeft');
      await expect(panels).toHaveAttribute('id','panel-landings');
      await page.locator('.tools > summary').click();
      await page.locator('#page-text-box summary').click();
      await expect(page.locator('#page-text')).toHaveValue(/Chart: Starts, recent\/previous/);
      await expect(page.locator('#page-text')).toHaveValue(/Which rating predicted the longer solve/);
      await expect(page.locator('#page-text')).toHaveValue(/Installed web app over four weeks/);
      await expect(page.locator('#page-text')).toHaveValue(/New and imported puzzles only/);
      await expect(page.locator('#page-text')).toHaveValue(/Coverage by puzzle level/);
      await page.locator('.tools > summary').click();
      await expect(page.locator('.jump-strip a')).toHaveCount(4);
      for (const target of ['youtube', 'picks', 'preferences', 'rating-evidence']) {
        const link = page.locator('.jump-strip a, .rating-link').and(page.locator(`[href="#${target}"]`)).first();
        if (width < 1000) await link.tap();
        else await link.click();
        const box = (await page.locator('#' + target).boundingBox())!;
        const nav = (await page.locator('.toc').boundingBox())!;
        expect(box.y).toBeGreaterThanOrEqual(nav.y + nav.height - 1);
        expect(box.y).toBeLessThan(height / 2);
      }
      for (const id of ['preferences', 'picks']) await expect(page.locator('#' + id)).toContainText('Last 28 whole UTC days');
      await expect(page.locator('#preferences .measure')).toHaveCount(4);
      await expect(page.locator('#picks li').first()).toContainText('By level');
      await expect(page.locator('#youtube .video-summary')).toContainText('recognised video tag');
      const chart = page.locator('.intervals').first();
      await expect(chart.locator('.scale .dot')).toHaveCount(3);
      const comparison = page.locator('.rating-pairs').first();
      const values = await chart.locator('strong').allTextContents();
      for (const value of values) await expect(comparison.locator('tbody tr').first()).toContainText(value);
      await expect(comparison).toBeVisible();
      for (const name of ['sudokUI', 'SE', 'HoDoKu']) await expect(comparison.locator('th').filter({ hasText: name })).toHaveCount(1);
      await expect(comparison).toContainText(/\d+\.\d%/);
      expect(await comparison.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
      await expect(page.locator('.rating-twos').first()).toContainText('The times cannot tell the two apart yet');
      for (const target of ['today', 'play', 'tables', 'overview']) {
        await page.locator(`.toc a[href="#${target}"]`).click();
        const heading = await page.locator('#'+target+' h2').first().boundingBox();
        const nav = (await page.locator('.toc').boundingBox())!;
        expect(heading!.y).toBeGreaterThanOrEqual(nav.y + nav.height - 1);
      }
      for (const label of ['Installed web app over four weeks', 'New and imported puzzles only', 'Daily two at a time', 'Coverage by puzzle level']) {
        await page.locator('details.rest > summary').filter({ hasText: label }).click();
      }
      await expect(page.locator('.platform-table:visible')).toHaveCount(2);
      await expect(page.locator('.levels-table:visible')).toHaveCount(2);
      await expect(page.locator('.rating-coverage tbody tr:visible')).toHaveCount(5);
      for (const summary of await page.locator('details.ref > summary').all()) await summary.click();
      const overflow = await page.evaluate(() => [document.documentElement, ...document.querySelectorAll('section, .comparison, .jump-strip, .jump-strip a, .report-card, .intervals > div, .toc, .tiles > div, .focus-table, .rating-pairs, .rating-twos, .ref')]
        .filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.id || el.className || el.tagName));
      expect(overflow).toEqual([]);
      expect(requests).toEqual([]);
    });
  });
}
