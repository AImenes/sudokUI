/**
 * The Norwegian name of a puzzle's HoDoKu rating, "vanskelighetsgrad"
 * (since 9 December 2026), is wider than a 160 px column: a 320 px phone
 * at 200%. Where a reader sees it, it carries soft hyphens at its
 * syllables (src/content/softHyphens.ts), which break it there on a screen
 * narrower than 360 px and never on a wider one. Here, in a real browser:
 * on the static pages and in the app's Learn and Info dialogs at 160 px
 * the word stays inside its box, broken only at a hyphen; on a desktop it
 * is whole; and a link, a tab or a switch is named by the plain word.
 */
import { test, expect, Page, Locator } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

/** a 320 px phone zoomed to 200% */
const NARROW = { width: 160, height: 320 };

/**
 * whether a word in the block would have to be cut inside itself to fit:
 * left only its spaces, hyphens and soft hyphens to break at, it overflows
 */
const cutMidWord = (block: Locator) =>
  block.evaluate((e) => {
    const was = e.style.overflowWrap;
    e.style.overflowWrap = 'normal';
    const over = e.scrollWidth > e.clientWidth + 0.5;
    e.style.overflowWrap = was;
    return over;
  });

/** the right edge of every word of the element's text that ends past `limit` */
const pastEdge = (el: Locator, limit: number) =>
  el.evaluate((e, limit) => {
    const out: string[] = [];
    const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      for (const m of (n.textContent ?? '').matchAll(/\S+/g)) {
        const r = document.createRange();
        r.setStart(n, m.index!);
        r.setEnd(n, m.index! + m[0].length);
        const right = Math.max(...[...r.getClientRects()].map((b) => b.right));
        if (right > limit + 0.5) out.push(`${m[0].replace(/\u00AD/g, '')} ends at ${Math.round(right)}`);
      }
    }
    return out;
  }, limit);

/** every long word on the page (a word with soft hyphens, from the letter after a hard hyphen) that the browser split over two lines */
const splitWords = (page: Page) =>
  page.evaluate(() => {
    const out: string[] = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      for (const m of (n.textContent ?? '').matchAll(/[a-zæøå\u00AD]*\u00AD[a-zæøå\u00AD]*/gi)) {
        const r = document.createRange();
        r.setStart(n, m.index!);
        r.setEnd(n, m.index! + m[0].length);
        const tops = new Set([...r.getClientRects()].filter((b) => b.width > 0).map((b) => Math.round(b.top)));
        if (tops.size > 1) out.push(m[0].replace(/\u00AD/g, '~'));
      }
    }
    return out;
  });

test.describe('the static pages', () => {
  test.use({ viewport: NARROW, isMobile: true, hasTouch: true });

  test('at 160 px the technique index’s link to the rating explained stays on the screen, named by its plain words', async ({ page }) => {
    await page.goto('/nb/learn/');
    const cta = page.locator('a.cta.ghost', { hasText: 'Slik regnes HoDoKu-' });
    const box = await cta.boundingBox();
    expect(box!.x + box!.width).toBeLessThanOrEqual(NARROW.width);
    await expect(cta).toHaveAttribute('aria-label', 'Slik regnes HoDoKu-vanskelighetsgraden ut');
  });

  test('at 160 px a technique page’s heading and link to the rating break only at a hyphen', async ({ page }) => {
    await page.goto('/nb/learn/x-wing/');
    const heading = page.locator('h2', { hasText: 'I en oppgaves HoDoKu-' });
    expect(await cutMidWord(heading)).toBe(false);
    expect(await cutMidWord(page.locator('p', { has: page.locator('a', { hasText: 'Slik regnes HoDoKu-' }) }))).toBe(false);
  });

  test('the rating page’s levels table names its column by the HoDoKu figure, and on a phone scrolls in its own box, never the page', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    await page.goto('/nb/sudoku-difficulty-rating/');
    const header = page.locator('[aria-labelledby=bands] th').nth(1);
    expect(await header.evaluate((e) => e.textContent!.replace(/\u00AD/g, ''))).toBe('HoDoKu-vanskelighetsgrad');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });

  test('on a desktop the word is never split, its soft hyphens off', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    for (const url of ['/nb/sudoku-difficulty-rating/', '/nb/hodoku/', '/nb/learn/glossary/', '/nb/privacy/']) {
      await page.goto(url);
      expect(await splitWords(page), url).toEqual([]);
    }
  });
});

test.describe('the app, in Norwegian', () => {
  test.use({ viewport: NARROW, isMobile: true, hasTouch: true });
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
    await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  });

  test('at 160 px, Learn’s rating tab keeps every word inside the dialog, and its tab is named by the plain word', async ({ page }) => {
    await page.goto('/nb/#learn=rating');
    const dialog = page.getByRole('dialog', { name: 'Lær' });
    await expect(dialog.locator('.learn-lead')).toBeVisible();
    const edge = await dialog.evaluate((e) => e.getBoundingClientRect().right);
    for (const sel of ['.learn-lead', '.learn-points dt', '.learn-points dd'])
      for (const el of await dialog.locator(sel).all()) expect(await pastEdge(el, edge), sel).toEqual([]);
    const tab = dialog.getByRole('tab', { name: 'HoDoKu-vanskelighetsgrad', exact: true });
    await expect(tab).toHaveAttribute('aria-selected', 'true');
    await expect(tab).toHaveAttribute('aria-label', 'HoDoKu-vanskelighetsgrad');
  });

  test('at 160 px, Info’s link to the rating explained keeps inside the dialog’s padding, named by its plain words', async ({ page }) => {
    await page.goto('/nb/');
    await page.getByRole('button', { name: 'Slik spiller du, moduser og hurtigtaster' }).first().click();
    const dialog = page.getByRole('dialog');
    const link = dialog.getByRole('button', { name: 'Slik regnes HoDoKu-vanskelighetsgraden ut, i detalj', exact: true });
    await link.scrollIntoViewIfNeeded();
    const inner = await dialog.locator('.dialog-note', { has: page.getByRole('button', { name: 'Slik regnes HoDoKu-vanskelighetsgraden ut, i detalj', exact: true }) }).evaluate((e) => {
      const r = e.getBoundingClientRect();
      return { left: r.left, right: r.right };
    });
    const box = (await link.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(inner.left - 0.5);
    expect(box.x + box.width).toBeLessThanOrEqual(inner.right + 0.5);
  });

  test('a switch whose words may break is named by its plain words', async ({ page }) => {
    await page.goto('/nb/');
    await page.getByRole('button', { name: 'Innstillinger' }).first().click();
    const row = page.getByRole('dialog', { name: 'Innstillinger' }).locator('label.setting-row', { hasText: 'Skjul vanskelig' });
    const name = await row.getByRole('switch').getAttribute('aria-label');
    expect(name).toMatch(/^Skjul vanskelighetsgraden under spillet Verken nivå eller HoDoKu-vanskelighetsgrad før du har løst oppgaven\./);
    expect(name).not.toContain('\u00AD');
  });
});
