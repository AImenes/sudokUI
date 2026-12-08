/**
 * The footer's call for testers of the app from Google Play, on the
 * production build (src/ui/testersNote.tsx): an Android phone in a browser
 * tab sees it, with a plain link to the testers' group on Google Groups
 * that opens in a new tab, tells Google nothing of the page and sends
 * nothing to sudokui.app; the app from Google Play (?from=play), sudokUI
 * installed from the browser, a computer and an iPhone do not, nor anyone
 * from 1 March 2027. It fits a 320 px phone in every language, in the
 * daylight and the dark theme, and leaves the footer's lines as they were.
 * Nothing is kept for it, so nothing is offered to put it away.
 */
import { test, expect, Page } from '@playwright/test';

/** the group's page, as the owner made it (TESTERS_GROUP in src/ui/testersNote.tsx) */
const TESTERS_GROUP = 'https://groups.google.com/g/sudokui-testers';
const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36';
const NOTE = 'footer.app-footer .testers-note';
/** noon on a day, as the clock reads it */
const noon = (day: string) => new Date(`${day}T12:00:00`);

/** the lines the page sends, answered as the Worker would */
async function lines(page: Page) {
  const sent: string[] = [];
  await page.route('**/api/**', async (route) => {
    sent.push(route.request().url());
    await route.fulfill({ status: 204 });
  });
  return sent;
}

/** a game on the board, the theme the player chose (a first visit in December opens the calendar's door, which wears the Christmas look) */
async function open(page: Page, path = '/', theme: 'dark' | 'light' = 'dark') {
  await page.addInitScript((t) => {
    if (!localStorage.getItem('sudokui-settings-v1')) localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { theme: t, themePicked: true }, version: 2 }));
  }, theme);
  await page.goto(`${path}#p=${EASY}`);
  await expect(page.locator('svg.board')).toBeVisible();
}

test.describe('an Android phone in a browser tab', () => {
  test.use({ viewport: { width: 412, height: 915 }, userAgent: ANDROID, hasTouch: true, isMobile: true });

  test('sees the call in the footer, its link a plain one to the group in a new tab that tells Google nothing and sends nothing here', async ({ page, context }) => {
    const sent = await lines(page);
    await page.clock.setFixedTime(noon('2026-12-08'));
    await open(page);
    const note = page.locator(NOTE);
    await expect(note).toBeVisible();
    await expect(note).toContainText('Have an Android phone? Help test sudokUI’s app on Google Play.');
    await expect(note).toContainText('(on Google Groups, with a Google account)');
    const link = note.getByRole('link', { name: 'Join the testers’ group' });
    await expect(link).toHaveAttribute('href', TESTERS_GROUP);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    // a line of the footer: the first, and nothing in it to press but the link
    expect(await page.locator('footer.app-footer > *').first().getAttribute('class')).toBe('testers-note');
    await expect(note.locator('a, button')).toHaveCount(1);

    // followed, it opens Google Groups in a tab of its own, with no referrer and no way back to this page
    let asked: Record<string, string> | null = null;
    await context.route('https://groups.google.com/**', async (route) => {
      asked = route.request().headers();
      await route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>sudokui-testers</title>' });
    });
    const before = sent.length;
    await link.focus();
    const [group] = await Promise.all([context.waitForEvent('page'), page.keyboard.press('Enter')]);
    await group.waitForLoadState();
    expect(group.url()).toBe(TESTERS_GROUP);
    expect(asked).not.toBeNull();
    expect(asked!.referer).toBeUndefined();
    expect(await group.evaluate(() => window.opener)).toBeNull();
    expect(await group.evaluate(() => document.referrer)).toBe('');
    // this page went nowhere, and sent nothing for it
    expect(page.url()).not.toContain('groups.google.com');
    await page.waitForTimeout(300);
    expect(sent.slice(before)).toEqual([]);
    // nor did it keep anything for it
    const kept = await page.evaluate(() => [...Object.keys(localStorage), ...Object.values(localStorage), ...Object.keys(sessionStorage)].join('\n'));
    expect(kept).not.toMatch(/tester/i);
  });

  test('sees it until the last day of February 2027, and from 1 March 2027 never', async ({ page }) => {
    await page.clock.setFixedTime(noon('2027-02-28'));
    await open(page);
    await expect(page.locator(NOTE)).toBeVisible();
    await page.clock.setFixedTime(noon('2027-03-01'));
    await page.reload();
    await expect(page.locator('svg.board')).toBeVisible();
    await expect(page.locator('footer.app-footer')).toBeAttached();
    await expect(page.locator(NOTE)).toHaveCount(0);
  });

  test('not in the app from Google Play, its marker read as the page starts, even on a page opened again in it', async ({ page }) => {
    await page.clock.setFixedTime(noon('2026-12-08'));
    await open(page, '/?from=play');
    expect(page.url()).not.toContain('from=play');
    await expect(page.locator('footer.app-footer')).toBeAttached();
    await expect(page.locator(NOTE)).toHaveCount(0);
    // the Norwegian home page with the marker, as a link opened in the app would come
    await page.goto('/nb/?from=play');
    await expect(page.locator('svg.board')).toBeVisible();
    await expect(page.locator('footer.app-footer')).toBeAttached();
    await expect(page.locator(NOTE)).toHaveCount(0);
  });

  test('not in sudokUI installed from the browser, which the app from Google Play plays as once a reload by the browser has lost its marker', async ({ page }) => {
    await page.clock.setFixedTime(noon('2026-12-08'));
    await page.addInitScript(() => {
      const own = window.matchMedia.bind(window);
      window.matchMedia = (query: string) =>
        query === '(display-mode: standalone)' ? Object.defineProperty(own(query), 'matches', { value: true }) : own(query);
    });
    await open(page);
    await expect(page.locator('footer.app-footer')).toBeAttached();
    await expect(page.locator(NOTE)).toHaveCount(0);
  });
});

for (const [name, use] of [
  ['a computer', { viewport: { width: 1366, height: 768 } }],
  ['an iPhone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' }],
  ['an iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15' }]
] as const) {
  test.describe(name, () => {
    test.use(use);

    test('never sees it', async ({ page }) => {
      await page.clock.setFixedTime(noon('2026-12-08'));
      await open(page);
      await expect(page.locator('footer.app-footer')).toBeAttached();
      await expect(page.locator(NOTE)).toHaveCount(0);
    });
  });
}

test.describe('a 320 px Android phone', () => {
  test.use({ viewport: { width: 320, height: 568 }, userAgent: ANDROID, hasTouch: true, isMobile: true });

  for (const theme of ['light', 'dark'] as const) {
    test(`fits the line in English, Norwegian and Spanish, readable in the ${theme} theme, the footer’s lines as they were`, async ({ page }) => {
      await page.clock.setFixedTime(noon('2026-12-08'));
      for (const [path, link] of [
        ['/', 'Join the testers’ group'],
        ['/nb/', 'Bli med i testgruppen'],
        ['/es/', 'Únete al grupo de testers']
      ] as const) {
        await open(page, path, theme);
        expect(await page.evaluate(() => document.documentElement.dataset.theme), path).toBe(theme);
        const note = page.locator(NOTE);
        await note.scrollIntoViewIfNeeded();
        await expect(note.getByRole('link', { name: link })).toBeVisible();
        const fit = await page.evaluate((selector) => {
          const el = document.querySelector(selector)!;
          const footer = document.querySelector('footer.app-footer')!.getBoundingClientRect();
          const box = el.getBoundingClientRect();
          const parts = [el, ...el.querySelectorAll('*')].map((p) => p.getBoundingClientRect());
          /** WCAG's contrast of a colour against the first solid background behind the note */
          const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
          const lum = ([r, g, b]: number[]) =>
            [r, g, b].map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
          let bg: number[] = [];
          for (let p: Element | null = el; p; p = p.parentElement) {
            const c = rgb(getComputedStyle(p).backgroundColor);
            if (c.length === 3 || (c.length === 4 && c[3] === 1)) {
              bg = c.slice(0, 3);
              break;
            }
          }
          const contrast = (c: string) => {
            const [a, b] = [lum(rgb(c)), lum(bg)].sort((x, y) => y - x);
            return (a + 0.05) / (b + 0.05);
          };
          return {
            inside: parts.every((p) => p.left >= footer.left - 0.5 && p.right <= footer.right + 0.5),
            onScreen: box.left >= 0 && box.right <= window.innerWidth,
            pageWide: document.documentElement.scrollWidth <= window.innerWidth && document.querySelector('.layout')!.scrollWidth <= window.innerWidth,
            text: contrast(getComputedStyle(el).color),
            link: contrast(getComputedStyle(el.querySelector('a')!).color),
            found: bg.length === 3
          };
        }, NOTE);
        expect(fit, `${path} ${theme}`).toMatchObject({ inside: true, onScreen: true, pageWide: true, found: true });
        expect(fit.text, `${path} ${theme} text`).toBeGreaterThanOrEqual(4.5);
        expect(fit.link, `${path} ${theme} link`).toBeGreaterThanOrEqual(4.5);
        // the footer's dots still sit between their links, never at a line's end
        const stray = await page.evaluate(() => {
          const bad: string[] = [];
          const mid = (el: Element) => (el.getBoundingClientRect().top + el.getBoundingClientRect().bottom) / 2;
          for (const dot of document.querySelectorAll<HTMLElement>('.app-footer [aria-hidden="true"]')) {
            if (!dot.getClientRects().length || dot.textContent!.trim() !== '·') continue;
            for (const side of [dot.previousElementSibling, dot.nextElementSibling]) {
              if (!side) continue;
              const r = side.getBoundingClientRect();
              if (mid(dot) < r.top || mid(dot) > r.bottom) bad.push((side as HTMLElement).innerText.trim());
            }
          }
          return bad;
        });
        expect(stray, `${path} ${theme}`).toEqual([]);
      }
    });
  }
});
