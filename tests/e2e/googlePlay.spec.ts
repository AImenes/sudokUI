/**
 * sudokUI's app from Google Play, on the production build: it opens
 * /?from=play (src/content/googlePlay.ts). The page reads the marker as it
 * starts and takes it out of the address, the rest of the address and the
 * history entry as they were, so a hash link, a share address and a
 * daily's address open as they do without it; every line the page sends
 * says play; nothing is stored for it, so a page opened again without the
 * marker plays as before, but a reload the app makes itself puts it back
 * first; the one thing on the device that says play is a line "Help count
 * plays" keeps while offline; and the service worker answers the start
 * address offline. Run with `npm run test:e2e` after `npm run build`.
 */
import { test, expect, Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { parseGrid, gridToString } from '../../src/engine/board';
import { solve } from '../../src/engine/bruteForce';
import type { Daily } from '../../src/content/dailies';
import { escapeRe } from '../../src/content/escapeRe';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const SOLUTION = gridToString(solve(parseGrid(EASY)!)!);
/** a Hard puzzle, for a second game */
const HARD = '...6..9.1..95....4....4985..241....5....3....9....546..7549....3....12..1.2..3...';
/** row 5, column 5: empty in EASY */
const CELL = 40;
/** the published dailies, read as a file: Playwright's loader takes no JSON import without an attribute */
const dailies: Daily[] = JSON.parse(new TextDecoder().decode(readFileSync('src/content/dailies.json')));

type Line = Record<string, unknown> & { event: string };

/** the lines the page sends, as the Worker would take them */
async function lines(page: Page) {
  const sent: Line[] = [];
  await page.route('**/api/t', async (route) => {
    sent.push(...JSON.parse(route.request().postData() ?? '[]'));
    await route.fulfill({ status: 204 });
  });
  return sent;
}

/** the address and the history entry's state as the page's own script left them, before the app's start-up writes the board's address */
async function atStart(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('sudokui-welcomed', '1');
    document.addEventListener('DOMContentLoaded', () => {
      (window as any).__atStart = { address: location.pathname + location.search + location.hash, state: history.state, entries: history.length };
    });
  });
}

/** enters a digit in the first empty cell of the board, a first move */
async function firstMove(page: Page, puzzle: string) {
  const cell = puzzle.indexOf('.');
  const solution = gridToString(solve(parseGrid(puzzle)!)!);
  const box = (await page.locator('svg.board').boundingBox())!;
  const size = box.width / 9;
  await page.mouse.click(box.x + ((cell % 9) + 0.5) * size, box.y + (Math.floor(cell / 9) + 0.5) * size);
  await page.keyboard.press(`Digit${solution[cell]}`);
}

test.describe('the app from Google Play', () => {
  test.use({ viewport: { width: 412, height: 915 } });

  test('its start address loses the marker as the page starts, its lines say play, and nothing of it is kept', async ({ page }) => {
    const sent = await lines(page);
    await atStart(page);
    await page.goto(`/?from=play#p=${EASY}`);
    await expect(page.locator('svg.board')).toBeVisible();
    // taken out before the start-up read the address: the hash link as it was, the entry's mark kept, no entry added
    const start = await page.evaluate(() => (window as any).__atStart);
    expect(start.address).toBe(`/#p=${EASY}`);
    expect(start.state).toEqual({ sudokuiLink: true });
    // and the start-up opened the link as it does without the marker: the board's own address
    await expect(page).toHaveURL(new RegExp(`/p/${escapeRe(EASY)}\\?b=easy&s=\\d+$`));
    expect(await page.evaluate(() => history.length)).toBe(start.entries);
    await firstMove(page, EASY);
    await expect.poll(() => sent.filter((e) => e.event === 'started').length).toBe(1);
    expect(sent.find((e) => e.event === 'started')).toMatchObject({ source: 'play', standalone: false, kind: 'new' });
    // nothing on the device says where the page was opened from
    const kept = await page.evaluate(() => [...Object.values(localStorage), ...Object.values(sessionStorage), JSON.stringify(history.state)].join('\n'));
    expect(kept).not.toContain('from=play');
    expect(kept).not.toMatch(/"(?:source|from)":"play"/);
    expect(await page.evaluate(() => sessionStorage.length)).toBe(0);

    // a page opened again without the marker plays as a tab does: it was in memory only
    await page.goto(`/p/${HARD}`);
    await expect(page.locator('svg.board')).toBeVisible();
    await firstMove(page, HARD);
    await expect.poll(() => sent.filter((e) => e.event === 'started').length).toBe(2);
    expect(sent.filter((e) => e.event === 'started')[1]).toMatchObject({ source: 'tab', standalone: false });
  });

  test('the bare start address, a share address with its query and a daily’s address open as they do without it', async ({ page }) => {
    await atStart(page);
    // what the app from Google Play opens: the home page, and today's game on it
    await page.goto('/?from=play');
    await expect(page.locator('svg.board')).toBeVisible();
    expect((await page.evaluate(() => (window as any).__atStart)).address).toBe('/');
    expect(page.url()).not.toContain('from=play');

    // only the marker goes: the band and a challenger's time stay for the start-up to read
    await page.goto(`/p/${EASY}?b=easy&from=play&vs=300`);
    await expect(page.locator('svg.board')).toBeVisible();
    expect((await page.evaluate(() => (window as any).__atStart)).address).toBe(`/p/${EASY}?b=easy&vs=300`);
    expect(page.url()).not.toContain('from=play');

    // a published daily's address, in Norwegian
    const day = dailies[0];
    await page.goto(`/nb/daily/${day.date}?from=play`);
    await expect(page.locator('svg.board')).toBeVisible();
    expect((await page.evaluate(() => (window as any).__atStart)).address).toBe(`/nb/daily/${day.date}`);
    await expect(page).toHaveURL(new RegExp(`/nb/daily/${day.date}$`));
    await expect(page.locator('html')).toHaveAttribute('lang', 'nb');
  });

  test('a reload the app makes itself, the update bar’s Reload, comes back saying play, the marker taken out again', async ({ page }) => {
    const sent = await lines(page);
    await atStart(page);
    await page.goto(`/?from=play#p=${EASY}`);
    await expect(page.locator('svg.board')).toBeVisible();
    expect(page.url()).not.toContain('from=play');
    // a file this version needs could not load (a deploy moved on): the update bar offers the reload (src/main.tsx)
    await page.evaluate(() => window.dispatchEvent(new Event('vite:preloadError')));
    const reload = page.locator('.update-bar').getByRole('button', { name: 'Reload' });
    await expect(reload).toBeVisible();
    const addresses: string[] = [];
    page.on('framenavigated', (frame) => {
      if (frame === page.mainFrame()) addresses.push(frame.url());
    });
    await page.evaluate(() => ((window as any).__sameDocument = true));
    await Promise.all([page.waitForEvent('load'), reload.click()]);
    await expect(page.locator('svg.board')).toBeVisible();
    expect(await page.evaluate(() => (window as any).__sameDocument ?? false)).toBe(false);
    // the reload asked for the game's address with the marker, and the new page took it out as it started
    expect(addresses[0]).toMatch(new RegExp(`/p/${escapeRe(EASY)}\\?b=easy&s=\\d+&from=play$`));
    expect((await page.evaluate(() => (window as any).__atStart)).address).toMatch(/\?b=easy&s=\d+$/);
    expect(page.url()).not.toContain('from=play');
    if (await page.locator('.pause-card').isVisible()) await page.getByRole('button', { name: 'Resume game' }).click();
    await firstMove(page, EASY);
    await expect.poll(() => sent.filter((e) => e.event === 'started').length).toBe(1);
    expect(sent.find((e) => e.event === 'started')).toMatchObject({ source: 'play', standalone: false });
  });

  test('with “Help count plays” on and the phone offline, the line kept to send later says play, the one place on the device that does', async ({ page, context }) => {
    const sent = await lines(page);
    await page.addInitScript(() => {
      localStorage.setItem('sudokui-welcomed', '1');
      localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { countPlays: true, countPlaysAsked: true }, version: 0 }));
    });
    await page.goto(`/?from=play#p=${EASY}`);
    await expect(page.locator('svg.board')).toBeVisible();
    await context.setOffline(true);
    await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(false);
    await firstMove(page, EASY);
    const queue = () => page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-telemetry-v1') ?? 'null')?.queue ?? []);
    await expect.poll(async () => (await queue()).length).toBe(1);
    expect((await queue())[0]).toMatchObject({ event: 'started', source: 'play', standalone: false, optin: true, offline: true });
    // the kept line is the only thing that says play, and nothing holds the marker
    expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => /"source":"play"/.test(localStorage.getItem(k) ?? '')))).toEqual(['sudokui-telemetry-v1']);
    const kept = await page.evaluate(() => [...Object.values(localStorage), ...Object.values(sessionStorage), JSON.stringify(history.state)].join('\n'));
    expect(kept).not.toContain('from=play');
    // sent as it was when the connection returns, and then gone from the device
    await context.setOffline(false);
    await expect.poll(() => sent.filter((e) => e.event === 'started').length).toBe(1);
    expect(sent.find((e) => e.event === 'started')).toMatchObject({ source: 'play', offline: true });
    await expect.poll(async () => (await queue()).length).toBe(0);
  });

  test('the service worker answers the start address offline, and the game plays on', async ({ page, context }) => {
    await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
    await page.goto(`/#p=${EASY}`);
    await expect(page.locator('svg.board')).toBeVisible();
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
    await context.setOffline(true);
    const again = await context.newPage();
    await again.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
    await again.goto('/?from=play');
    await expect(again.locator('svg.board')).toBeVisible();
    expect(again.url()).not.toContain('from=play');
    const box = (await again.locator('svg.board').boundingBox())!;
    const size = box.width / 9;
    await again.mouse.click(box.x + ((CELL % 9) + 0.5) * size, box.y + (Math.floor(CELL / 9) + 0.5) * size);
    await again.keyboard.press(`Digit${SOLUTION[CELL]}`);
    await expect(again.locator('#board-status')).toContainText(`Row 5, column 5: ${SOLUTION[CELL]}`);
    await context.setOffline(false);
  });
});
