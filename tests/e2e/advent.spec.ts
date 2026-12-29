/**
 * The advent calendar in a real browser (docs/advent-calendar.md;
 * src/ui/Advent.tsx, src/ui/links.ts startDoor), with the device's date
 * moved by Playwright's clock: in November New shows the calendar with
 * every door locked, each with its day; on 1 December door 1 opens and
 * door 2 is locked, and its address says it opens at midnight; a locked door asked for by
 * its address is refused with a toast and puts nothing over the game under
 * way; an earlier door opens on 10 December over a game under way, which
 * is kept with Back to it; a door solved offers Send for its time on its
 * day and up to 7 days late, but not 8; and from 1 January nothing of the
 * calendar shows while a door game in progress stays and can be finished.
 */
import { test, expect, Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { parseGrid, gridToString } from '../../src/engine/board';
import { solve } from '../../src/engine/bruteForce';
import type { AdventDoor } from '../../src/content/advent';
import { gameOnBoard } from './ready';

/** the published doors, read as a file: Playwright's loader takes no JSON import without an attribute */
const doors: AdventDoor[] = JSON.parse(new TextDecoder().decode(readFileSync('src/content/advent.json')));
const door = (n: number) => doors.find((d) => d.date === `2026-12-${String(n).padStart(2, '0')}`)!;

/** the number a door's solve is kept under (src/content/advent.ts, adventNo; its module imports JSON, which Playwright's loader does not take) */
const adventNo = (year: number, n: number) => 100000 + year * 100 + n;

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';

/** the device's date and time, as the player's clock says (local time) */
const on = (page: Page, day: string) => page.clock.setFixedTime(new Date(`${day}T10:00:00`));

async function open(page: Page, day: string, path: string) {
  await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
  await on(page, day);
  await page.goto(path);
  await expect(page.locator('svg.board')).toBeVisible();
}
/** the game an address opened is the one on the board (a door comes after its list loads): only then is it played on */
const opened = (page: Page, puzzle: string) => expect.poll(() => saved(page).then((s) => s.puzzle)).toBe(puzzle);

const cellBox = async (page: Page, cell: number) => {
  const box = (await page.locator('svg.board').boundingBox())!;
  const size = box.width / 9;
  return { x: box.x + ((cell % 9) + 0.5) * size, y: box.y + (Math.floor(cell / 9) + 0.5) * size };
};
const empties = (puzzle: string) => [...puzzle].map((ch, i) => (ch === '.' ? i : -1)).filter((i) => i >= 0);
const solutionOf = (puzzle: string) => gridToString(solve(parseGrid(puzzle)!)!);

/** a digit into a cell: a click on it, then the key */
async function enter(page: Page, cell: number, digit: string) {
  const c = await cellBox(page, cell);
  await page.mouse.click(c.x, c.y);
  await page.keyboard.press(`Digit${digit}`);
}
/** the first n empty cells (from `from`) filled with their digits */
async function fill(page: Page, puzzle: string, n = Infinity, from = 0) {
  const solution = solutionOf(puzzle);
  for (const cell of empties(puzzle).slice(from, from + n)) await enter(page, cell, solution[cell]);
}

/** the game on the board, as it was saved */
const saved = (page: Page) =>
  page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('sudokui-game-v1') ?? '{}').state;
    return {
      puzzle: (s?.info?.puzzle ?? null) as string | null,
      door: (s?.info?.adventDoor ?? null) as number | null,
      aside: (s?.setAside?.info?.puzzle ?? null) as string | null,
      entries: ((s?.cells ?? []) as { given: boolean; value: number }[]).filter((c) => !c.given && c.value).length
    };
  });
const path = (page: Page) => page.evaluate(() => location.pathname);
const toast = (page: Page) => page.locator('.toast');
const newDialog = async (page: Page) => {
  await page.locator('.menu-row button', { hasText: 'New' }).click();
  const dialog = page.getByRole('dialog', { name: 'New game' });
  await expect(dialog).toBeVisible();
  return dialog;
};
const keptNote = (page: Page) => page.getByRole('note').filter({ hasText: 'Your game in progress is kept' });

test.describe('the advent calendar', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('in November, New shows the calendar with every door locked, each with the day it opens', async ({ page }) => {
    await open(page, '2026-11-20', `/#p=${EASY}`);
    await opened(page, EASY);
    const dialog = await newDialog(page);
    const entry = dialog.getByRole('button', { name: /Advent calendar/ });
    await expect(entry).toContainText('Its doors open on 1 December');
    await entry.click();
    const calendar = page.getByRole('dialog', { name: 'Advent calendar' });
    await expect(calendar).toBeVisible();
    await expect(calendar.getByRole('button', { name: 'Door 1, opens on 1 December' })).toBeDisabled();
    await expect(calendar.getByRole('button', { name: 'Door 24, opens on 24 December' })).toBeDisabled();
    await expect(calendar.locator('button.advent-door:not([aria-disabled="true"])')).toHaveCount(0);
    // every door is reached by Tab, in its order, and says when it opens
    const first = calendar.getByRole('button', { name: 'Door 1, opens on 1 December' });
    await first.focus();
    await expect(first).toBeFocused();
    for (const n of [2, 3]) {
      await page.keyboard.press('Tab');
      await expect(calendar.getByRole('button', { name: `Door ${n}, opens on ${n} December` })).toBeFocused();
    }
    // and pressing one opens nothing
    await page.keyboard.press('Enter');
    await expect(calendar).toBeVisible();
    await expect.poll(() => saved(page)).toMatchObject({ puzzle: EASY, door: null });
    // and door 1's address opens nothing yet, over nothing
    await calendar.getByRole('button', { name: 'Close dialog' }).click();
    await page.goto('/advent/2026/1');
    await expect(toast(page)).toContainText('Door 1 of the advent calendar opens on 1 December');
    await expect.poll(() => saved(page)).toMatchObject({ puzzle: EASY, door: null, aside: null });
  });

  test('on 24 December every door is open, Easy to door 18 and more than singles from door 19, as the calendar says, and the last door opens', async ({ page }) => {
    await open(page, '2026-12-24', `/#p=${EASY}`);
    await opened(page, EASY);
    const dialog = await newDialog(page);
    await dialog.getByRole('button', { name: /Advent calendar/ }).click();
    const calendar = page.getByRole('dialog', { name: 'Advent calendar' });
    await expect(calendar).toBeVisible();
    // the climb in the calendar's own words (the owner's decision of 15 November 2026; since 19 December
    // 2026 the doors show HoDoKu's figures, which climb across the month but not at every door)
    await expect(calendar.getByText('Door 1 is very easy, and the doors get harder through the month; the last ones ask for more than singles.')).toBeVisible();
    // every door with its level and rating, once the doors' list has loaded: door 24, Medium by its
    // techniques, is Hard by HoDoKu's score (1018, over Medium's 1000)
    await expect.poll(() => calendar.locator('button.advent-door .advent-rating span:first-child').allTextContents()).toEqual([...Array(18).fill('Easy'), ...Array(5).fill('Medium'), 'Hard']);
    // each number under HoDoKu's name: sudokUI has a rating of its own too (24 December 2026)
    const ratings = await calendar.locator('button.advent-door .advent-rating span:last-child').allTextContents();
    expect(ratings).toEqual(doors.map((d) => `HoDoKu ${d.score}`));
    expect(ratings[23]).toBe('HoDoKu 1018');
    for (const n of [1, 18, 19, 24]) await expect(calendar.getByRole('button', { name: `Door ${n}, ${n} December, ${door(n).level} (HoDoKu ${door(n).score})` })).toBeEnabled();
    // and the last door opens on the board
    await calendar.getByRole('button', { name: `Door 24, 24 December, ${door(24).level} (HoDoKu ${door(24).score})` }).click();
    await expect(calendar).toHaveCount(0);
    await expect.poll(() => saved(page)).toMatchObject({ puzzle: door(24).puzzle, door: 24 });
    await expect.poll(() => path(page)).toBe('/advent/2026/24');
  });

  test('with the difficulty hidden a door tells its level once it is solved, on its face and in its name', async ({ page }) => {
    await page.addInitScript((no) => {
      if (localStorage.getItem('sudokui-settings-v1')) return;
      localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { hideRating: true, dontCount: true, langNewsSeen: true }, version: 3 }));
      localStorage.setItem('sudokui-daily-v1', JSON.stringify({ state: { tokens: {}, submitted: {}, pending: {}, summaries: {}, played: { [no]: { date: '2026-12-03', level: 'Easy', score: 176, seconds: 300, assisted: false } } }, version: 2 }));
    }, String(adventNo(2026, 3)));
    // door 24 is on the board, unsolved
    await open(page, '2026-12-24', '/advent/2026/24');
    await opened(page, door(24).puzzle);
    await page.locator('.topbar .hidden-rating').click();
    await page.locator('.new-dialog .today-card.advent').click();
    const calendar = page.locator('.advent-dialog');
    // the one solved says it, which also says that the doors have loaded
    await expect(calendar.locator('.advent-rating')).toHaveText([`${door(3).level}HoDoKu ${door(3).score}`]);
    await expect(calendar.getByRole('button', { name: `Door 3, 3 December, ${door(3).level} (HoDoKu ${door(3).score}), solved` })).toBeVisible();
    await expect(calendar.getByRole('button', { name: 'Door 24, 24 December, in progress', exact: true })).toBeVisible();
    expect(await calendar.locator('.advent-door:not(.solved)').evaluateAll((all) => all.filter((el) => /HoDoKu|Easy|Medium|Hard/.test(el.outerHTML)).length)).toBe(0);
  });

  test('on 1 December door 1 is open and door 2 locked; door 1 opens on the board at its own address', async ({ page }) => {
    await open(page, '2026-12-01', `/#p=${EASY}`);
    const dialog = await newDialog(page);
    await dialog.getByRole('button', { name: /Advent calendar/ }).click();
    const calendar = page.getByRole('dialog', { name: 'Advent calendar' });
    await expect(calendar).toBeVisible();
    const first = calendar.getByRole('button', { name: `Door 1, 1 December, ${door(1).level} (HoDoKu ${door(1).score})` });
    await expect(first).toBeEnabled();
    await expect(calendar.getByRole('button', { name: 'Door 2, opens on 2 December' })).toBeDisabled();
    await expect(calendar.getByRole('button', { name: 'Door 24, opens on 24 December' })).toBeDisabled();
    // nothing of the page scrolls sideways on a phone
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    await first.click();
    await expect(calendar).toHaveCount(0);
    await expect.poll(() => saved(page)).toMatchObject({ puzzle: door(1).puzzle, door: 1 });
    await expect.poll(() => path(page)).toBe('/advent/2026/1');
    await expect(toast(page)).toContainText('Door 1 of the advent calendar. Everyone gets this same board');
    // Share gives the door's own address, and its picture names the door
    await page.evaluate(() => {
      (window as any).__shared = [];
      Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
      navigator.clipboard.writeText = async (text: string) => void (window as any).__shared.push(text);
    });
    await page.locator('.menu-row button', { hasText: 'Share' }).click();
    const share = page.getByRole('dialog', { name: 'Share this puzzle' });
    // no box to name the techniques with the link: a door's preview names none
    await expect(share.getByRole('radio', { name: 'Link' })).toBeChecked();
    await expect(share.getByText('Include techniques')).toHaveCount(0);
    await share.getByRole('button', { name: 'Copy link' }).click();
    await expect.poll(() => page.evaluate(() => (window as any).__shared[0] as string | undefined)).toBe(`${new URL(page.url()).origin}/advent/2026/1`);
    await share.getByRole('radio', { name: 'Picture' }).check();
    await expect(share.getByText(`sudokui.app · Advent door 1 · ${door(1).level} · HoDoKu\u00a0${door(1).score}`)).toBeVisible();
  });

  for (const lang of ['en', 'nb', 'es', 'de', 'fr'])
    test(`a door says HoDoKu and its number whole on a 320 px phone, solved, in progress or today’s, in ${lang}`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 });
      await page.addInitScript(
        ([lang, no]) => {
          localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { lang, dontCount: true, langNewsSeen: true }, version: 3 }));
          // door 3 solved on this device; door 24 in progress, by its address
          localStorage.setItem('sudokui-daily-v1', JSON.stringify({ state: { tokens: {}, submitted: {}, pending: {}, summaries: {}, played: { [no]: { date: '2026-12-03', level: 'Easy', score: 176, seconds: 300, assisted: false } } }, version: 2 }));
        },
        [lang, String(adventNo(2026, 3))]
      );
      await open(page, '2026-12-24', `${lang === 'en' ? '' : `/${lang}`}/advent/2026/24`);
      await opened(page, door(24).puzzle);
      // New, then the calendar, whatever the language calls them
      await page.locator('.topbar .level-chip').click();
      await page.locator('.new-dialog .today-card.advent').click();
      const calendar = page.locator('.advent-dialog');
      await expect(calendar.locator('.advent-rating')).toHaveCount(24);
      await expect(calendar.locator('.advent-door.solved')).toHaveCount(1);
      await expect(calendar.locator('.advent-state')).toHaveCount(1);
      const faces = await calendar.locator('.advent-door').evaluateAll((all) =>
        all.map((el) => {
          const box = el.getBoundingClientRect();
          const whole = [...el.querySelectorAll('.advent-rating > span:first-child, .advent-rating small, .advent-rating b, .advent-state')].every((part) => {
            const range = document.createRange();
            range.selectNodeContents(part);
            const lines = [...range.getClientRects()];
            // one line each, inside the door
            return new Set(lines.map((l) => Math.round(l.top))).size === 1 && lines.every((l) => l.left >= box.left && l.right <= box.right && l.top >= box.top && l.bottom <= box.bottom);
          });
          return { whole, over: el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1, rating: el.querySelector('.advent-rating > span:last-child')!.textContent };
        })
      );
      expect(faces).toEqual(doors.map((d) => ({ whole: true, over: false, rating: `HoDoKu ${d.score}` })));
    });

  test('a locked door asked for by its address is refused with a toast, and nothing goes over the game under way', async ({ page }) => {
    await open(page, '2026-12-01', `/#p=${EASY}`);
    await opened(page, EASY);
    await fill(page, EASY, 3);
    await expect.poll(() => saved(page)).toMatchObject({ puzzle: EASY, entries: 3 });
    await page.goto('/advent/2026/5');
    await expect(page.locator('svg.board')).toBeVisible();
    await expect(toast(page)).toContainText('Door 5 of the advent calendar opens on 5 December');
    await expect.poll(() => saved(page)).toEqual({ puzzle: EASY, door: null, aside: null, entries: 3 });
    await expect(keptNote(page)).toHaveCount(0);
    // the address goes back to the game on the board
    await expect.poll(() => path(page)).toBe(`/p/${EASY}`);
    // in the tab too, by a link put into the address bar
    await page.evaluate(() => {
      history.pushState(null, '', '/advent/2026/9');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await expect.poll(() => saved(page)).toEqual({ puzzle: EASY, door: null, aside: null, entries: 3 });
    // tomorrow's door says midnight, as tomorrow's daily does
    await page.goto('/advent/2026/2');
    await expect(toast(page)).toContainText('Door 2 of the advent calendar opens at midnight');
    await expect.poll(() => saved(page)).toEqual({ puzzle: EASY, door: null, aside: null, entries: 3 });
  });

  test('a first visit to a locked door’s address plays a game of its own and says when the door opens', async ({ page }) => {
    await open(page, '2026-12-01', '/nb/advent/2026/6');
    await expect.poll(() => saved(page)).toMatchObject({ door: null, entries: 0 });
    await expect(toast(page)).toContainText('Luke 6 i julekalenderen åpner 6. desember');
    await expect.poll(() => path(page)).toMatch(/^\/nb\/p\//);
  });

  test('on 10 December an earlier door opens over a game under way, which is kept and comes back with Back to it', async ({ page }) => {
    await open(page, '2026-12-10', `/#p=${EASY}`);
    await opened(page, EASY);
    await fill(page, EASY, 4);
    await expect.poll(() => saved(page)).toMatchObject({ puzzle: EASY, entries: 4 });
    await page.goto('/es/advent/2026/3');
    await expect(page.locator('svg.board')).toBeVisible();
    await expect.poll(() => saved(page)).toMatchObject({ puzzle: door(3).puzzle, door: 3, aside: EASY });
    await expect(toast(page)).toContainText('Casilla 3 del calendario de adviento');
    await expect.poll(() => saved(page)).toMatchObject({ entries: 0 });
    const note = page.getByRole('note').filter({ hasText: 'Tu partida en curso está guardada' });
    await expect(note).toBeVisible();
    await fill(page, door(3).puzzle, 2);
    await note.getByRole('button').first().click();
    await expect.poll(() => saved(page)).toMatchObject({ puzzle: EASY, entries: 4, aside: door(3).puzzle });
    await expect(toast(page)).toContainText('Vuelve tu partida de nivel Fácil');
    // and the door, in the slot now, comes back by its address as it was left
    await page.goto('/es/advent/2026/3');
    await expect.poll(() => saved(page)).toMatchObject({ puzzle: door(3).puzzle, door: 3, entries: 2, aside: EASY });
  });

  for (const [late, offered] of [
    [0, true],
    [7, true],
    [8, false]
  ] as const) {
    test(`door 1 solved ${late} days after its day ${offered ? 'offers' : 'does not offer'} Send for its time`, async ({ page }) => {
      // opened and solved that day: an earlier door stays open all December
      await open(page, `2026-12-${String(1 + late).padStart(2, '0')}`, '/advent/2026/1');
      await opened(page, door(1).puzzle);
      // the server's answer, as the Worker gives it for a door's time on its days
      const posted: unknown[] = [];
      await page.route('**/api/daily/302601/send', async (route) => {
        posted.push(route.request().postDataJSON());
        await route.fulfill({ json: { ok: true, accepted: true, stats: { no: 302601, count: 1, median: null } } });
      });
      await fill(page, door(1).puzzle);
      const win = page.getByRole('dialog', { name: 'Puzzle solved' });
      await expect(win).toBeVisible();
      const send = win.getByRole('button', { name: /^Send my time$/ });
      if (offered) {
        await expect(send).toBeVisible();
        await send.click();
        await expect.poll(() => posted.length).toBe(1);
        expect(posted[0]).toMatchObject({ no: 302601, unassisted: true, hints: 0, grid: solutionOf(door(1).puzzle) });
        await expect(win.getByText('🌍 Your time is in', { exact: true })).toBeVisible();
        await expect(win.getByText('Solved unassisted by 1 so far', { exact: true })).toBeVisible();
        // a door's time never goes by the daily's switch, which is not offered here
        await expect(win.getByRole('switch')).toHaveCount(0);
      } else {
        await expect(win.getByText('This door is closed for new times')).toBeVisible();
        await expect(send).toHaveCount(0);
      }
      // its share line names the door, its time and its address
      await page.evaluate(() => {
        (window as any).__shared = [];
        Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
        navigator.clipboard.writeText = async (text: string) => void (window as any).__shared.push(text);
      });
      await win.getByRole('button', { name: /Challenge a friend/ }).click();
      await expect.poll(() => page.evaluate(() => (window as any).__shared[0] as string | undefined)).toMatch(/^I opened door 1 of the sudokUI advent calendar in \d+:\d\d · .* · .*\/advent\/2026\/1(\?vs=\d+)?$/);
    });
  }

  for (const [n, median, said, phrase] of [
    [3, null, 'Solved unassisted by 3 so far', '3 unassisted solves so far'],
    [12, 600, 'Solved unassisted by 12 so far, typical time about 10 min', '12 unassisted solves so far, typical time about 10 min']
  ] as const)
    test(`a door’s win screen, its share line and the Share dialog’s say the door’s count${median ? ' and, from ten, the rounded typical time' : ' alone'}, never a place: ${n} in`, async ({ page }) => {
      // the counted lines, as the Worker would take them: a door's share says it is a door's, and which
      const lines: Record<string, unknown>[] = [];
      await page.route('**/api/t', async (route) => {
        lines.push(...JSON.parse(route.request().postData() ?? '[]'));
        await route.fulfill({ status: 204 });
      });
      await open(page, '2026-12-05', '/advent/2026/5');
      await opened(page, door(5).puzzle);
      // the door's own numbers, under its own number (adventNo), as the Worker gives them: before the player's time, and with it
      const asked: string[] = [];
      let count = n - 1;
      await page.route('**/api/daily/302605/summary', async (route) => {
        asked.push(route.request().method());
        await route.fulfill({ json: { no: 302605, count, median: count >= 10 ? median : null } });
      });
      await page.route('**/api/daily/302605/send', async (route) => {
        count = n;
        await route.fulfill({ json: { ok: true, accepted: true, stats: { no: 302605, count: n, median } } });
      });
      await fill(page, door(5).puzzle);
      const win = page.getByRole('dialog', { name: 'Puzzle solved' });
      await expect(win).toBeVisible();
      await expect(win.locator('.daily-stats .solve-record')).toHaveText(median && n - 1 >= 10 ? said.replace(String(n), String(n - 1)) : `Solved unassisted by ${n - 1} so far`);
      expect(asked).toEqual(['GET']);
      await win.getByRole('button', { name: /^Send my time$/ }).click();
      // in among them: the count grows, the time is in, and nothing says where it stands
      await expect(win.locator('.daily-stats .solve-record')).toHaveText(said);
      await expect(win.getByText('🌍 Your time is in', { exact: true })).toBeVisible();
      const note = win.getByText('A typical time appears after ten submissions and updates every ten more. Individual times stay private');
      if (median) await expect(note).toHaveCount(0);
      else await expect(note).toBeVisible();
      await expect(win).not.toContainText(/fastest|faster than|tied|place|\d+%|\d+:\d\d (?:median|today)/i);
      // the share line carries the count, as the daily's does
      await page.evaluate(() => {
        (window as any).__shared = [];
        Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
        navigator.clipboard.writeText = async (text: string) => void (window as any).__shared.push(text);
      });
      await win.getByRole('button', { name: /Challenge a friend/ }).click();
      const line = new RegExp(`^I opened door 5 of the sudokUI advent calendar in \\d+:\\d\\d · Easy \\(HoDoKu \\d+\\) · unassisted · ${phrase} · .*\\/advent\\/2026\\/5(\\?vs=\\d+)?$`);
      await expect.poll(() => page.evaluate(() => (window as any).__shared[0] as string | undefined)).toMatch(line);
      await expect.poll(() => lines.filter((l) => l.event === 'shared')).toEqual([expect.objectContaining({ event: 'shared', what: 'door', door: 5, via: 'copy', band: 'Easy', bucket: 0 })]);
      // and the Share dialog, after the win screen, asks afresh and says the same
      await win.getByRole('button', { name: 'Admire the grid' }).click();
      await page.locator('.menu-row button', { hasText: 'Share' }).click();
      const share = page.getByRole('dialog', { name: 'Share this puzzle' });
      await expect.poll(() => asked.length).toBe(2);
      await share.getByRole('button', { name: 'Your result in door 5' }).click();
      await expect.poll(() => page.evaluate(() => (window as any).__shared[1] as string | undefined)).toMatch(line);
    });

  const SAID: Record<string, [string, string]> = {
    en: ['Solved unassisted by 3 so far', 'Solved unassisted by 12 so far, typical time about 10 min'],
    nb: ['Løst uten hjelp av 3 så langt', 'Løst uten hjelp av 12 så langt, typisk tid rundt 10 min'],
    es: ['Resuelto sin ayuda por 3 hasta ahora', 'Resuelto sin ayuda por 12 hasta ahora, tiempo típico de unos 10 min'],
    de: ['Bisher von 3 ohne Hilfe gelöst', 'Bisher von 12 ohne Hilfe gelöst, typische Zeit etwa 10 Min.'],
    fr: ['Résolue sans aide 3 fois jusqu’ici', 'Résolue sans aide 12 fois jusqu’ici, temps habituel d’environ 10 min']
  };
  for (const lang of Object.keys(SAID))
    test(`a door’s win screen says the count alone at 3 and the rounded typical time at 12, in ${lang}`, async ({ page }) => {
      await open(page, '2026-12-05', `${lang === 'en' ? '' : '/' + lang}/advent/2026/5`);
      await opened(page, door(5).puzzle);
      let reply: { no: number; count: number; median: number | null } = { no: 302605, count: 3, median: null };
      await page.route('**/api/daily/302605/summary', (route) => route.fulfill({ json: reply }));
      await fill(page, door(5).puzzle);
      const record = page.locator('[role=dialog] .daily-stats .solve-record');
      await expect(record).toHaveText(SAID[lang][0]);
      // the day has grown: the screen opened again asks afresh
      reply = { no: 302605, count: 12, median: 600 };
      await page.reload();
      await expect(record).toHaveText(SAID[lang][1]);
    });

  test('a door’s puzzle link from the Share dialog is counted with its door', async ({ page }) => {
    const lines: Record<string, unknown>[] = [];
    await page.route('**/api/t', async (route) => {
      lines.push(...JSON.parse(route.request().postData() ?? '[]'));
      await route.fulfill({ status: 204 });
    });
    await open(page, '2026-12-05', '/advent/2026/5');
    await opened(page, door(5).puzzle);
    await page.evaluate(() => {
      (window as any).__shared = [];
      Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
      navigator.clipboard.writeText = async (text: string) => void (window as any).__shared.push(text);
    });
    await page.locator('.menu-row button', { hasText: 'Share' }).click();
    const dialog = page.getByRole('dialog', { name: 'Share this puzzle' });
    await dialog.getByRole('button', { name: 'Copy link' }).click();
    await expect.poll(() => page.evaluate(() => (window as any).__shared[0] as string | undefined)).toMatch(/\/advent\/2026\/5$/);
    await expect.poll(() => lines.filter((l) => l.event === 'shared')).toEqual([expect.objectContaining({ what: 'puzzle', door: 5, via: 'copy' })]);
  });

  test('a door solved on a clock gone back before its day offers no Send and says when its time can go, and offers it on its day', async ({ page }) => {
    const posted: unknown[] = [];
    await page.route('**/api/daily/302605/send', async (route) => {
      posted.push(route.request().postDataJSON());
      await route.fulfill({ json: { ok: true, accepted: true, stats: { no: 302605, count: 1, median: null } } });
    });
    await open(page, '2026-12-05', '/advent/2026/5');
    await opened(page, door(5).puzzle);
    await fill(page, door(5).puzzle, 3);
    await expect.poll(() => saved(page)).toMatchObject({ door: 5, entries: 3 });
    // the device's clock put back a day: the game stays where it was, never lost
    await on(page, '2026-12-04');
    await page.reload();
    await expect.poll(() => saved(page)).toMatchObject({ door: 5, entries: 3 });
    await page.getByRole('button', { name: 'Resume game' }).click();
    await fill(page, door(5).puzzle, Infinity, 3);
    const win = page.getByRole('dialog', { name: 'Puzzle solved' });
    await expect(win).toBeVisible();
    await expect(win.getByText('Door 5 of the advent calendar opens at midnight. Its time can be sent then.')).toBeVisible();
    const send = win.getByRole('button', { name: /^Send my time$/ });
    await expect(send).toHaveCount(0);
    // its day comes with the screen open: Send is offered, and sends
    await on(page, '2026-12-05');
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(send).toBeVisible();
    await send.click();
    await expect.poll(() => posted.length).toBe(1);
    expect(posted[0]).toMatchObject({ no: 302605, unassisted: true, hints: 0 });
  });

  test('a December whose doors this build does not have says so plainly, not as a lost connection', async ({ page }) => {
    // the file holds 2026 only
    expect([...new Set(doors.map((d) => d.date.slice(0, 4)))]).toEqual(['2026']);
    await open(page, '2027-12-05', `/#p=${EASY}`);
    await opened(page, EASY);
    const dialog = await newDialog(page);
    await dialog.getByRole('button', { name: /Advent calendar/ }).click();
    const calendar = page.getByRole('dialog', { name: 'Advent calendar' });
    await expect(calendar.getByText('The doors of the 2027 advent calendar are not ready yet')).toBeVisible();
    await expect(calendar.locator('button.advent-door:not([aria-disabled="true"])')).toHaveCount(0);
    // (Playwright clicks no button marked disabled, aria-disabled too: the keyboard presses it)
    await calendar.getByRole('button', { name: 'Door 1, 1 December' }).focus();
    await page.keyboard.press('Enter');
    await expect(calendar).toBeVisible();
    await calendar.getByRole('button', { name: 'Close dialog' }).click();
    // and by its address: nothing over the game, and the same words
    await page.goto('/advent/2027/1');
    await expect(toast(page)).toContainText('The doors of the 2027 advent calendar are not ready yet');
    await expect(toast(page)).not.toContainText('connection');
    await expect.poll(() => saved(page)).toMatchObject({ puzzle: EASY, door: null, aside: null });
  });

  test('from 1 January nothing of the calendar shows, and a door game in progress stays and can be finished', async ({ page }) => {
    await open(page, '2026-12-31', '/advent/2026/1');
    await opened(page, door(1).puzzle);
    await fill(page, door(1).puzzle, 5);
    await expect.poll(() => saved(page)).toMatchObject({ door: 1, entries: 5 });
    await on(page, '2027-01-02');
    await page.reload();
    await expect(page.locator('svg.board')).toBeVisible();
    await expect.poll(() => saved(page)).toMatchObject({ door: 1, entries: 5 });
    // a game under way comes back behind the pause card, as after any reload
    await expect(page.locator('.pause-card')).toBeVisible();
    await page.getByRole('button', { name: 'Resume game' }).click();
    await expect.poll(() => path(page)).toBe('/advent/2026/1');
    const dialog = await newDialog(page);
    await expect(dialog.getByText(/advent calendar/i)).toHaveCount(0);
    await dialog.getByRole('button', { name: 'Close dialog' }).click();
    // another door's address opens nothing, and says why
    await page.goto('/advent/2026/2');
    await expect(toast(page)).toContainText('The advent calendar is closed until November');
    await expect.poll(() => saved(page)).toMatchObject({ door: 1, entries: 5 });
    await expect.poll(() => path(page)).toBe('/advent/2026/1');
    await page.getByRole('button', { name: 'Resume game' }).click();
    // A friend cannot open this saved door. Neither a puzzle nor a position
    // should offer an unusable link, even though the game stays playable here.
    await page.evaluate(() => {
      (window as any).__shared = [];
      Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
      navigator.clipboard.writeText = async (text: string) => void (window as any).__shared.push(text);
    });
    const menu = page.locator('.menu-row button', { hasText: 'Share' });
    await menu.click();
    const share = page.getByRole('dialog', { name: 'Share this puzzle' });
    await expect(share.getByRole('radio', { name: 'Link' })).toBeDisabled();
    await expect(share.getByText('The advent calendar is closed until November')).toBeVisible();
    await expect(share.getByRole('radio', { name: 'Text' })).toBeChecked();
    await expect(share.getByRole('radio', { name: 'Picture' })).toBeEnabled();
    await share.getByRole('radio', { name: 'My position' }).check();
    await expect(share.getByRole('button', { name: 'Copy link' })).toHaveCount(0);
    await expect(share.getByRole('button', { name: 'Copy text' })).toBeEnabled();
    await page.keyboard.press('Escape');
    // the game in progress is finished, and its time is past counting
    await fill(page, door(1).puzzle, Infinity, 5);
    const win = page.getByRole('dialog', { name: 'Puzzle solved' });
    await expect(win).toBeVisible();
    await expect(win.getByText('This door is closed for new times')).toBeVisible();
    // Both ways to send the result lead to the calendar without a time to beat.
    await expect(win.getByRole('button', { name: 'Challenge a friend' })).toHaveCount(0);
    await win.getByRole('button', { name: 'Share', exact: true }).click();
    const line = /^I opened door 1 of the sudokUI advent calendar in \d+:\d\d · .* · https:\/\/sudokui\.app\/advent\/$/;
    await expect.poll(() => page.evaluate(() => (window as any).__shared[0])).toMatch(line);
    await win.getByRole('button', { name: 'Admire the grid' }).click();
    await menu.click();
    await share.getByRole('button', { name: 'Your result in door 1' }).click();
    await expect.poll(() => page.evaluate(() => (window as any).__shared[1])).toMatch(line);
  });

  test('a door is played in the Christmas look by default, whatever theme is chosen, and the choice comes back with the next game', async ({ page }) => {
    // the player chose Dark, and it stays their choice
    await page.addInitScript(() => {
      if (!localStorage.getItem('sudokui-settings-v1')) localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { theme: 'dark', themePicked: true }, version: 2 }));
    });
    const look = () =>
      page.evaluate(() => ({
        shown: document.documentElement.dataset.theme,
        chosen: JSON.parse(localStorage.getItem('sudokui-settings-v1')!).state.theme,
        bar: document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content
      }));
    await open(page, '2026-12-10', '/advent/2026/5');
    await opened(page, doors[4].puzzle);
    await expect.poll(() => look().then((l) => l.shown)).toBe('christmas');
    const door = await look();
    expect(door.chosen).toBe('dark');
    // the browser's bar wears the Christmas bar's pine with it
    expect(door.bar).toBe(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bar-bg').trim()));
    // Settings says why, and still shows Dark as the choice
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.locator('[data-section="appearance"]').click();
    const settings = page.getByRole('dialog', { name: 'Settings' });
    await expect(settings.getByText('Advent doors use Christmas unless you choose Winter night. Turn this off to use any theme.')).toBeVisible();
    await expect(settings.getByRole('switch', { name: 'Doors wear the Christmas look' })).toHaveAttribute('aria-checked', 'true');
    await expect(settings.getByRole('radio', { name: 'Dark', exact: true }).or(settings.getByRole('button', { name: 'Dark', exact: true })).first()).toBeVisible();
    await page.keyboard.press('Escape');
    // a game that is no door: the chosen look again
    await page.goto(`/#p=${EASY}`);
    await opened(page, EASY);
    await expect.poll(() => look().then((l) => l.shown)).toBe('dark');
    expect((await look()).bar).not.toBe(door.bar);
  });
  test('with "Doors wear the Christmas look" off, a door shows the chosen look, and on again it wears the Christmas one', async ({ page }) => {
    // the player chose Daylight: a light look
    await page.addInitScript(() => {
      if (!localStorage.getItem('sudokui-settings-v1')) localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { theme: 'light', themePicked: true }, version: 2 }));
    });
    const shown = () => page.evaluate(() => document.documentElement.dataset.theme);
    await open(page, '2026-12-10', '/advent/2026/5');
    await opened(page, doors[4].puzzle);
    await expect.poll(shown).toBe('christmas');
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.locator('[data-section="appearance"]').click();
    const settings = page.getByRole('dialog', { name: 'Settings' });
    const doorLook = settings.getByRole('switch', { name: 'Doors wear the Christmas look' });
    await expect(doorLook).toHaveAttribute('aria-checked', 'true');
    await doorLook.click();
    await expect(doorLook).toHaveAttribute('aria-checked', 'false');
    // off: the door on the board shows Daylight at once, and the bar with it
    await expect.poll(shown).toBe('light');
    await page.keyboard.press('Escape');
    expect(await page.evaluate(() => document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.content)).toBe(
      await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bar-bg').trim())
    );
    // kept on the device: a reload of the door keeps the player's look
    await page.reload();
    await opened(page, doors[4].puzzle);
    await expect.poll(shown).toBe('light');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-settings-v1')!).state)).toMatchObject({ theme: 'light', doorChristmas: false });
    // on again: the door wears the Christmas look
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.locator('[data-section="appearance"]').click();
    await doorLook.click();
    await expect(doorLook).toHaveAttribute('aria-checked', 'true');
    await expect.poll(shown).toBe('christmas');
  });

  test('on a phone, where the theme is chosen in Settings alone, a theme chosen on a door says why it does not show', async ({ page }) => {
    await page.addInitScript(() => {
      if (!localStorage.getItem('sudokui-settings-v1')) localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { theme: 'dark', themePicked: true }, version: 2 }));
    });
    await open(page, '2026-12-10', '/advent/2026/5');
    await opened(page, doors[4].puzzle);
    await expect(page.locator('.theme-btn')).toBeHidden();
    await page.getByRole('button', { name: 'Settings' }).tap();
    await page.locator('[data-section="appearance"]').click();
    const settings = page.getByRole('dialog', { name: 'Settings' });
    await settings.getByRole('button', { name: 'Daylight', exact: true }).tap();
    await expect(settings.getByRole('button', { name: 'Daylight', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect(toast(page)).toHaveText(
      'Advent doors are played in the Christmas look. Your theme is kept for after the door: turn off “Doors wear the Christmas look” in Settings to see it now'
    );
    // whole on the screen, over the dialog
    await expect(toast(page)).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('christmas');
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-settings-v1')!).state.theme)).toBe('light');
  });
  test('the switch for a door\'s look is not in Settings outside the season while no door is on the board', async ({ page }) => {
    await open(page, '2026-10-10', `/#p=${EASY}`);
    await opened(page, EASY);
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.locator('[data-section="appearance"]').click();
    const settings = page.getByRole('dialog', { name: 'Settings' });
    await expect(settings.getByText('Board typeface')).toBeVisible();
    await expect(settings.getByText('Doors wear the Christmas look')).toHaveCount(0);
  });
});

/** the game on the board as a new player meets it, with its level */
const firstGame = (page: Page) =>
  page.evaluate(() => {
    const info = JSON.parse(localStorage.getItem('sudokui-game-v1') ?? '{}').state?.info;
    return info ? { puzzle: info.puzzle as string, level: info.level as string, door: (info.adventDoor ?? null) as number | null, daily: (info.dailyKey ?? null) as string | null } : null;
  });

/** a first visit: nothing saved on the device, the device's date as given */
test.describe('a theme chosen on a door, on a laptop', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('a theme chosen on a door in the Christmas look says in the toast why it does not show, and is kept for after the door', async ({ page }) => {
    // the player chose Dark
    await page.addInitScript(() => {
      if (!localStorage.getItem('sudokui-settings-v1')) localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { theme: 'dark', themePicked: true }, version: 2 }));
    });
    const shown = () => page.evaluate(() => document.documentElement.dataset.theme);
    const chosen = () => page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-settings-v1')!).state.theme);
    const why = 'Advent doors are played in the Christmas look. Your theme is kept for after the door: turn off “Doors wear the Christmas look” in Settings to see it now';
    await open(page, '2026-12-10', '/advent/2026/5');
    await opened(page, doors[4].puzzle);
    await expect.poll(shown).toBe('christmas');
    // the top bar's button: Dark goes on to Daylight, and nothing on screen changes
    await page.locator('.theme-btn').click();
    // said in the app's toast, the live region every notice is read from
    await expect(page.getByRole('status').filter({ hasText: why })).toHaveClass('toast');
    await expect(toast(page)).toHaveText(why);
    expect(await shown()).toBe('christmas');
    await expect.poll(chosen).toBe('light');
    // Settings: Rosé is taken as the choice, the door stays as it is, and the toast says why over the dialog
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.locator('[data-section="appearance"]').click();
    const settings = page.getByRole('dialog', { name: 'Settings' });
    await expect(toast(page)).toHaveText(why);
    await page.evaluate(() => ((window as unknown as { said: ChildNode | null }).said = document.querySelector('.toast')!.firstChild));
    await settings.getByRole('button', { name: 'Rosé', exact: true }).click();
    await expect(settings.getByRole('button', { name: 'Rosé', exact: true })).toHaveAttribute('aria-pressed', 'true');
    // said anew: the same words are drawn again inside the live region, so they are heard again
    await expect(toast(page)).toHaveText(why);
    expect(await page.evaluate(() => (window as unknown as { said: ChildNode }).said.isConnected)).toBe(false);
    await expect(toast(page)).toBeInViewport();
    expect(await shown()).toBe('christmas');
    await expect.poll(chosen).toBe('rose');
    // the Christmas look chosen is what the door shows: nothing to explain
    await expect(toast(page)).toHaveCount(0, { timeout: 15_000 });
    await settings.getByRole('button', { name: 'Christmas', exact: true }).click();
    await expect(settings.getByRole('button', { name: 'Christmas', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(chosen).toBe('christmas');
    await expect(toast(page)).toHaveCount(0);
    // back to Rosé, kept for after the door: a game that is no door shows it
    await settings.getByRole('button', { name: 'Rosé', exact: true }).click();
    await expect(toast(page)).toHaveText(why);
    await page.keyboard.press('Escape');
    await page.goto(`/#p=${EASY}`);
    await opened(page, EASY);
    await expect.poll(shown).toBe('rose');
  });
  test('with "Doors wear the Christmas look" off a theme chosen on a door shows at once, and the toast says nothing of it', async ({ page }) => {
    await page.addInitScript(() => {
      if (!localStorage.getItem('sudokui-settings-v1'))
        localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { theme: 'dark', themePicked: true, doorChristmas: false }, version: 2 }));
    });
    const shown = () => page.evaluate(() => document.documentElement.dataset.theme);
    await open(page, '2026-12-10', '/advent/2026/5');
    await opened(page, doors[4].puzzle);
    await expect.poll(shown).toBe('dark');
    // the top bar's button: Daylight shows
    await page.locator('.theme-btn').click();
    await expect.poll(shown).toBe('light');
    await expect(toast(page).filter({ hasText: 'Christmas look' })).toHaveCount(0);
    // Settings: Rosé shows
    await page.getByRole('button', { name: 'Settings' }).click();
    await page.locator('[data-section="appearance"]').click();
    const settings = page.getByRole('dialog', { name: 'Settings' });
    await settings.getByRole('button', { name: 'Rosé', exact: true }).click();
    await expect.poll(shown).toBe('rose');
    await expect(toast(page).filter({ hasText: 'Christmas look' })).toHaveCount(0);
    // and a game that is no door, with the setting on: the theme shows, and nothing is said
    await settings.getByRole('switch', { name: 'Doors wear the Christmas look' }).click();
    await expect.poll(shown).toBe('christmas');
    await page.keyboard.press('Escape');
    await page.goto(`/#p=${EASY}`);
    await opened(page, EASY);
    await expect.poll(shown).toBe('rose');
    await page.locator('.theme-btn').click();
    await expect.poll(shown).toBe('charcoal');
    await expect(toast(page).filter({ hasText: 'Christmas look' })).toHaveCount(0);
  });
});

async function firstVisit(page: Page, day: string, path = '/') {
  await on(page, day);
  await page.goto(path);
  await expect(page.locator('svg.board')).toBeVisible();
}

test.describe('a first visit in December', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('opens today’s door with its toast, at its address, from 1 to 24 December', async ({ page }) => {
    await firstVisit(page, '2026-12-05');
    await expect.poll(() => firstGame(page)).toEqual({ puzzle: door(5).puzzle, level: 'Easy', door: 5, daily: null });
    await expect(toast(page)).toContainText('Door 5 of the advent calendar. Everyone gets this same board');
    await expect.poll(() => path(page)).toBe('/advent/2026/5');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    // a reload is a returning player: the door on the board, where it was left, no second copy
    await fill(page, door(5).puzzle, 2);
    await page.reload();
    await expect.poll(() => saved(page)).toMatchObject({ puzzle: door(5).puzzle, door: 5, entries: 2, aside: null });
  });

  for (const { home, toastLine } of [
    { home: '/nb/', toastLine: 'Luke 20 i julekalenderen. Alle får det samme brettet' },
    { home: '/es/', toastLine: 'Casilla 20 del calendario de adviento. Todo el mundo recibe este mismo tablero' }
  ])
    test(`at ${home} too, in its language, and from door 19 the door is Medium`, async ({ page }) => {
      await firstVisit(page, '2026-12-20', home);
      await expect.poll(() => firstGame(page)).toEqual({ puzzle: door(20).puzzle, level: 'Medium', door: 20, daily: null });
      await expect(toast(page)).toContainText(toastLine);
      await expect.poll(() => path(page)).toBe(`${home}advent/2026/20`);
    });

  test('on 24 December door 24; a returning player’s game comes back instead', async ({ page }) => {
    await firstVisit(page, '2026-12-24');
    await expect.poll(() => firstGame(page)).toMatchObject({ puzzle: door(24).puzzle, door: 24 });
    // a game of the player's own, then the home page: that game, not the door
    await page.goto(`/#p=${EASY}`);
    await opened(page, EASY);
    await page.goto('/');
    await gameOnBoard(page, EASY);
    await page.waitForTimeout(500);
    expect(await firstGame(page)).toMatchObject({ puzzle: EASY, door: null });
  });

  test('on a laptop the door’s toast keeps off the board, and "You can open sudokUI offline" waits until it has gone, then is the toast', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await firstVisit(page, '2026-12-05');
    await expect(toast(page)).toContainText('Door 5 of the advent calendar. Everyone gets this same board');
    const board = (await page.locator('svg.board').boundingBox())!;
    const line = (await toast(page).boundingBox())!;
    expect(line.y, 'the toast starts below the board').toBeGreaterThanOrEqual(board.y + board.height);
    // the door's line goes first; then the toast says the app is ready offline (the service worker is in by then)
    await expect(toast(page)).toHaveText('You can open sudokUI offline.', { timeout: 10_000 });
    await expect(page.locator('.update-bar')).toHaveCount(0);
  });

  for (const day of ['2026-11-30', '2026-12-25'])
    test(`on ${day} a first visit opens an easy puzzle, as on any day without a door of its own`, async ({ page }) => {
      await firstVisit(page, day);
      await expect.poll(() => firstGame(page)).toMatchObject({ level: 'Easy', door: null, daily: null });
      await page.waitForTimeout(500);
      await expect(toast(page)).toHaveCount(0);
    });
});
