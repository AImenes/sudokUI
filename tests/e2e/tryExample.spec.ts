import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { EXAMPLES as Examples } from '../../src/content/examples';
import { techSlug } from '../../src/content/slugs';

const EXAMPLES: typeof Examples = JSON.parse(readFileSync('src/content/examples.json', 'utf8'));

// A reader can inspect the position before the answer even with scripts
// disabled. Neither attempt starts a game or requests a fresh puzzle.
test.use({ javaScriptEnabled: false, hasTouch: true, serviceWorkers: 'block' });

for (const lang of ['en', 'nb', 'es', 'de', 'fr']) {
  const root = lang === 'en' ? '/' : `/${lang}/`;
  for (const width of [320, 1440]) {
    test(`${lang} at ${width}px reveals the saved step in place and can hide it again`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 320 ? 568 : 900 });
      for (const tech of ['X_WING', 'XY_WING', 'SKYSCRAPER', 'MEDUSA_3D', 'UNIQUENESS_4', 'TURBOT_FISH'] as const) {
        const ex = EXAMPLES[tech]!;
        const slug = techSlug(tech);
        const path = `${root}learn/${slug}/#try-it`;
        await page.goto(path);
        const trial = page.locator('.try-step');
        const summary = trial.locator('summary').first();
        const plain = trial.locator(':scope > figure img');
        const answer = trial.locator('details figure img');
        await expect(summary).toContainText(String(ex.stepIndex + 1));
        await expect(plain).toHaveAttribute('src', `/learn/img/${slug}-position.svg`);
        await expect(answer).toBeHidden();
        await expect(trial.locator('details > p').last()).toBeHidden();
        await expect(trial.getByRole('row')).toHaveCount(10);
        // The table must be exactly the position in the fixture, including
        // every elimination made on earlier steps, in every translation.
        const expected = Array.from({ length: 81 }, (_, i) => Number(ex.values[i])
          ? [Number(ex.values[i])]
          : [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => ex.cands[i] & (1 << (d - 1))));
        const cells = await trial.locator('tbody td').allTextContents();
        expect(cells.map((text) => text.match(/[1-9]/g)?.map(Number))).toEqual(expected);
        await expect(trial.getByRole('img')).toHaveCount(1);
        await summary.focus();
        const before = await plain.boundingBox();
        await summary.press('Enter');
        await expect(answer).toBeVisible();
        await expect(answer).toHaveAttribute('src', `/learn/img/${slug}.svg`);
        await expect(trial.locator('details > p').last()).toBeVisible();
        await expect(plain).toBeHidden();
        await expect(trial.getByRole('table')).toHaveCount(0);
        expect(await answer.boundingBox()).toEqual(before);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        await expect(summary).toBeFocused();
        await summary.press('Space');
        await expect(answer).toBeHidden();
        await expect(plain).toBeVisible();
        if (width === 320) {
          await summary.tap();
          await expect(answer).toBeVisible();
          await summary.tap();
          await expect(plain).toBeVisible();
        }
        await expect(page).toHaveURL(path);
        await expect(page.locator(`a[href="${root}#practice=${tech}"]`)).toHaveCount(1);
        await expect(page.locator(`a[href="${root}#p=${ex.puzzle}"]`)).toHaveCount(1);
      }
    });
  }
}
