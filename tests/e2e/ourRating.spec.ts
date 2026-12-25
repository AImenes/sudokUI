/**
 * The article about sudokUI's own rating (/sudokui-rating/; its copy,
 * src/content/landing.ts, its page, src/content/learnPages.ts landingPage),
 * in a real browser: it opens in every language, every link of it inside
 * the site leads to a page and a place that exist, the way there from the
 * rating page and back works, its table draws its figures to scale, and it
 * fits the screen from 160 to 900 px and reads on its ground, light and
 * dark. Its figures and where its links to GitHub lead: tests/ourRating.test.ts.
 */
import { test, expect, Page } from '@playwright/test';
import { OUR_RATING_LINKS, PAIRS_IN_ORDER } from '../../src/content/landing';
import { LANGS, L, say, inksOf } from './rateBox';

test.use({ serviceWorkers: 'block' });

const main = (page: Page) => page.locator('main');

for (const lang of LANGS) {
  test(`${lang}: the article opens in its language, and every link in it inside the site leads somewhere`, async ({ page, request }) => {
    const failed: string[] = [];
    page.on('pageerror', (e) => failed.push(e.message));
    const answer = await page.goto(L[lang].article);
    expect(answer!.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(main(page).getByRole('heading', { level: 1 })).toContainText('sudokUI');
    expect(await main(page).getByRole('heading', { level: 2 }).count()).toBeGreaterThanOrEqual(8);
    // no name left where a link should be
    expect(await main(page).innerText()).not.toMatch(/\{\w+\}/);
    // inside the site: the page is there, and the place on it
    const hrefs = await main(page).locator('a[href]').evaluateAll((all) => all.map((a) => a.getAttribute('href')!));
    const inside = [...new Set(hrefs.filter((h) => /^[/#]/.test(h)))];
    expect(inside.length).toBeGreaterThanOrEqual(5);
    for (const href of inside) {
      const to = new URL(href, page.url());
      const res = await request.get(to.pathname);
      expect(res.status(), href).toBe(200);
      const html = await res.text();
      expect(html, href).toContain(`<html lang="${lang}"`);
      if (to.hash && to.pathname !== L[lang].app) expect(html, href).toContain(`id="${to.hash.slice(1)}"`);
    }
    // to GitHub: the code and the documents, each named, and nowhere else outside
    const outside = hrefs.filter((h) => !/^[/#]/.test(h));
    expect(outside.sort()).toEqual(Object.values(OUR_RATING_LINKS).map((l) => l.href).sort());
    for (const { label, href } of Object.values(OUR_RATING_LINKS)) await expect(main(page).locator(`a[href="${href}"]`)).toHaveText(label);
    // the way from the rating page here, and back again
    await page.goto(L[lang].path);
    await page.locator(`main a[href="${L[lang].article}"]`).first().click();
    await expect.poll(() => new URL(page.url()).pathname).toBe(L[lang].article);
    await main(page).locator(`a[href="${L[lang].path}"]`).first().click();
    await expect.poll(() => new URL(page.url()).pathname).toBe(L[lang].path);
    await expect(page.locator('#puzzle')).toBeVisible();
    expect(failed).toEqual([]);
  });
}

test('the line of languages leads to the same article in each', async ({ page }) => {
  await page.goto(L.en.article);
  for (const lang of [...LANGS.slice(1), 'en'] as const) {
    await page.locator(`nav.langs a[hreflang="${lang}"]`).click();
    await expect.poll(() => new URL(page.url()).pathname).toBe(L[lang].article);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
  }
});

test('the table: each rating’s row with its figures, a bar as long as its figure, and the line at half; read out, the figures alone', async ({ page }) => {
  for (const lang of LANGS) {
    await page.goto(L[lang].article);
    const table = main(page).getByRole('table');
    await expect(table).toHaveCount(1);
    await expect(table).toHaveAccessibleName(/.+/);
    await expect(table.getByRole('columnheader')).toHaveCount(2);
    for (const [i, { name, shares }] of PAIRS_IN_ORDER.entries()) {
      const row = table.getByRole('row').nth(i + 1);
      await expect(row.getByRole('rowheader')).toHaveText(name);
      await expect(row.getByRole('cell')).toHaveText(shares.map((n) => say(lang, '{p}%', { p: n })));
      const bars = await row.locator('.bar').evaluateAll((all) =>
        all.map((bar) => {
          const whole = bar.getBoundingClientRect();
          const half = getComputedStyle(bar, '::after');
          return { share: (100 * bar.querySelector('i')!.getBoundingClientRect().width) / whole.width, half: (100 * parseFloat(half.left)) / whole.width, width: whole.width, hidden: bar.getAttribute('aria-hidden') };
        })
      );
      bars.forEach((bar, j) => {
        expect(bar.share, `${lang} ${name}`).toBeCloseTo(shares[j], 0);
        expect(bar.half, `${lang} ${name}`).toBeCloseTo(50, 0);
        expect(bar.width).toBeGreaterThan(60);
        expect(bar.hidden).toBe('true');
      });
    }
  }
});

for (const lang of LANGS) {
  test(`${lang}: the article fits the screen at 160, 320, 390 and 900 px, the page never scrolls sideways, and it reads on its ground, light and dark`, async ({ page }) => {
    for (const colorScheme of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme });
      await page.setViewportSize({ width: 160, height: 700 });
      await page.goto(L[lang].article);
      for (const width of [160, 320, 390, 900]) {
        await page.setViewportSize({ width, height: 700 });
        const past = await page.evaluate(() => {
          const out: string[] = [];
          for (const e of document.querySelectorAll<HTMLElement>('main *')) {
            const r = e.getBoundingClientRect();
            // (the table scrolls in a box of its own where its words are wider than the page)
            if (!e.closest('.table-scroll table') && r.width && r.right > window.innerWidth + 0.5) out.push(`${e.tagName} "${(e.textContent ?? '').trim().slice(0, 30)}"`);
          }
          return { out, wide: document.documentElement.scrollWidth };
        });
        expect(past.out, `${width} px, ${colorScheme}`).toEqual([]);
        expect(past.wide, `${width} px, ${colorScheme}`).toBeLessThanOrEqual(width);
      }
      const { ground, words } = await inksOf(page, 'main');
      expect(words.length).toBeGreaterThan(50);
      expect(words.filter((w) => w.contrast < 4.5), colorScheme).toEqual([]);
      expect(ground > 0.5).toBe(colorScheme === 'light');
    }
  });
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('the article is all there', async ({ page }) => {
    await page.goto(L.en.article);
    await expect(main(page).getByRole('table')).toBeVisible();
    await expect(main(page).getByRole('link', { name: 'sudokui_rating.py' })).toBeVisible();
  });
});
