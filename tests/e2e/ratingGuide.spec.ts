import { test, expect } from '@playwright/test';
import { gameOnBoard } from './ready';
import { RATING_EXAMPLES } from '../../src/content/ratingGuide';
import nb from '../../src/content/locales/ui.nb';
import es from '../../src/content/locales/ui.es';
import de from '../../src/content/locales/ui.de';
import fr from '../../src/content/locales/ui.fr';

for (const [lang, width, height] of [
  ['en', 390, 844], ['nb', 820, 1180], ['es', 1440, 900], ['fr', 375, 667], ['de', 320, 568], ['nb', 160, 284]
] as const) {
  test(`a reader can compare the two puzzles locally without changing their own input (${lang}, ${width} px)`, async ({ page }) => {
    const root = lang === 'en' ? '/' : `/${lang}/`;
    const workers: string[] = [];
    page.on('worker', w => workers.push(w.url()));
    await page.setViewportSize({ width, height });
    await page.goto(`${root}sudoku-difficulty-rating/#sudokui`);
    await expect(page.locator('a[href="#sudokui"]')).not.toContainText('||');
    await expect(page.locator('.example-settings')).not.toContainText('||');
    const panel = page.locator('.rating-example');
    const visible = panel.locator('.example-state:visible');
    const input = page.locator('#puzzle');
    await input.fill('123');
    const check = async (n: 0 | 1) => {
      const example = RATING_EXAMPLES[n];
      await expect(visible).toHaveCount(1);
      await expect(visible.getByRole('link')).toHaveAttribute('href', root + '#p=' + example.grid);
      await expect(visible.locator('strong')).toHaveText('sudokUI ' + example.rating);
      expect((await visible.locator('dd').allInnerTexts()).map(v => parseInt(v, 10))).toEqual([example.work, ...example.shares]);
      // nine whole rows, whatever the width
      expect(await visible.locator('.example-grid').evaluate(e => e.scrollHeight - e.clientHeight)).toBeLessThanOrEqual(1);
      const bars = await visible.locator('.example-work i').evaluateAll(b => b.map(i => Math.round((100 * i.getBoundingClientRect().width) / i.parentElement!.getBoundingClientRect().width)));
      expect(bars).toEqual([example.work, ...example.shares]);
      expect(await visible.locator('.example-grid span').evaluateAll(cells => cells.map(c => c.textContent || '.').join(''))).toBe(example.grid);
      expect(await panel.evaluate(e => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
    };
    await check(0);
    await panel.locator('label[for=extra]').click();
    await check(1);
    await page.keyboard.press('ArrowLeft');
    await check(0);
    await expect(input).toHaveValue('123');
    // The same worked example in the article uses only HTML and CSS.
    await page.goto(root + 'sudokui-rating/');
    await expect(panel.locator('#original')).toHaveCSS('position', 'absolute');
    if (width > 220) {
      const [first, second] = await panel.locator('label').evaluateAll(labels => labels.map(e => e.getBoundingClientRect().top));
      expect(Math.abs(first - second)).toBeLessThanOrEqual(1);
    }
    await check(0);
    await panel.locator('label[for=extra]').click();
    await check(1);
    expect(workers).toEqual([]);
  });
}

// Confirm that the in-app preview matches both public examples.
for (const i of [0, 1] as const) {
  test(`opening example ${i + 1} shows its real score and work on the board when opted in`, async ({ page }) => {
    const { grid, rating, shares } = RATING_EXAMPLES[i];
    await page.route('**/api/**', route => route.fulfill({ status: 204 }));
    await page.addInitScript(() => {
      localStorage.setItem('sudokui-welcomed', '1');
      localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { ratingShown: 'sudokui' }, version: 3 }));
    });
    await page.goto('/sudoku-difficulty-rating/#sudokui');
    if (i) await page.locator('label[for=extra]').click();
    await page.locator('.example-state:visible a').click();
    await gameOnBoard(page, grid);
    await expect(page.locator('.topbar .score-btn strong')).toHaveText(String(rating));
    await page.locator('.topbar .score-btn').click();
    const details = page.locator('.work-disclosure summary');
    await expect(details).toBeVisible();
    await expect(page.locator('.own-rating-work')).toHaveCount(0);
    expect(await page.locator('.own-rating').ariaSnapshot()).not.toContain('Placing digits');
    await details.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.own-rating-work dd')).toHaveText(shares.map(n => n + '%'));
    await page.keyboard.press('Escape');
    await page.locator('.topbar .score-btn').click();
    await expect(details).toBeVisible();
    await expect(page.locator('.own-rating-work')).toHaveCount(0);
  });
}

// The way from the board to the article about our own rating: the number in the top bar, then the link under the
// puzzle's card (the owner's question of 26 December 2026: does a player find it?)
const NAMED = 'How the sudokUI rating works';
const names: Record<string, string> = { en: NAMED, nb: nb[NAMED], es: es[NAMED], de: de[NAMED], fr: fr[NAMED] };
const HELP = 'How to play, modes and shortcuts';
const helpNames: Record<string, string> = { en: HELP, nb: nb[HELP], es: es[HELP], de: de[HELP], fr: fr[HELP] };
const settingsNames: Record<string, string> = { en: 'Settings', nb: nb.Settings, es: es.Settings, de: de.Settings, fr: fr.Settings };
for (const [lang, ratingShown] of [['en', 'hodoku'], ['en', 'sudokui'], ['nb', 'hodoku'], ['es', 'sudokui'], ['de', 'sudokui'], ['fr', 'hodoku']] as const) {
  test(`the number in the top bar leads to the article, and the game stays (${lang}, ${ratingShown} chosen)`, async ({ page, context }) => {
    const { grid } = RATING_EXAMPLES[0];
    const root = lang === 'en' ? '/' : `/${lang}/`;
    const name = names[lang];
    await page.route('**/api/**', route => route.fulfill({ status: 204 }));
    await page.addInitScript(rating => {
      localStorage.setItem('sudokui-welcomed', '1');
      localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { ratingShown: rating }, version: 3 }));
    }, ratingShown);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${root}#p=${grid}`);
    await gameOnBoard(page, grid);
    await page.locator('.topbar .score-btn').click();
    // (the words can hold soft hyphens)
    const link = page.locator('.learn-acts a[target=_blank]').filter({ hasText: new RegExp([...name].map(c => (/[.*+?^${}()|[\]\\]/.test(c) ? `\\${c}` : c)).join('\\u00AD?')) });
    await expect(link).toBeVisible();
    // on the first screen for a player who has not chosen ours: with it chosen, its own card is above
    if (ratingShown === 'hodoku') await expect(link).toBeInViewport();
    const [article] = await Promise.all([context.waitForEvent('page'), link.click()]);
    await article.waitForLoadState();
    expect(new URL(article.url()).pathname).toBe(`${root}sudokui-rating/`);
    await expect(article.locator('h1')).toBeVisible();
    await article.close();
    await gameOnBoard(page, grid);
  });
}

// two texts the app joins with a colon: French sets a no-break space before it (docs/translations.md)
test('in French the colon keeps its space in New’s levels, the levels’ table and the hint’s legend', async ({ page }) => {
  await page.route('**/api/**', route => route.fulfill({ status: 204 }));
  await page.addInitScript(() => {
    localStorage.setItem('sudokui-welcomed', '1');
    localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { confirmAssist: false }, version: 3 }));
  });
  const { grid } = RATING_EXAMPLES[0];
  await page.goto(`/fr/#p=${grid}`);
  await gameOnBoard(page, grid);
  /** the texts joined there, once the guide's own French is in them */
  const joined = async (at: string, first: string) => {
    await expect(page.locator(at).first()).toContainText(first);
    const texts = await page.locator(at).evaluateAll(all => all.map(e => e.textContent!));
    return texts.filter(text => text.includes(':'));
  };
  await page.locator('.topbar .level-chip').click();
  const levels = await joined('.level-line', 'singletons');
  await page.keyboard.press('Escape');
  await page.locator('.topbar .score-btn').click();
  await page.getByRole('button', { name: fr['Rating guide'], exact: true }).click();
  const ranges = await joined('.band-table td:last-child', 'singletons');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.keyboard.press('h');
  await page.keyboard.press('h');
  const legend = await joined('.hint-legend li', fr.place);
  expect([levels.length, ranges.length, legend.length].map(n => n > 0)).toEqual([true, true, true]);
  expect(levels).toHaveLength(5);
  expect(ranges).toHaveLength(7);
  for (const text of [...levels, ...ranges, ...legend]) expect(text).toMatch(/^[^:]*[^\s:]\u00a0: [^:]+$/);
});

for (const [lang, ratingShown] of [['en', 'hodoku'], ['nb', 'sudokui'], ['es', 'hodoku'], ['de', 'sudokui'], ['fr', 'hodoku']] as const) {
  test(`Settings, under Ratings, and the help lead to the article too (${lang}, ${ratingShown} chosen)`, async ({ page }) => {
    const { grid } = RATING_EXAMPLES[0];
    const root = lang === 'en' ? '/' : `/${lang}/`;
    await page.route('**/api/**', route => route.fulfill({ status: 204 }));
    await page.addInitScript(rating => {
      localStorage.setItem('sudokui-welcomed', '1');
      localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { ratingShown: rating }, version: 3 }));
    }, ratingShown);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${root}#p=${grid}`);
    await gameOnBoard(page, grid);
    const link = page.getByRole('dialog').locator(`a[href="${root}sudokui-rating/"]`);
    await page.getByRole('button', { name: settingsNames[lang], exact: true }).click();
    await page.locator('[data-section=ratings]').click();
    await expect(link).toBeInViewport();
    expect((await link.innerText()).replace(/\u00AD/g, '')).toBe(names[lang]);
    await expect(link).toHaveAttribute('target', '_blank');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    // (the help's fourth part)
    await page.getByRole('button', { name: helpNames[lang], exact: true }).click();
    const part = page.locator('.help-part').nth(3);
    await part.locator('h4 button').click();
    await expect(part.locator('table.band-table')).toBeVisible();
    await expect(link).toBeVisible();
    expect((await link.innerText()).replace(/\u00AD/g, '')).toBe(names[lang]);
  });
}

test('the link to the article has the player’s language also before Learn’s own texts have come', async ({ page }) => {
  const { grid } = RATING_EXAMPLES[0];
  await page.route('**/api/**', route => route.fulfill({ status: 204 }));
  let held = 0;
  await page.route(/\/assets\/fr-[^/]*\.js$/, () => void held++);
  await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
  await page.goto(`/fr/#p=${grid}`);
  await gameOnBoard(page, grid);
  await page.locator('.topbar .score-btn').click();
  await expect(page.locator('.learn-between a')).toHaveAttribute('href', '/fr/sudokui-rating/');
  await page.locator('.rating-reading button').click();
  await expect(page.locator('.learn-between a')).toHaveAttribute('href', '/fr/sudokui-rating/');
  await expect.poll(() => held).toBeGreaterThan(0);
});
