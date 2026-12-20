/**
 * Why sudokUI?'s two tabs, Why sudokUI? and YouTubers (src/content/
 * youtubers.ts), in a real browser, in all five languages: on
 * the static pages /why/ and /why/youtubers/, a row of two links, each
 * its own page, the one shown marked as the current page; in the app's
 * Why dialog, Learn's row of tabs. The list links the channel and the
 * invitation mails feedback@sudokui.app. Neither the pages nor the dialog
 * scroll sideways or leave a word past an edge on a 320 px phone or one
 * zoomed to 200% (160 px), and neither loads anything from another site.
 * A stacked tab grows with its words, the row is as tall on one page as
 * on the other, and the dialog keeps its tabs where they were when the
 * tab changes.
 */
import { test, expect, Page, Locator } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

const LANGS = [
  { lang: 'en', root: '/', why: 'Why sudokUI?', youtubers: 'YouTubers', heading: 'YouTubers who make videos with sudokUI', developer: 'From the developers', invite: 'Are you a YouTuber?' },
  { lang: 'nb', root: '/nb/', why: 'Hvorfor sudokUI?', youtubers: 'YouTubere', heading: 'YouTubere som lager videoer med sudokUI', developer: 'Fra utviklerne', invite: 'Er du YouTuber?' },
  { lang: 'es', root: '/es/', why: '¿Por qué sudokUI?', youtubers: 'YouTubers', heading: 'YouTubers que hacen vídeos con sudokUI', developer: 'Del equipo de desarrollo', invite: '¿Eres YouTuber?' },
  { lang: 'de', root: '/de/', why: 'Warum sudokUI?', youtubers: 'YouTuber', heading: 'YouTuber, die Videos mit sudokUI machen', developer: 'Vom Entwicklerteam', invite: 'Bist du YouTuber?' },
  { lang: 'fr', root: '/fr/', why: 'Pourquoi sudokUI ?', youtubers: 'YouTubeurs', heading: 'YouTubeurs qui font des vidéos avec sudokUI', developer: 'Du côté de l’équipe de développement', invite: 'Vous faites des vidéos sur YouTube ?' }
] as const;

const CHANNEL = 'https://www.youtube.com/@Sudoku_Dude_YT';
const GNIST = 'https://www.youtube.com/channel/UC5AZyUMKjQLsBa-2juFaNqA';
const MAIL = /^mailto:feedback@sudokui\.app\?subject=[^&]+$/;
/** a 320 px phone, and the same zoomed to 200% */
const WIDTHS = [320, 160];

/** every request the page makes that leaves the site it is served from (a data: or blob: address stays) */
function farRequests(page: Page, baseURL: string | undefined): string[] {
  const home = new URL(baseURL!).origin;
  const far: string[] = [];
  page.on('request', (req) => {
    const url = new URL(req.url());
    if (url.protocol === 'data:' || url.protocol === 'blob:') return;
    if (url.origin !== home) far.push(req.url());
  });
  return far;
}

/**
 * What of an element sticks out sideways: the element itself scrolling
 * sideways, a child past its box, or a word of its text past the edge of
 * the box it is drawn in (a tab, or the whole), each named
 */
const misfits = (root: Locator, inner = '*') =>
  root.evaluate((box, inner) => {
    const out: string[] = [];
    const edge = box.getBoundingClientRect();
    if (box.scrollWidth > box.clientWidth + 1) out.push(`scrolls sideways: ${box.scrollWidth} > ${box.clientWidth}`);
    // the words keep inside the box's padding, or the button or link they are in
    const style = getComputedStyle(box);
    const content = { left: edge.left + parseFloat(style.paddingLeft), right: edge.right - parseFloat(style.paddingRight) };
    for (const el of box.querySelectorAll<HTMLElement>(inner)) {
      const r = el.getBoundingClientRect();
      if (r.width === 0) continue;
      if (r.left < edge.left - 0.5 || r.right > edge.right + 0.5) out.push(`${el.tagName.toLowerCase()}.${el.className} "${(el.textContent ?? '').slice(0, 30)}" leaves the box`);
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible')
        out.push(`${el.tagName.toLowerCase()}.${el.className} "${(el.textContent ?? '').slice(0, 30)}" cuts its own words`);
    }
    const walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const holder = n.parentElement!.closest('button, a') as HTMLElement | null;
      const limit = holder && box.contains(holder) ? holder.getBoundingClientRect() : content;
      for (const m of (n.textContent ?? '').matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(n, m.index!);
        range.setEnd(n, m.index! + m[0].length);
        for (const b of range.getClientRects())
          if (b.width > 0 && (b.right > limit.right + 0.5 || b.left < limit.left - 0.5)) out.push(`"${m[0]}" ends at ${Math.round(b.right)}, past ${Math.round(limit.right)}`);
      }
    }
    return out;
  }, inner);

/**
 * The room between a tab's words and its top and bottom edges, the least
 * of each tab's (a label held in a tab shorter than its lines leaves its
 * padding, and its focus ring runs into the letters)
 */
const tabRoom = (tabs: Locator) =>
  tabs.evaluateAll((els) =>
    Math.min(
      ...els.map((el) => {
        const tab = el.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(el);
        const lines = [...range.getClientRects()].filter((r) => r.width > 0);
        const top = Math.min(...lines.map((r) => r.top));
        const bottom = Math.max(...lines.map((r) => r.bottom));
        return Math.min(top - tab.top, tab.bottom - bottom);
      })
    )
  );

test.describe('the static pages', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  for (const l of LANGS) {
    test(`${l.lang}: Why sudokUI? and YouTubers are a row of two tabs, each its own page, the list linking the channel and the invitation a mail`, async ({ page, baseURL }) => {
      const far = farRequests(page, baseURL);
      await page.goto(`${l.root}why/`);
      const tabs = page.getByRole('navigation', { name: l.why });
      await expect(tabs.getByRole('link')).toHaveText([l.why, l.youtubers]);
      await expect(tabs.getByRole('link', { name: l.why })).toHaveAttribute('aria-current', 'page');
      await expect(tabs.getByRole('link', { name: l.youtubers })).not.toHaveAttribute('aria-current');

      await tabs.getByRole('link', { name: l.youtubers }).click();
      await expect(page).toHaveURL(new RegExp(`${l.root}why/youtubers/$`));
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(l.heading);
      const now = page.getByRole('navigation', { name: l.why });
      await expect(now.getByRole('link', { name: l.youtubers })).toHaveAttribute('aria-current', 'page');
      await expect(now.getByRole('link', { name: l.why })).not.toHaveAttribute('aria-current');

      // the entry: the channel by its name, as a plain link
      const channel = page.locator('.creators').getByRole('link', { name: 'Sudoku_Dude_YT', exact: true });
      await expect(channel).toHaveAttribute('href', CHANNEL);
      await expect(page.locator('.creators li')).toHaveCount(1);
      await expect(page.getByRole('heading', { level: 2, name: l.developer })).toBeVisible();
      await expect(page.getByRole('link', { name: 'Gnist Tools', exact: true })).toHaveAttribute('href', GNIST);
      // the invitation, after the list: a mail to the site's one address
      await expect(page.getByRole('heading', { level: 2, name: l.invite })).toBeVisible();
      const mail = page.getByRole('link', { name: 'feedback@sudokui.app', exact: true });
      await expect(mail).toHaveAttribute('href', MAIL);

      // and back
      await now.getByRole('link', { name: l.why }).click();
      await expect(page).toHaveURL(new RegExp(`${l.root}why/$`));
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(l.why);
      expect(far).toEqual([]);
    });
  }

  test('on a 320 px phone and zoomed to 200% (160 px), neither page scrolls sideways, every word inside its tab and the screen; at 160 px the tabs stack', async ({ page }) => {
    for (const l of LANGS)
      for (const path of ['why/', 'why/youtubers/'])
        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: 740 });
          await page.goto(`${l.root}${path}`);
          const at = `${l.root}${path} at ${width} px`;
          expect(await page.evaluate(() => document.documentElement.scrollWidth), at).toBeLessThanOrEqual(width);
          expect(await misfits(page.locator('main')), at).toEqual([]);
          const [first, second] = await page.locator('nav.tabs a').all();
          const a = (await first.boundingBox())!;
          const b = (await second.boundingBox())!;
          if (width === 160) expect(b.y, `${at}: stacked`).toBeGreaterThanOrEqual(a.y + a.height - 1);
          else expect(b.y, `${at}: side by side`).toBe(a.y);
        }
  });

  test('a tab on two lines grows to hold them, stacked or side by side, its words clear of its edges', async ({ page }) => {
    for (const l of LANGS)
      for (const width of [160, 180, 200, 240, 300, 320]) {
        await page.setViewportSize({ width, height: 740 });
        await page.goto(`${l.root}why/youtubers/`);
        // the padding is 8 px; a one-line tab, centred in its 44 px, has more
        expect(await tabRoom(page.locator('nav.tabs a')), `${l.lang} at ${width} px`).toBeGreaterThanOrEqual(6);
      }
  });

  for (const l of LANGS) {
    test(`${l.lang}: the tab row stays the same height on both pages at every phone width`, async ({ page }) => {
      const heights: Record<string, number[]> = {};
      for (const path of ['why/', 'why/youtubers/']) {
        await page.setViewportSize({ width: 300, height: 740 });
        await page.goto(`${l.root}${path}`);
        // the tab shown is marked by its colour, in the other's weight
        const weights = await page.locator('nav.tabs a').evaluateAll((els) => els.map((el) => getComputedStyle(el).fontWeight));
        expect(new Set(weights).size, `${l.root}${path}: ${weights}`).toBe(1);
        heights[path] = [];
        for (let width = 300; width <= 480; width += 4) {
          await page.setViewportSize({ width, height: 740 });
          heights[path].push(await page.locator('nav.tabs').evaluate((n) => n.getBoundingClientRect().height));
        }
      }
      expect(heights['why/youtubers/'], l.lang).toEqual(heights['why/']);
    });
  }

  test('the YouTubers page loads nothing from another site, in any language, on a phone', async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 412, height: 915 });
    const far = farRequests(page, baseURL);
    const seen: string[] = [];
    page.on('request', (req) => seen.push(req.url()));
    for (const l of LANGS) {
      await page.goto(`${l.root}why/youtubers/`, { waitUntil: 'networkidle' });
      await expect(page.locator('.creators li')).toHaveCount(1);
    }
    expect(seen.length).toBeGreaterThan(0);
    expect(far).toEqual([]);
  });
});

test.describe('the app’s Why dialog', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
    await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  });

  for (const l of LANGS) {
    test(`${l.lang}: Settings opens it on Why sudokUI?, and its YouTubers tab shows the list and the invitation, nothing loaded from another site, every word inside at 320 and 160 px`, async ({ page, baseURL }) => {
      const far = farRequests(page, baseURL);
      await page.goto(l.root);
      await expect(page.locator('svg.board')).toBeVisible();
      await page.locator('.gear').click();
      await page.locator('.project-links a', { hasText: l.why }).click();
      const dialog = page.getByRole('dialog', { name: l.why });
      await expect(dialog).toBeVisible();
      const tabs = dialog.getByRole('tablist', { name: l.why });
      await expect(tabs.getByRole('tab')).toHaveText([l.why, l.youtubers]);
      const why = tabs.getByRole('tab', { name: l.why, exact: true });
      const youtubers = tabs.getByRole('tab', { name: l.youtubers, exact: true });
      await expect(why).toHaveAttribute('aria-selected', 'true');
      await expect(youtubers).toHaveAttribute('aria-selected', 'false');
      await expect(dialog.locator('.creators')).toHaveCount(0);

      await youtubers.click();
      await expect(youtubers).toHaveAttribute('aria-selected', 'true');
      await expect(why).toHaveAttribute('aria-selected', 'false');
      await expect(dialog.getByRole('heading', { name: l.heading })).toBeVisible();
      const channel = dialog.getByRole('link', { name: 'Sudoku_Dude_YT', exact: true });
      await expect(channel).toHaveAttribute('href', CHANNEL);
      await expect(channel).toHaveAttribute('target', '_blank');
      await expect(dialog.locator('.creators')).not.toContainText('Gnist Tools');
      await expect(dialog.getByRole('heading', { name: l.developer })).toBeVisible();
      const developer = dialog.getByRole('link', { name: 'Gnist Tools', exact: true });
      await expect(developer).toHaveAttribute('href', GNIST);
      await expect(developer).toHaveAttribute('target', '_blank');
      await expect(developer).toHaveAttribute('rel', 'noreferrer');
      await expect(dialog.getByRole('heading', { name: l.invite })).toBeVisible();
      await expect(dialog.getByRole('link', { name: 'feedback@sudokui.app', exact: true })).toHaveAttribute('href', MAIL);

      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 2 * width + 40 });
        await expect(dialog.locator('.creators')).toBeVisible();
        expect(await misfits(dialog), `${l.lang} at ${width} px`).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), `${l.lang} at ${width} px`).toBeLessThanOrEqual(width);
        const [a, b] = await Promise.all([why.boundingBox(), youtubers.boundingBox()]);
        if (width === 160) expect(b!.y, `${l.lang} at 160 px: stacked`).toBeGreaterThanOrEqual(a!.y + a!.height - 1);
        else expect(b!.y, `${l.lang} at ${width} px: side by side`).toBe(a!.y);
        expect(await tabRoom(tabs.getByRole('tab')), `${l.lang} at ${width} px: the tabs' words clear of their edges`).toBeGreaterThanOrEqual(6);
      }

      // and back to the first tab, at its top
      await why.click();
      await expect(why).toHaveAttribute('aria-selected', 'true');
      await expect(dialog.locator('.creators')).toHaveCount(0);
      expect(await dialog.evaluate((d) => d.scrollTop)).toBe(0);
      expect(await misfits(dialog), `${l.lang}: Why sudokUI? at 160 px`).toEqual([]);
      expect(far).toEqual([]);
    });
  }
});

/**
 * The YouTubers tab is far shorter than the first: the dialog keeps its
 * top where it opened, so the tabs stay under the pointer, and a second
 * click where the first tab was selects it again rather than land on the
 * backdrop and close the dialog
 */
for (const [name, use] of [
  ['a desktop, 1280x800', { viewport: { width: 1280, height: 800 } }],
  ['a phone, 412x915', { viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true }]
] as const)
  test.describe(`the app’s Why dialog on ${name}`, () => {
    test.use(use);
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
      await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
    });

    for (const l of LANGS)
      test(`${l.lang}: changing tab leaves the tabs where they were, and a second click on the first tab selects it`, async ({ page }) => {
        await page.goto(l.root);
        await expect(page.locator('svg.board')).toBeVisible();
        await page.locator('.gear').click();
        await page.locator('.project-links a', { hasText: l.why }).click();
        const dialog = page.getByRole('dialog', { name: l.why });
        await expect(dialog).toBeVisible();
        const tabs = dialog.getByRole('tablist', { name: l.why });
        const why = tabs.getByRole('tab', { name: l.why, exact: true });
        const youtubers = tabs.getByRole('tab', { name: l.youtubers, exact: true });
        const press = async (box: { x: number; y: number; width: number; height: number }) => {
          const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
          if (use.viewport.width < 600) await page.touchscreen.tap(x, y);
          else await page.mouse.click(x, y);
        };
        const row = (await tabs.boundingBox())!;
        const first = (await why.boundingBox())!;

        await press((await youtubers.boundingBox())!);
        await expect(youtubers).toHaveAttribute('aria-selected', 'true');
        await expect(dialog.locator('.creators')).toBeVisible();
        expect((await tabs.boundingBox())!.y, `${l.lang}: the tabs after the change`).toBeCloseTo(row.y, 0);

        // where the first tab was a moment ago
        await press(first);
        await expect(dialog).toBeVisible();
        await expect(why).toHaveAttribute('aria-selected', 'true');
        await expect(dialog.locator('.creators')).toHaveCount(0);
        expect((await tabs.boundingBox())!.y, `${l.lang}: the tabs back on the first`).toBeCloseTo(row.y, 0);
      });
  });
