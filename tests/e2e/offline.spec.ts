/**
 * Offline and after a deploy, on the production build: a part of the app
 * whose file cannot be fetched leaves the game playable and the update
 * bar's Reload reloads; Nutella and the privacy page are there offline;
 * a phone on its side keeps the board clear of the notch and the home bar.
 * Run with `npm run test:e2e` after `npm run build`.
 */
import { test, expect, Page, BrowserContext } from '@playwright/test';
import { parseGrid, gridToString } from '../../src/engine/board';
import { solve } from '../../src/engine/bruteForce';
import { PRIVACY } from '../../src/content/privacy';
import { finished, withPast, WORKED } from './progress';
import { gameOnBoard } from './ready';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const SOLUTION = gridToString(solve(parseGrid(EASY)!)!);
/** row 5, column 5: empty in EASY */
const CELL = 40;
/** the guide's own file (src/ui/Learn.tsx, its own chunk) */
const GUIDE_FILE = /\/assets\/Learn-[^/]+\.js$/;

async function open(page: Page, hash = `#p=${EASY}`) {
  await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
  await page.goto(`/${hash}`);
  await expect(page.locator('svg.board')).toBeVisible();
}

/** enters the true digit in CELL with the mouse and the keyboard */
async function playTheCell(page: Page) {
  const box = (await page.locator('svg.board').boundingBox())!;
  const size = box.width / 9;
  await page.mouse.click(box.x + ((CELL % 9) + 0.5) * size, box.y + (Math.floor(CELL / 9) + 0.5) * size);
  await page.keyboard.press(`Digit${SOLUTION[CELL]}`);
  await expect(page.locator('#board-status')).toContainText(`Row 5, column 5: ${SOLUTION[CELL]}`);
}

/** the service worker has installed (and so precached the app): the page itself stays uncontrolled, as on a first visit */
async function installed(page: Page) {
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
}

for (const ratingShown of ['sudokui', 'hodoku']) {
  test(`first use of Compare and Challenge me after an offline restart (${ratingShown})`, async ({ page, context }) => {
    await withPast(page, {
      settings: { lang: 'en', langNewsSeen: true, ratingShown, personalRating: true, personalAlongside: true, dontCount: true, autoSendDaily: false },
      lines: finished(Array(21).fill(1550))
    });
    await page.goto(`/#p=${WORKED}`);
    const score = page.locator('.topbar .score-btn strong');
    const original = ratingShown === 'hodoku' ? '862' : '1730';
    await expect(score).toHaveText(original);
    await installed(page);
    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(score).toHaveText(original);
    expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

    await score.click();
    await expect(page.locator('.se-rating .other-rating')).toHaveText('4.2');
    await page.locator('.puzzle-ratings .close-btn').click();
    await page.locator('.menu-row button').first().click();
    await page.locator('.new-stretch').click();
    await expect(page.locator('.new-dialog')).toHaveCount(0);
    await score.click();
    const challenge = page.locator('.puzzle-ratings .own-rating-value');
    await expect(challenge).toHaveText(/\d+/);
    expect(Number((await challenge.innerText()).replace(/\D/g, ''))).toBeGreaterThan(1550);
    await page.locator('.puzzle-ratings .close-btn').click();

    if (ratingShown === 'sudokui') {
      await page.locator('.menu-row button').first().click();
      await page.locator('.aim-field').fill('2150');
      await page.locator('.aim-field').press('Enter');
      await page.locator('.aim-find').click();
      await expect(page.locator('.new-dialog')).toHaveCount(0);
      await expect(score).toHaveText(/21[3-7]0/);
    }
  });
}

/** the app opened again with no connection, as an installed app is relaunched */
async function relaunchOffline(context: BrowserContext, path = '/') {
  await context.setOffline(true);
  const again = await context.newPage();
  await again.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
  await again.goto(path);
  return again;
}

const seconds = (clock: string) => {
  const [m, s] = clock.trim().split(':').map(Number);
  return m * 60 + s;
};

test.describe('a part whose file cannot be fetched', () => {
  // an in-app browser with no service worker: every file comes from the network
  test.use({ serviceWorkers: 'block' });

  test('the guide: the update bar says so, and the board stays and plays on', async ({ page }) => {
    const crashes: string[] = [];
    page.on('console', (m) => {
      if (m.text().includes('sudokUI crashed')) crashes.push(m.text());
    });
    await open(page);
    // the deploy moved on: this tab's copy of the guide is gone
    await page.route(GUIDE_FILE, (route) => route.fulfill({ status: 404, contentType: 'text/plain', body: 'not found' }));
    await page.keyboard.press('KeyL');
    const bar = page.locator('.update-bar');
    await expect(bar).toContainText('A part of sudokUI could not load. Reload to continue; your game is saved.');
    await expect(bar.getByRole('button', { name: 'Reload' })).toBeVisible();
    await expect(page.locator('.crash')).toHaveCount(0);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(crashes).toEqual([]);
    await playTheCell(page);
  });

  test('with a game the browser had no room for, the bar does not say that it is saved, and Later is its first choice', async ({ page }) => {
    await open(page);
    await page.evaluate(() => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key: string, text: string) {
        if ((window as any).full && key === 'sudokui-game-v1') throw new DOMException('No room', 'QuotaExceededError');
        set.call(this, key, text);
      };
      (window as any).full = true;
    });
    await page.locator('svg.board').click({ position: { x: 5, y: 5 } });
    await expect(page.locator('.toast')).toContainText('Could not save this game.');
    await page.route(GUIDE_FILE, (route) => route.fulfill({ status: 404, contentType: 'text/plain', body: 'not found' }));
    await page.keyboard.press('KeyL');
    const bar = page.locator('.update-bar');
    await expect(bar.locator('span')).toHaveText('A part of sudokUI could not load, and this game could not be saved. Reloading may lose your moves.');
    await expect(bar.getByRole('button', { name: 'Later' })).not.toHaveClass(/ghost/);
    await expect(bar.getByRole('button', { name: 'Reload' })).toHaveClass(/ghost/);
    // room again: the next move saves the game, and the bar says so
    await page.evaluate(() => ((window as any).full = false));
    await playTheCell(page);
    await expect(bar.locator('span')).toHaveText('A part of sudokUI could not load. Reload to continue; your game is saved.');
    await expect(bar.getByRole('button', { name: 'Later' })).toHaveClass(/ghost/);
  });
});

test.describe('a new version ready', () => {
  test('waits with its bar while the browser has no room for the game, or for the puzzles of the rating, and comes once both are saved', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { confirmAssist: false }, version: 1 })));
    await open(page);
    await installed(page);
    await page.reload();
    await gameOnBoard(page);
    expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await page.evaluate(() => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key: string, text: string) {
        if (((window as any).full as string[]).includes(key)) throw new DOMException('No room', 'QuotaExceededError');
        set.call(this, key, text);
      };
      (window as any).full = ['sudokui-game-v1', 'sudokui-rating-v1'];
    });
    // help is noted for the rating, and a cell picked is saved with the game
    if (await page.locator('.pause-card').isVisible()) await page.getByRole('button', { name: 'Resume game' }).click();
    await page.keyboard.press('KeyH');
    await expect(page.locator('.toast')).toContainText('Could not save this game.');
    // the same worker under another address is a newer one to the browser: it installs, and waits
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.register('/sw.js?newer');
      while (!registration.waiting) await new Promise((r) => setTimeout(r, 50));
    });
    const bar = page.locator('.update-bar');
    await page.waitForTimeout(500);
    await expect(bar).toHaveCount(0);
    // room for the game alone
    await page.evaluate(() => ((window as any).full = ['sudokui-rating-v1']));
    await playTheCell(page);
    await page.waitForTimeout(500);
    await expect(bar).toHaveCount(0);
    await page.evaluate(() => ((window as any).full = []));
    await page.locator('svg.board').click({ position: { x: 5, y: 5 } });
    await expect(bar.locator('span')).toHaveText('A new version of sudokUI is ready. Reload when it suits you; your game is saved.');
  });
});

test.describe('Reload', () => {
  test('after a file failed in a first visit, with no new worker waiting, reloads into the app with the game and its clock kept', async ({
    page
  }) => {
    await open(page);
    await installed(page);
    expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(false);
    await playTheCell(page);
    await page.route(GUIDE_FILE, (route) => route.fulfill({ status: 404, contentType: 'text/plain', body: 'not found' }));
    await page.keyboard.press('KeyL');
    const reload = page.locator('.update-bar').getByRole('button', { name: 'Reload' });
    await expect(reload).toBeVisible();
    await page.unroute(GUIDE_FILE);
    // the clock runs on after the move: its time is saved with the game
    await page.waitForTimeout(3000);
    const before = seconds(await page.locator('.timer').innerText());
    await page.evaluate(() => ((window as any).__sameDocument = true));
    await Promise.all([page.waitForEvent('load'), reload.click()]);
    await expect(page.locator('svg.board')).toBeVisible();
    expect(await page.evaluate(() => (window as any).__sameDocument ?? false)).toBe(false);
    expect(seconds(await page.locator('.timer').innerText())).toBeGreaterThanOrEqual(before);
    await expect(page.locator('.update-bar')).toHaveCount(0);
    // a game under way comes back behind the pause card (the page was left)
    await expect(page.locator('.pause-card')).toBeVisible();
    await page.getByRole('button', { name: 'Resume game' }).click();
    // the move is still on the board, and the guide opens now
    const box = (await page.locator('svg.board').boundingBox())!;
    const size = box.width / 9;
    await page.mouse.click(box.x + ((CELL % 9) + 0.5) * size, box.y + (Math.floor(CELL / 9) + 0.5) * size);
    await expect(page.locator('#board-status')).toContainText(`Row 5, column 5: ${SOLUTION[CELL]}`);
    await page.keyboard.press('KeyL');
    await expect(page.getByRole('dialog')).toBeVisible();
  });
});

test.describe('offline', () => {
  test('Nutella is there, from the service worker', async ({ page, context }) => {
    await page.addInitScript(() =>
      localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { showPoodle: true }, version: 1 }))
    );
    await open(page);
    await installed(page);
    const again = await relaunchOffline(context);
    const poodle = again.locator('img.poodle');
    await expect(poodle).toBeVisible();
    await expect.poll(() => poodle.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth)).toBe(320);
  });

  test('Licences & source opens for the first time after an offline restart', async ({ page, context }) => {
    await open(page);
    await installed(page);
    const again = await relaunchOffline(context);
    await again.locator('.gear').click();
    await again.getByRole('button', { name: 'Licences & source' }).click();
    const panel = again.getByRole('region', { name: 'Licences & source' });
    for (const [subject, notice] of [
      ['GNU General Public License', 'END OF TERMS AND CONDITIONS'],
      ['HoDoKu', 'Bernhard Hobiger'],
      ['Sudoku Explainer', 'Nicolas Juillerat'],
      ['lz-string', 'Copyright (c) 2013 pieroxy'],
      ['App and offline support', 'Copyright 2018 Google LLC'],
      ['DM Sans', 'SIL OPEN FONT LICENSE']
    ]) {
      const summary = panel.locator('.licences summary', { hasText: subject });
      await summary.click();
      const terms = panel.locator('.licences details[open] pre');
      await expect(terms).toBeVisible();
      await expect(terms).toContainText(notice);
      await summary.click();
    }
  });

  test("the Settings privacy link opens the privacy page, in each language", async ({ page, context }) => {
    await open(page);
    await installed(page);
    const again = await relaunchOffline(context);
    await expect(again.locator('svg.board')).toBeVisible();
    await again.locator('.gear').click();
    const link = again.locator('.project-links').getByRole('link', { name: 'Privacy' });
    // a real address for search engines, opened in place
    await expect(link).toHaveAttribute('href', '/privacy/');
    await link.click();
    await expect(again).toHaveURL(/\/privacy\/$/);
    await expect(again.locator('h1')).toHaveText(PRIVACY.en.h1);
    for (const lang of ['nb', 'es', 'de', 'fr'] as const) {
      await again.goto(`/${lang}/privacy/`);
      await expect(again.locator('h1')).toHaveText(PRIVACY[lang].h1);
    }
  });
});

test.describe('an installed iPhone on its side', () => {
  test.use({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });

  test('keeps the board and the column beside it clear of the notch and the home bar', async ({ page }) => {
    const inset = { left: 47, right: 47, bottom: 21, top: 0 };
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: inset });
    await open(page);
    const [width, height] = [844, 390];
    const board = (await page.locator('svg.board').boundingBox())!;
    const side = (await page.locator('.side').boundingBox())!;
    expect(board.x).toBeGreaterThanOrEqual(inset.left);
    expect(board.y + board.height).toBeLessThanOrEqual(height - inset.bottom);
    expect(side.x + side.width).toBeLessThanOrEqual(width - inset.right);
    // and at the end of the column, its last line clears the home bar
    await page.locator('.layout').evaluate((layout) => (layout.scrollTop = layout.scrollHeight));
    const footer = (await page.locator('.app-footer').boundingBox())!;
    expect(footer.y + footer.height).toBeLessThanOrEqual(height - inset.bottom);
  });
});
