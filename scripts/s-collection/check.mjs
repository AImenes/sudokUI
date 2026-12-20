// Run with node after generating the example. No network or client script.
import { chromium } from '@playwright/test';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';

const browser = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || undefined });
try {
  const requests = [];
  const page = await browser.newPage({ javaScriptEnabled: false, offline: true });
  page.on('request', request => { if (!request.url().startsWith('file:')) requests.push(request.url()); });
  await page.setContent(readFileSync(process.argv[2], 'utf8'));
  for (const [width, height, colorScheme] of [[320, 568, 'dark'], [390, 844, 'light'], [768, 1024, 'light'], [1280, 860, 'dark']]) {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ colorScheme });
    for (const name of ['Easy', 'Medium', 'Hard', 'Unfair', 'Extreme']) {
      await page.locator(`label[for="level-${name}"]`).click();
      assert.equal(await page.locator('.results:visible').count(), 1);
      assert.equal(await page.locator(`.${name} tbody tr:visible`).count(), 50);
      const overflow = await page.evaluate(() => [document.documentElement, ...document.querySelectorAll('label, .wide, th, td')]
        .filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.tagName));
      assert.deepEqual(overflow, [], `Overflow at ${width}px on ${name}`);
      if (process.argv[3] && name === 'Easy')
        await page.screenshot({ path: `${process.argv[3]}/S-admin-${width}.png` });
    }
    const summary = page.locator('.collection > summary');
    await summary.click();
    assert.equal(await page.locator('table:visible').count(), 0);
    await summary.press('Enter');
    assert.equal(await page.locator('.Extreme table:visible').count(), 1);
    await page.locator('#level-Extreme').focus();
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.locator('.Unfair table:visible').count(), 1);
    console.log(`Passed ${width} × ${height} (${colorScheme})`);
  }
  assert.deepEqual(requests, []);
} finally {
  await browser.close();
}
