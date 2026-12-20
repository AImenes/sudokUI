/**
 * The static pages (src/content/learnPages.ts, written into dist/ by
 * scripts/build-learn.ts) in a real browser, on a phone: every address in
 * the sitemap fits the screen at 320, 360 and 390 px with nothing to scroll
 * sideways (WCAG 1.4.10, Reflow), a worked example's legend wraps inside
 * its column, the rating page's tables scroll in boxes of their own (the
 * page never does), and the brand link and the language line carry the
 * names a screen reader announces.
 */
import { test, expect, Page, Locator } from '@playwright/test';
import { HOME_LANGS, homePath } from '../../src/content/home';

const WIDTHS = [320, 360, 390];

test.use({ viewport: { width: 320, height: 740 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });

/** what makes the page wider than the screen: the element that reaches furthest right */
const tooWide = (page: Page, width: number) =>
  page.evaluate((width) => {
    const de = document.documentElement;
    if (de.scrollWidth <= width) return null;
    let widest = '';
    let right = 0;
    for (const el of document.body.querySelectorAll<HTMLElement>('*')) {
      const r = el.getBoundingClientRect().right;
      if (r > right) {
        right = r;
        widest = `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? `.${el.className.split(' ')[0]}` : ''} "${(el.textContent ?? '').trim().slice(0, 40)}"`;
      }
    }
    return `${de.scrollWidth} px wide at ${width}, widest: ${widest}`;
  }, width);

// A separate run per language keeps each trace small and names the failing
// language even when a runner reaches the timeout partway through the list.
for (const lang of HOME_LANGS) {
  test(`every page in the sitemap fits a phone screen, with nothing to scroll sideways (${lang})`, async ({ page, request }) => {
    test.setTimeout(240_000);
    const sitemap = await (await request.get('/sitemap.xml')).text();
    const urls = [...sitemap.matchAll(/<loc>https:\/\/sudokui\.app([^<]*)<\/loc>/g)].map((m) => m[1]);
    expect(urls.length).toBeGreaterThan(250);
    // English has no prefix. Localised slugs can differ, as for Advent.
    const pages = urls.filter(url => (HOME_LANGS.find(l => l !== 'en' && url.startsWith(homePath(l))) ?? 'en') === lang);
    expect(pages).toHaveLength(urls.length / HOME_LANGS.length);
    const wide: string[] = [];
    for (const url of pages) {
      await page.setViewportSize({ width: WIDTHS[0], height: 740 });
      await page.goto(url);
      for (const width of WIDTHS) {
        if (width !== WIDTHS[0]) await page.setViewportSize({ width, height: 740 });
        const why = await tooWide(page, width);
        if (why) wide.push(`${url}: ${why}`);
      }
    }
    expect(wide).toEqual([]);
  });
}

test('a worked example’s legend wraps inside its column, each swatch beside its words', async ({ page }) => {
  // the longest legends: an X-Wing's cover columns, a WXYZ-Wing's lettered cells in Norwegian
  for (const url of ['/learn/x-wing/', '/nb/learn/wxyz-wing/', '/es/learn/als-xz/']) {
    await page.goto(url);
    if (url === '/learn/x-wing/') await page.locator('.try-step summary').click();
    const misfits = await page.locator('figcaption:visible').evaluate((cap) => {
      const box = cap.getBoundingClientRect();
      const wrong: string[] = [];
      const keys = [...cap.querySelectorAll<HTMLElement>('.key')];
      if (keys.length === 0) wrong.push('no legend');
      let wrapped = false;
      for (const key of keys) {
        const r = key.getBoundingClientRect();
        const text = (key.textContent ?? '').slice(0, 30);
        if (r.left < box.left - 0.5 || r.right > box.right + 0.5) wrong.push(`"${text}" leaves the column`);
        const lines = Math.round(r.height / parseFloat(getComputedStyle(key).lineHeight));
        if (lines > 1) wrapped = true;
        const swatch = key.querySelector('i')?.getBoundingClientRect();
        if (swatch && (swatch.top > r.top + 20 || swatch.left > r.left + 6)) wrong.push(`"${text}": its swatch is not beside its first word`);
      }
      if (!wrapped) wrong.push('no item needed a second line: the test lost its long legend');
      return wrong;
    });
    expect(misfits, url).toEqual([]);
  }
});

/**
 * What of a worked example's earlier-steps line (src/content/earlier.ts),
 * its fold opened, leaves its column: a technique's name that runs past
 * the right edge of its line, or an opening bracket left at the end of a
 * line with the name on the next
 */
const earlierMisfits = (root: Locator) =>
  root.evaluate((root) => {
    const wrong: string[] = [];
    for (const d of root.querySelectorAll<HTMLDetailsElement>('details')) d.open = true;
    const lines = [...root.querySelectorAll<HTMLElement>('p.earlier, details.earlier li, .learn-earlier p, .learn-earlier li')];
    if (!lines.length) wrong.push('no earlier-steps line');
    for (const line of lines) {
      const right = line.getBoundingClientRect().right - parseFloat(getComputedStyle(line).paddingRight);
      for (const a of line.querySelectorAll('a')) {
        const rects = [...a.getClientRects()];
        if (rects.some((r) => r.right > right + 0.5)) wrong.push(`"${a.textContent}" runs past its line`);
        const before = a.previousSibling;
        if (before?.nodeType === Node.TEXT_NODE && before.textContent!.endsWith('(')) {
          const range = document.createRange();
          range.setStart(before, before.textContent!.length - 1);
          range.setEnd(before, before.textContent!.length);
          if (Math.abs(range.getBoundingClientRect().top - rects[0].top) > 2) wrong.push(`"(" and "${a.textContent}" on different lines`);
        }
      }
    }
    return wrong;
  });

test('a worked example’s earlier-steps line wraps inside its column, each bracket beside its name', async ({ page }) => {
  // the longest names, in Spanish: kept on one line, "Candidatos bloqueados (reclamante)" ran past the column
  for (const url of ['/es/learn/aligned-pair-exclusion/', '/es/learn/simple-colors/', '/es/learn/naked-quadruple/', '/learn/multi-colors/']) {
    await page.goto(url);
    expect(await earlierMisfits(page.locator('main')), url).toEqual([]);
  }
});

test('the rating page’s level table scrolls in a box of its own, named by its heading; the retired speed table is gone', async ({ page }) => {
  for (const [url, bands] of [
    ['/sudoku-difficulty-rating/', 'The five levels and two picks'],
    ['/nb/sudoku-difficulty-rating/', 'De fem nivåene og to smalere valg'],
    ['/es/sudoku-difficulty-rating/', 'Los cinco niveles y dos opciones más acotadas']
  ]) {
    await page.goto(url);
    expect(await tooWide(page, 320), url).toBeNull();
    const box = page.getByRole('region', { name: bands, exact: true });
    await expect(box, `${url} ${bands}`).toBeVisible();
    // nothing inside it takes the focus, so the box does: a keyboard can scroll it
    await expect(box, `${url} ${bands}`).toHaveAttribute('tabindex', '0');
    expect(await page.evaluate(() => window.scrollX), url).toBe(0);
  }
  // the estimated solve times (retired 19 December 2026): no heading, no
  // anchor, no table, in any of the five languages
  for (const lang of ['', '/nb', '/es', '/de', '/fr']) {
    const url = `${lang}/sudoku-difficulty-rating/`;
    await page.goto(url);
    await expect(page.locator('#solve-times'), url).toHaveCount(0);
    await expect(page.locator('main'), url).not.toContainText(
      /How fast is fast|Hvor raskt er raskt|Qué se considera rápido|Wie schnell ist schnell|Rapide, c’est combien|World class|Verdensklasse|Clase mundial|Weltklasse|Classe mondiale/
    );
  }
});

test('the brand link is named “sudokUI”, and the language line is a named list of links', async ({ page }) => {
  for (const [url, language, others] of [
    ['/learn/x-wing/', 'Language', ['Norsk', 'Español']],
    ['/nb/learn/', 'Språk', ['English', 'Español']],
    ['/es/sudoku-difficulty-rating/', 'Idioma', ['English', 'Norsk']]
  ] as const) {
    await page.goto(url);
    const header = page.locator('header.site');
    await expect(header.getByRole('link', { name: 'sudokUI', exact: true }), url).toBeVisible();
    expect(await header.ariaSnapshot(), url).not.toContain('UI sudokUI');
    // Keep one accessible name. The Split S is a decoration using the site icon.
    const brand = header.locator('a.brand');
    await expect(brand).toHaveText('sudokUI');
    const mark = brand.locator('.mark');
    await expect(mark).toHaveAttribute('aria-hidden', 'true');
    await expect(mark).toHaveCSS('mask-image', /\/icon\.svg/);
    const langs = page.getByRole('navigation', { name: language, exact: true });
    await expect(langs, url).toBeVisible();
    for (const name of others) await expect(langs.getByRole('link', { name }), `${url} ${name}`).toBeVisible();
  }
});
