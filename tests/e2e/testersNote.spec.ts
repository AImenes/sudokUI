/**
 * The invitation to test the app from Google Play, on the production build
 * (src/ui/testersNote.tsx): an Android phone in a browser tab, in Chrome,
 * Samsung Internet or Firefox, sees it in Settings right under "Install
 * app", and on the win screen after the fifth finished puzzle and every
 * 25th, with a plain link to the testers' group on Google Groups that opens
 * in a new tab, tells Google nothing of the page and sends nothing to
 * sudokui.app; the app from Google Play (?from=play), sudokUI installed
 * from the browser, a computer and an iPhone do not, nor anyone from 1
 * March 2027. It fits phones from 320 px up in every language, in the
 * daylight and the dark theme, with the text at twice its size too, a phone
 * on its side and a tablet either way up, with its link underlined, and
 * leaves the board and the keys where they were. Nothing is kept for it, so
 * nothing is offered to put it away.
 */
import { test, expect, Page } from '@playwright/test';
import { parseGrid, gridToString } from '../../src/engine/board';
import { solve } from '../../src/engine/bruteForce';
import { gameOnBoard } from './ready';
import { finished, save, SETTINGS, withPast } from './progress';

/** the group's page, as the owner made it (TESTERS_GROUP in src/ui/testersNote.tsx) */
const TESTERS_GROUP = 'https://groups.google.com/g/sudokui-testers';
const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Mobile Safari/537.36';
const NOTE = '.settings-dialog .testers-note';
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
  await gameOnBoard(page, EASY);
  await expect(page.locator('footer.app-footer .testers-note')).toHaveCount(0);
  await page.locator('.gear').click();
  await expect(page.locator('.settings-dialog')).toBeVisible();
}

test.describe('an Android phone in a browser tab', () => {
  test.use({ viewport: { width: 412, height: 915 }, userAgent: ANDROID, hasTouch: true, isMobile: true });

  test('sees the call in Settings, its link a plain one to the group in a new tab that tells Google nothing and sends nothing here', async ({ page, context }) => {
    const sent = await lines(page);
    await page.clock.setFixedTime(noon('2026-12-08'));
    await open(page);
    const note = page.locator(NOTE);
    await expect(note).toBeVisible();
    await expect(note).toContainText('Help bring sudokUI to Google Play');
    await expect(note).toContainText('We’re looking for Android players to test the app for at least 14 days.');
    await expect(note).toContainText('Use your Google Play account. A separate invitation to the test follows.');
    // right under Install app, and before the player's own page
    await expect(page.locator('.pref-index > .home-screen-help + .testers-note + .pref-you')).toHaveCount(1);
    const link = note.getByRole('link', { name: 'Join the testing group' });
    await expect(link).toHaveAttribute('href', TESTERS_GROUP);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    // The invitation has a single plain link.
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
    await expect(page.locator('footer.app-footer .testers-note')).toHaveCount(0);
    await page.locator('.gear').click();
    await expect(page.locator('.settings-dialog')).toBeVisible();
    await expect(page.locator(NOTE)).toHaveCount(0);
  });

  test('not in the app from Google Play, its marker read as the page starts, even on a page opened again in it', async ({ page }) => {
    await page.clock.setFixedTime(noon('2026-12-08'));
    await open(page, '/?from=play');
    expect(page.url()).not.toContain('from=play');
    await expect(page.locator('.settings-dialog')).toBeVisible();
    await expect(page.locator(NOTE)).toHaveCount(0);
    // the Norwegian home page with the marker, as a link opened in the app would come
    await page.goto('/nb/?from=play');
    await expect(page.locator('svg.board')).toBeVisible();
    await expect(page.locator('footer.app-footer .testers-note')).toHaveCount(0);
    await page.locator('.gear').click();
    await expect(page.locator('.settings-dialog')).toBeVisible();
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
    await expect(page.locator('.settings-dialog')).toBeVisible();
    await expect(page.locator(NOTE)).toHaveCount(0);
  });
});

for (const [name, use] of [
  ['a computer', { viewport: { width: 1366, height: 768 }, userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36' }],
  ['an iPhone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' }],
  ['an iPad', { viewport: { width: 820, height: 1180 }, hasTouch: true, isMobile: true, userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15' }]
] as const) {
  test.describe(name, () => {
    test.use(use);

    test('never sees it', async ({ page }) => {
      await page.clock.setFixedTime(noon('2026-12-08'));
      await open(page);
      await expect(page.locator('.settings-dialog')).toBeVisible();
      await expect(page.locator(NOTE)).toHaveCount(0);
    });
  });
}

/** The invitation and its link fit inside the dialog they stand in, Settings or the win screen, and have readable contrast. */
async function expectNoteFits(page: Page, label: string, dialog = '.settings-dialog') {
  const at = `${dialog} .testers-note`;
  const note = page.locator(at);
  await note.scrollIntoViewIfNeeded();
  await expect(note.locator('a')).toBeVisible();
  const fit = await page.evaluate((selector) => {
    const el = document.querySelector(selector)!;
    const dialog = el.closest('.modal')!.getBoundingClientRect();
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
    const link = el.querySelector('a')!;
    return {
      inside: parts.every((p) => p.left >= dialog.left - 0.5 && p.right <= dialog.right + 0.5),
      onScreen: box.left >= 0 && box.right <= window.innerWidth,
      pageWide: document.documentElement.scrollWidth <= window.innerWidth && document.querySelector('.layout')!.scrollWidth <= window.innerWidth,
      underlined: getComputedStyle(link).textDecorationLine.includes('underline'),
      text: contrast(getComputedStyle(el).color),
      small: contrast(getComputedStyle(el.querySelector('small')!).color),
      tap: link.getBoundingClientRect().height,
      link: contrast(getComputedStyle(link).color),
      found: bg.length === 3
    };
  }, at);
  expect(fit, label).toMatchObject({ inside: true, onScreen: true, pageWide: true, underlined: true, found: true });
  expect(fit.text, `${label} text`).toBeGreaterThanOrEqual(4.5);
  expect(fit.small, `${label} small print`).toBeGreaterThanOrEqual(4.5);
  expect(fit.link, `${label} link`).toBeGreaterThanOrEqual(4.5);
  expect(fit.tap, `${label} link’s height`).toBeGreaterThanOrEqual(44);
  // Showing this prompt never changes the playing surface underneath.
  const layout = await page.evaluate((selector) => {
    const note = document.querySelector<HTMLElement>(selector)!;
    const parts = [...document.querySelectorAll('svg.board, .num-btn, .mode-btn, .edit-row > button, .assist-zone, .menu-row button')];
    const boxes = () => parts.map((el) => el.getBoundingClientRect().toJSON());
    const before = boxes();
    note.hidden = true;
    const after = boxes();
    note.hidden = false;
    return { before, after };
  }, at);
  expect(layout.before.length).toBeGreaterThan(9);
  expect(layout.before, label).toEqual(layout.after);
}

const LANGS = [
  ['/', 'Join the testing group'],
  ['/nb/', 'Bli med i testgruppen'],
  ['/es/', 'Únete al grupo de pruebas'],
  ['/de/', 'Tritt der Testgruppe bei'],
  ['/fr/', 'Rejoindre le groupe des testeurs']
] as const;

for (const [width, height] of [[320, 568], [360, 640], [390, 844], [412, 915]]) {
  test.describe(`an Android phone of ${width} by ${height}`, () => {
    test.use({ viewport: { width, height }, userAgent: ANDROID, hasTouch: true, isMobile: true });

    for (const theme of ['light', 'dark'] as const) {
      test(`fits the invitation in five languages, readable and its link underlined, in the ${theme} theme, the text at twice its size too`, async ({ page }) => {
        await page.clock.setFixedTime(noon('2026-12-08'));
        for (const [path, link] of LANGS) {
          await open(page, path, theme);
          expect(await page.evaluate(() => document.documentElement.dataset.theme), path).toBe(theme);
          await expect(page.locator(NOTE).getByRole('link', { name: link })).toBeAttached();
          await expectNoteFits(page, `${path} ${theme}`);
          await page.addStyleTag({ content: '.testers-note strong { font-size: 32px !important } .testers-note :is(p, a) { font-size: 28px !important } .testers-note small { font-size: 26px !important }' });
          await expectNoteFits(page, `${path} ${theme}, large text`);
        }
      });
    }
  });
}

for (const [name, userAgent] of [
  ['Samsung Internet', 'Mozilla/5.0 (Linux; Android 14; SAMSUNG SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36'],
  ['Firefox', 'Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0']
] as const) {
  test.describe(`${name} on Android`, () => {
    test.use({ viewport: { width: 412, height: 915 }, userAgent, hasTouch: true, isMobile: true });

    test('sees it as Chrome does', async ({ page }) => {
      await page.clock.setFixedTime(noon('2026-12-08'));
      await open(page);
      await expect(page.locator(NOTE).getByRole('link')).toHaveAttribute('href', TESTERS_GROUP);
    });
  });
}

/** a player who has finished this many puzzles, solving one more; the win screen it ends on */
async function win(page: Page, before: number, path = '/', settings: Record<string, unknown> = {}) {
  await page.addInitScript(
    ([n, more]) => {
      if (localStorage.getItem('sudokui-stats-v1')) return;
      localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { theme: 'dark', themePicked: true, countPlaysAsked: true, ...more }, version: 2 }));
      if (n) localStorage.setItem('sudokui-stats-v1', JSON.stringify({ state: { bands: { Easy: { solves: n - 1, unassisted: n - 1, bestMs: 60000, totalMs: 60000 * n }, Medium: { solves: 1, unassisted: 0, bestMs: 0, totalMs: 0 } } }, version: 0 }));
    },
    [before, settings] as const
  );
  await page.goto(`${path}#p=${EASY}`);
  await gameOnBoard(page, EASY);
  const solution = gridToString(solve(parseGrid(EASY)!)!);
  const box = (await page.locator('svg.board').boundingBox())!;
  for (let cell = 0; cell < 81; cell++) {
    if (EASY[cell] !== '.') continue;
    await page.mouse.click(box.x + ((cell % 9) + 0.5) * (box.width / 9), box.y + (Math.floor(cell / 9) + 0.5) * (box.height / 9));
    await page.keyboard.press(`Digit${solution[cell]}`);
  }
  await expect(page.locator('.modal.victory')).toBeVisible();
}
const WIN_NOTE = '.modal.victory .testers-note';

test.describe('the win screen on an Android phone', () => {
  test.use({ viewport: { width: 360, height: 740 }, userAgent: ANDROID, hasTouch: true, isMobile: true });

  // These are tests of the invitation while the call for testers is open.
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(noon('2026-12-08'));
  });

  test('stops asking on 1 March even after a fifth solve', async ({ page }) => {
    await page.clock.setFixedTime(noon('2027-03-01'));
    await win(page, 4);
    await expect(page.locator(WIN_NOTE)).toHaveCount(0);
  });

  test('asks after the fifth finished puzzle, last on the screen, with nothing kept for it', async ({ page }) => {
    const sent = await lines(page);
    await win(page, 4);
    const note = page.locator(WIN_NOTE);
    await expect(note.getByRole('link', { name: 'Join the testing group' })).toHaveAttribute('href', TESTERS_GROUP);
    await expect(page.locator('.modal.victory > .testers-note:last-child')).toHaveCount(1);
    await expectNoteFits(page, 'win screen', '.modal.victory');
    // the way on is where it was: the buttons stand above it
    const order = await page.evaluate(() => ['.win-main', '.win-more', '.testers-note'].map((c) => document.querySelector(`.modal.victory ${c}`)!.getBoundingClientRect().top));
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    const kept = await page.evaluate(() => [...Object.keys(localStorage), ...Object.values(localStorage), ...Object.keys(sessionStorage)].join('\n'));
    expect(kept).not.toMatch(/tester/i);
    expect(sent.join('\n')).not.toMatch(/tester/i);
  });

  test('never beside the offer of a title: that one waits for a win with nothing else to ask', async ({ page }) => {
    await withPast(page, { lines: finished([1500, 1600, 1550, 1500, 1200, 1100, 1000, 1150, 1250, 1300, 1350]) });
    await win(page, 24);
    await expect(page.locator(WIN_NOTE)).toBeVisible();
    await expect(page.locator('.victory .rating-offer')).toHaveCount(0);
    expect((await save(page, SETTINGS)).personalOffered).toBe(false);
  });

  for (const [before, asks] of [[3, false], [5, false], [23, false], [24, true]] as const) {
    test(`after ${before + 1} finished puzzles it ${asks ? 'asks' : 'does not'}`, async ({ page }) => {
      await win(page, before);
      await expect(page.locator(WIN_NOTE)).toHaveCount(asks ? 1 : 0);
    });
  }

  test('says nothing of it in the app from Google Play', async ({ page }) => {
    await win(page, 4, '/?from=play');
    await expect(page.locator(WIN_NOTE)).toHaveCount(0);
  });

  test('leaves the first win’s line about counting plays alone', async ({ page }) => {
    await win(page, 4, '/', { countPlaysAsked: false });
    await expect(page.locator('.modal.victory .count-note')).toBeVisible();
    await expect(page.locator(WIN_NOTE)).toHaveCount(0);
  });
});

test.describe('the win screen on a computer', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('never asks', async ({ page }) => {
    await win(page, 4);
    await expect(page.locator(WIN_NOTE)).toHaveCount(0);
  });
});

/** an Android tablet's Chrome asking for the mobile site: Android named, without "Mobile" */
const ANDROID_TABLET = 'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36';

for (const [name, use] of [
  ['an Android phone on its side, 844 x 390', { viewport: { width: 844, height: 390 }, userAgent: ANDROID }],
  ['a small Android phone on its side, 568 x 320', { viewport: { width: 568, height: 320 }, userAgent: ANDROID }],
  ['an Android tablet held sideways, 1280 x 800', { viewport: { width: 1280, height: 800 }, userAgent: ANDROID_TABLET }],
  ['an Android tablet held upright, 800 x 1280', { viewport: { width: 800, height: 1280 }, userAgent: ANDROID_TABLET }]
] as const) {
  test.describe(name, () => {
    test.use({ ...use, hasTouch: true, isMobile: true });

    test('shows the invitation in Settings in every language, moving neither the board nor a key, the page never scrolling sideways', async ({ page }) => {
      await page.clock.setFixedTime(noon('2026-12-08'));
      for (const [path, link] of LANGS) {
        await open(page, path);
        await expect(page.locator(NOTE).getByRole('link', { name: link })).toBeAttached();
        await expectNoteFits(page, path);
      }
    });
  });
}
