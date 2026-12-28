/**
 * What an address or a choice asked for may still do when its puzzle has
 * been rated, or the day's list has come (src/ui/links.ts; docs/
 * architecture.md, "A game is never lost"). Back and Forward let no game go,
 * also when the board's game got its first move while the page waited. And on
 * a first visit in December, today's door and the easy puzzle that stands in
 * for it give way to anything the player asks for, from the moment it is
 * asked. The first three cases are from Astra's review of 25 December 2026.
 */
import { test, expect, Page } from '@playwright/test';
import { holdWork } from './holdWork';
import { readFileSync } from 'node:fs';
import { encodePosition } from '../../src/state/positionCode';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const HARD = '..6.....3.5.4...7..7.2...61.3.81.6..5.......7..8.59.4.12...4.8..4...8.3.6.....1..';
const THIRD = '...6..9.1..95....4....4985..241....5....3....9....546..7549....3....12..1.2..3...';
/** two of its givens in one row are the same digit */
const BROKEN = `11${'.'.repeat(79)}`;
/** THIRD as Share's Position link carries it */
const POSITION = encodePosition(
  [...THIRD].map((c) => ({ given: c !== '.', value: c === '.' ? 0 : +c, colors: [], corner: 0, center: 0, excluded: 0 })),
  false
);
const DAILIES = /\/assets\/dailies-[^/]+\.js$/;
const ADVENT = /\/assets\/advent-[^/]+\.js$/;
const SEEDS = /\/assets\/seeds-[^/]+\.js$/;
const WORKER = /\/assets\/worker-[^/]+\.js$/;

test.use({ serviceWorkers: 'block' });

/** holds a file back until released, then lets it come, or fail */
async function hold(page: Page, file: RegExp) {
  let release!: (fails?: 'fails') => void;
  const wait = new Promise<'fails' | undefined>((done) => (release = done));
  await page.route(file, async (route) => {
    await ((await wait) === 'fails' ? route.abort() : route.continue()).catch(() => {});
  });
  return { requested: page.waitForRequest(file), release };
}

type Cell = { value: number; given: boolean; corner: number; center: number };
/** the game on the board and the one set aside: which puzzle, and how many cells the player has worked in */
const saved = (page: Page) =>
  page.evaluate(() => {
    type Game = { info?: { puzzle?: string }; cells?: Cell[]; setAside?: Game | null } | null | undefined;
    const g = JSON.parse(localStorage.getItem('sudokui-game-v1') ?? '{}').state as Game;
    const brief = (x: Game) => (x?.info ? [x.info.puzzle, x.cells?.filter((c) => !c.given && (c.value || c.corner || c.center)).length] : null);
    return { board: brief(g), aside: brief(g?.setAside) };
  });
const holds = (page: Page, board: [string, number], aside: [string, number] | null = null) => expect.poll(() => saved(page)).toEqual({ board, aside });

/** the player's next move: the right digit in the first empty cell, or a corner mark there */
async function move(page: Page, mark = false) {
  const info = await page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1')!).state.info as { puzzle: string; solution: string });
  const i = info.puzzle.indexOf('.');
  const board = page.locator('svg.board');
  await board.scrollIntoViewIfNeeded();
  const box = (await board.boundingBox())!;
  await page.mouse.click(box.x + ((i % 9) + 0.5) * (box.width / 9), box.y + (Math.floor(i / 9) + 0.5) * (box.width / 9));
  await page.keyboard.press(`${mark ? 'Shift+' : ''}Digit${info.solution[i]}`);
}
const follow = (page: Page, hash: string) => page.evaluate((h) => void (location.hash = h), hash);
const hash = (page: Page) => new URL(page.url()).hash;

test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', (route) => route.fulfill({ status: 204 }));
  await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
});

test.describe('Forward to a link that was left lets no game go, though the board’s game got its first move while the page waited', () => {
  for (const mark of [false, true])
    test(`#daily, ${mark ? 'a pencil mark' : 'a digit'}`, async ({ page }) => {
      await page.clock.setFixedTime(new Date('2026-10-12T10:00:00'));
      const list = await hold(page, DAILIES);
      await page.goto(`/#p=${EASY}`);
      await holds(page, [EASY, 0]);
      await move(page);
      await holds(page, [EASY, 1]);
      await follow(page, `p=${HARD}`);
      await holds(page, [HARD, 0], [EASY, 1]);
      await follow(page, 'daily');
      await list.requested;
      await page.goBack();
      await page.goForward();
      await expect(page).toHaveURL(/#daily$/);
      await move(page, mark);
      await holds(page, [HARD, 1], [EASY, 1]);
      const loaded = page.waitForResponse(DAILIES);
      list.release();
      await (await loaded).finished();
      // the address goes back to the board's game, and both are kept
      await expect.poll(() => hash(page)).toBe('');
      await holds(page, [HARD, 1], [EASY, 1]);
      expect(new URL(page.url()).pathname).toBe(`/p/${HARD}`);
      // a link newly followed is a choice, and opens
      await follow(page, `p=${THIRD}`);
      await expect.poll(async () => (await saved(page)).board).toEqual([THIRD, 0]);
    });

  for (const what of ['a puzzle', 'a position'] as const)
    test(`${what}, still being rated`, async ({ page }) => {
      const rating = await holdWork(page, THIRD);
      await page.goto(`/#p=${EASY}`);
      await holds(page, [EASY, 0]);
      await move(page);
      await follow(page, `p=${HARD}`);
      await holds(page, [HARD, 0], [EASY, 1]);
      await follow(page, what === 'a puzzle' ? `p=${THIRD}` : `s=${POSITION}`);
      await rating.asked();
      await page.goBack();
      await page.goForward();
      await expect.poll(() => hash(page)).not.toBe('');
      await move(page);
      await holds(page, [HARD, 1], [EASY, 1]);
      await rating.go();
      await expect.poll(() => hash(page)).toBe('');
      await page.waitForTimeout(500);
      await holds(page, [HARD, 1], [EASY, 1]);
    });
});

test.describe('nor does it when the page is loaded again on the way, or another window has played meanwhile', () => {
  /** EASY with a move kept, HARD on the board, and an entry after it whose link was left before it could open */
  async function leftBehind(page: Page, link: string) {
    await page.goto(`/#p=${EASY}`);
    await holds(page, [EASY, 0]);
    await move(page);
    await holds(page, [EASY, 1]);
    await follow(page, `p=${HARD}`);
    await holds(page, [HARD, 0], [EASY, 1]);
    await follow(page, link);
    await page.goBack();
    await expect.poll(() => hash(page)).toBe('');
  }

  for (const moved of [true, false])
    test(`a reload while #daily waits, ${moved ? 'then a first move: it opens nothing' : 'and no move: it opens after all'}`, async ({ page }) => {
      await page.clock.setFixedTime(new Date('2026-10-12T10:00:00'));
      const list = await hold(page, DAILIES);
      await leftBehind(page, 'daily');
      await page.goForward();
      await expect(page).toHaveURL(/#daily$/);
      await page.reload();
      await page.locator('svg.board').waitFor();
      if (moved) {
        await move(page);
        await holds(page, [HARD, 1], [EASY, 1]);
      }
      list.release();
      if (moved) {
        await page.waitForResponse(DAILIES).catch(() => {});
        await page.waitForTimeout(300);
        await holds(page, [HARD, 1], [EASY, 1]);
        await expect(page).toHaveURL((url) => url.pathname === `/p/${HARD}`);
        expect(hash(page)).toBe('');
      } else {
        await expect(page).toHaveURL(/\/daily\/2026-10-12$/);
        await expect.poll(async () => (await saved(page)).aside).toEqual([EASY, 1]);
      }
    });

  test('Forward in the window behind the cover, the other window having played on: Play here opens nothing', async ({ page, context }) => {
    const rating = await holdWork(page, THIRD);
    await leftBehind(page, `p=${THIRD}`);
    await rating.go();
    await move(page);
    await holds(page, [HARD, 1], [EASY, 1]);
    const other = await context.newPage();
    await other.route('**/api/**', (route) => route.fulfill({ status: 204 }));
    await other.goto('/');
    await page.getByRole('button', { name: 'Play here' }).waitFor();
    // (as it opened in the other window, the game is paused there)
    await other.getByRole('button', { name: 'Resume' }).first().click();
    const second = [...HARD].findIndex((c, i) => c === '.' && i > HARD.indexOf('.'));
    const box = (await other.locator('svg.board').boundingBox())!;
    await other.mouse.click(box.x + ((second % 9) + 0.5) * (box.width / 9), box.y + (Math.floor(second / 9) + 0.5) * (box.width / 9));
    await other.keyboard.press('Shift+Digit1');
    await holds(other, [HARD, 2], [EASY, 1]);
    await page.goForward();
    await expect.poll(() => hash(page)).toBe(`#p=${THIRD}`);
    await page.getByRole('button', { name: 'Play here' }).click();
    await expect(page.getByRole('button', { name: 'Play here' })).toHaveCount(0);
    await expect.poll(() => hash(page)).toBe('');
    await holds(page, [HARD, 2], [EASY, 1]);
  });

  test('a link typed over the cover and left again by a jump of two: Play here opens nothing', async ({ page, context }) => {
    await page.goto(`/#p=${EASY}`);
    await holds(page, [EASY, 0]);
    await move(page);
    await follow(page, `p=${HARD}`);
    await holds(page, [HARD, 0], [EASY, 1]);
    await move(page);
    await holds(page, [HARD, 1], [EASY, 1]);
    const other = await context.newPage();
    await other.route('**/api/**', (route) => route.fulfill({ status: 204 }));
    await other.goto('/');
    await page.getByRole('button', { name: 'Play here' }).waitFor();
    await follow(page, `p=${THIRD}`);
    await page.evaluate(() => history.go(-2));
    await expect.poll(() => hash(page)).toBe('');
    await page.getByRole('button', { name: 'Play here' }).click();
    await expect(page).toHaveURL((url) => url.pathname === `/p/${HARD}`);
    await holds(page, [HARD, 1], [EASY, 1]);
  });
});

test('Forward to a left link whose puzzle has come another way since: the address is the board’s, and a reload keeps the board', async ({ page }) => {
  const rating = await holdWork(page, HARD);
  await page.goto(`/#p=${EASY}`);
  await holds(page, [EASY, 0]);
  await move(page);
  await follow(page, `p=${HARD}`);
  await rating.asked();
  await page.goBack();
  await rating.go();
  await page.locator('.menu-row button', { hasText: 'Import' }).click();
  await page.locator('.import-dialog textarea').first().fill(HARD);
  await page.locator('.import-load').click();
  await holds(page, [HARD, 0], [EASY, 1]);
  await move(page);
  await holds(page, [HARD, 1], [EASY, 1]);
  await page.goForward();
  await expect.poll(() => new URL(page.url()).pathname + hash(page)).toBe(`/p/${HARD}`);
  await page.reload();
  await page.locator('svg.board').waitFor();
  await holds(page, [HARD, 1], [EASY, 1]);
});

test.describe('two changes of the address in one go', () => {
  test('a puzzle’s link taken off again at once opens nothing', async ({ page }) => {
    await page.goto(`/#p=${EASY}`);
    await holds(page, [EASY, 0]);
    await page.evaluate((p) => {
      location.hash = `p=${p}`;
      location.hash = '';
    }, HARD);
    // (long enough for the puzzle to be rated and open, had it been followed)
    await page.waitForTimeout(2500);
    await holds(page, [EASY, 0]);
  });

  test('of two links the last one opens, also when it is the first one again', async ({ page }) => {
    await page.goto(`/#p=${EASY}`);
    await holds(page, [EASY, 0]);
    await page.evaluate(([a, b]) => {
      for (const p of [a, b, a]) location.hash = `p=${p}`;
    }, [HARD, THIRD]);
    await holds(page, [HARD, 0]);
    await page.waitForTimeout(2500);
    await holds(page, [HARD, 0]);
    // and a link followed after that still opens
    await follow(page, `p=${THIRD}`);
    await holds(page, [THIRD, 0]);
  });
});

test('a link that waits when a level is chosen in New, and New is cancelled: neither opens, and the address is the board’s again', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-10-12T10:00:00'));
  const list = await hold(page, DAILIES);
  const seeds = await hold(page, /\/assets\/seeds-[^/]*\.js$/);
  await page.goto(`/#p=${EASY}`);
  await holds(page, [EASY, 0]);
  await follow(page, 'daily');
  await list.requested;
  await page.locator('.menu-row button', { hasText: 'New' }).click();
  await page.getByRole('dialog', { name: 'New game' }).locator('.level-row[data-level="Extreme"]').click();
  await seeds.requested;
  list.release();
  await expect.poll(() => hash(page)).toBe('');
  await holds(page, [EASY, 0]);
});

test('a link that opened nothing leaves the text typed in Import alone', async ({ page }) => {
  const list = await hold(page, DAILIES);
  await page.goto(`/p/${EASY}`);
  await holds(page, [EASY, 0]);
  await follow(page, 'daily');
  await list.requested;
  await page.locator('.menu-row button', { hasText: 'New' }).first().click();
  await page.getByRole('dialog').locator('.level-row[data-level="Easy"]').click();
  await expect.poll(async () => (await saved(page)).board?.[0]).not.toBe(EASY);
  await page.locator('.menu-row button', { hasText: 'Import' }).click();
  await page.locator('textarea').first().fill(HARD.slice(0, 40));
  list.release();
  await expect.poll(() => hash(page)).toBe('');
  await page.waitForTimeout(300);
  await expect(page.locator('textarea').first()).toHaveValue(HARD.slice(0, 40));
});

test.describe('a first visit on 5 December', () => {
  const door = (page: Page) =>
    page.evaluate(() => (JSON.parse(localStorage.getItem('sudokui-game-v1') ?? '{}').state?.info?.adventDoor ?? null) as number | null);
  const importIt = async (page: Page, text: string) => {
    await page.locator('.menu-row button', { hasText: 'Import' }).click();
    await page.locator('textarea').first().fill(text);
    await page.locator('.import-load').click();
  };
  test.beforeEach(({ page }) => page.clock.setFixedTime(new Date('2026-12-05T10:00:00')));

  for (const way of ['link', 'Import', 'Import of a link'] as const)
    test(`a puzzle asked for by ${way} comes, even when the door is there before its rating`, async ({ page }) => {
      const rating = await holdWork(page, HARD);
      const doors = await hold(page, ADVENT);
      await page.goto('/');
      await doors.requested;
      if (way === 'link') await follow(page, `p=${HARD}`);
      else await importIt(page, way === 'Import' ? HARD : `https://sudokui.app/p/${HARD}`);
      await rating.asked();
      const file = page.waitForResponse(ADVENT);
      doors.release();
      await (await file).finished();
      await page.waitForTimeout(700);
      expect(await saved(page), 'the door waits').toEqual({ board: null, aside: null });
      await rating.go();
      await holds(page, [HARD, 0]);
      await page.waitForTimeout(500);
      await holds(page, [HARD, 0]);
      await expect(page.getByRole('dialog')).toHaveCount(0);
    });

  test('the door opens after all when nothing comes of what was asked for', async ({ page }) => {
    const doors = await hold(page, ADVENT);
    await page.goto('/');
    await doors.requested;
    await follow(page, `p=${BROKEN}`);
    doors.release();
    await expect.poll(() => door(page)).toBe(5);
    await expect.poll(() => new URL(page.url()).pathname).toBe('/advent/2026/5');
    expect(hash(page)).toBe('');
  });

  for (const left of ['a link, then Back', 'Import, then Escape'] as const)
    test(`${left}: what the player gave up holds the door back no longer`, async ({ page }) => {
      const rating = await holdWork(page, HARD);
      const doors = await hold(page, ADVENT);
      await page.goto('/');
      await doors.requested;
      if (left === 'a link, then Back') await follow(page, `p=${HARD}`);
      else await importIt(page, HARD);
      await rating.asked();
      doors.release();
      if (left === 'a link, then Back') await page.goBack();
      else await page.keyboard.press('Escape');
      await expect.poll(() => door(page)).toBe(5);
      // and what was given up opens nothing when it comes at last
      await rating.go();
      await page.waitForTimeout(700);
      expect(await door(page)).toBe(5);
    });

  test('a daily that never comes, given up for a level that is cancelled: the door opens', async ({ page }) => {
    const list = await hold(page, DAILIES);
    const making = await holdWork(page, '"kind":"level"');
    const doors = await hold(page, ADVENT);
    await page.goto('/');
    await doors.requested;
    const choose = async (what: string) => {
      await page.locator('.menu-row button', { hasText: 'New' }).first().click();
      await page.getByRole('dialog').locator('button', { hasText: what }).first().click();
    };
    await choose('Daily');
    await list.requested;
    doors.release();
    await choose('Extreme');
    await making.asked();
    await page.getByRole('dialog', { name: /Generating/ }).getByRole('button', { name: 'Cancel' }).click();
    await expect.poll(() => door(page)).toBe(5);
  });

  test('why today’s daily did not come is still said over the door that opens in its place', async ({ page }) => {
    const list = await hold(page, DAILIES);
    const doors = await hold(page, ADVENT);
    await page.goto('/');
    await doors.requested;
    await page.locator('.menu-row button', { hasText: 'New' }).first().click();
    await page.getByRole('dialog').locator('button', { hasText: 'Daily' }).first().click();
    await list.requested;
    const file = page.waitForResponse(ADVENT);
    doors.release();
    await (await file).finished();
    list.release('fails');
    await expect.poll(() => door(page)).toBe(5);
    await page.waitForTimeout(700);
    await expect(page.locator('.toast')).toContainText('Today’s daily could not be loaded');
  });

  test('a level whose puzzles do not come can be cancelled, and the door opens', async ({ page }) => {
    const seeds = await hold(page, SEEDS);
    const doors = await hold(page, ADVENT);
    await page.goto('/');
    await doors.requested;
    await page.locator('.menu-row button', { hasText: 'New' }).first().click();
    await page.getByRole('dialog').locator('.level-row[data-level="Extreme"]').click();
    await seeds.requested;
    doors.release();
    await page.getByRole('dialog', { name: /Generating/ }).getByRole('button', { name: 'Cancel' }).click();
    await expect.poll(() => door(page)).toBe(5);
  });

  test('a page that lost the play before its first game opens one when it has it back', async ({ page, context }) => {
    const doors = await hold(page, ADVENT);
    await page.goto('/');
    await doors.requested;
    const other = await context.newPage();
    await other.clock.setFixedTime(new Date('2026-12-05T10:00:00'));
    // (the other window takes the play and goes again before it has a game: its calendar never comes)
    await hold(other, ADVENT);
    await other.goto('/');
    await expect(page.getByRole('button', { name: 'Play here' })).toBeVisible();
    doors.release();
    await page.waitForTimeout(500);
    await other.close();
    await expect.poll(() => door(page), { timeout: 8000 }).toBe(5);
  });

  test('a calendar that does not come: the page says it is loading, then opens an easy puzzle, and a late door opens nothing', async ({ page }) => {
    const doors = await hold(page, ADVENT);
    await page.goto('/');
    await doors.requested;
    await expect(page.locator('.toast')).toHaveText('Loading…');
    await expect.poll(async () => (await saved(page)).board?.[1], { timeout: 6000 }).toBe(0);
    await expect(page.locator('.toast')).toHaveCount(0);
    const [first] = (await saved(page)).board!;
    const file = page.waitForResponse(ADVENT);
    doors.release();
    await (await file).finished();
    await page.waitForTimeout(700);
    await holds(page, [first as string, 0]);
    expect(await door(page)).toBeNull();
  });

  test('the easy puzzle waits too, for a link asked for while the calendar does not come', async ({ page }) => {
    const rating = await holdWork(page, HARD);
    const doors = await hold(page, ADVENT);
    await page.goto('/');
    await doors.requested;
    await follow(page, `p=${HARD}`);
    await rating.asked();
    await page.waitForTimeout(4000);
    expect(await saved(page)).toEqual({ board: null, aside: null });
    await rating.go();
    await holds(page, [HARD, 0]);
  });
});

test.describe('a first visit on 12 October is never left with an empty board', () => {
  test.beforeEach(({ page }) => page.clock.setFixedTime(new Date('2026-10-12T10:00:00')));

  test('the first Easy draw skips S28 without using it up', async ({ page }) => {
    // Aim the random draw directly at S28. Draws store source indices, not display numbers.
    const deck: [string, number][] = JSON.parse(readFileSync('src/content/logoPuzzles.json', 'utf8')).Easy;
    const index = deck.findIndex(([digits]) => digits === '746894963781519453641512326157');
    expect(index).toBeGreaterThanOrEqual(0);
    await page.addInitScript((value) => { Math.random = () => value; }, (index + 0.5) / deck.length);
    await page.goto('/');
    await expect.poll(async () => (await saved(page)).board?.[1]).toBe(0);
    const drawn = await page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-logo-v1-Easy') ?? '[]') as number[]);
    expect(drawn).toHaveLength(1);
    expect(drawn).not.toContain(index);
    expect(String((await saved(page)).board?.[0]).replaceAll('.', '')).toBe(deck[drawn[0]][0]);
  });

  test('when the practice a Learn page asked for is cancelled', async ({ page }) => {
    const making = await holdWork(page, '"kind":"tech"');
    await page.goto('/#practice=x-wing');
    await making.asked();
    await page.getByRole('dialog', { name: /Generating/ }).getByRole('button', { name: 'Cancel' }).click();
    await expect.poll(async () => (await saved(page)).board?.[1]).toBe(0);
    await expect.poll(() => new URL(page.url()).hash).toBe('');
  });

  test('when no puzzle can be made at all', async ({ page }) => {
    await page.route(WORKER, (route) => route.abort());
    await page.goto(`/#p=${BROKEN}`);
    await expect.poll(async () => (await saved(page)).board?.[1], { timeout: 8000 }).toBe(0);
  });

  test('and a puzzle made in the background covers nothing the player reads', async ({ page }) => {
    const making = await holdWork(page, '"kind":"level"');
    await page.goto('/#learn=x-wing');
    await making.asked();
    await page.waitForTimeout(700);
    await expect(page.getByRole('dialog')).toHaveCount(1);
    await making.go();
    await expect.poll(async () => (await saved(page)).board?.[1]).toBe(0);
    await expect(page.getByRole('dialog')).toHaveCount(1);
  });
});

test('a shared puzzle nobody can play brings a first game of the page’s own, which gives way to a link followed meanwhile', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-10-12T10:00:00'));
  const rating = await holdWork(page, HARD);
  const making = await holdWork(page, '"kind":"level"');
  await page.goto(`/#p=${BROKEN}`);
  await making.asked();
  await follow(page, `p=${HARD}`);
  await rating.asked();
  await making.go();
  await page.waitForTimeout(1500);
  expect(await saved(page), 'the easy puzzle waits').toEqual({ board: null, aside: null });
  await rating.go();
  await holds(page, [HARD, 0]);
  await page.waitForTimeout(500);
  await holds(page, [HARD, 0]);
});

test('a link to a puzzle nobody can play, shared before anything was put on the board, says so in the tab too, and the game stays', async ({ page }) => {
  await page.goto(`/#p=${HARD}`);
  await holds(page, [HARD, 0]);
  const position = encodePosition([...BROKEN].map((c) => ({ given: c !== '.', value: c === '.' ? 0 : +c, colors: [], corner: 0, center: 0, excluded: 0 })), false);
  await follow(page, `s=${position}`);
  await expect(page.locator('.toast')).toContainText('The shared puzzle could not be opened.');
  await holds(page, [HARD, 0]);
  expect(hash(page)).toBe('');
});

for (const [name, bad] of [
  ['that lost its last cells', HARD.slice(0, 78)],
  ['whose puzzle has no solution', BROKEN]
]) {
  test(`a #p= link ${name}, opened in the tab, says so, and the game stays`, async ({ page }) => {
    await page.goto(`/#p=${HARD}`);
    await holds(page, [HARD, 0]);
    await follow(page, `p=${bad}`);
    await expect(page.locator('.toast')).toContainText('The shared puzzle could not be opened.');
    await holds(page, [HARD, 0]);
    // and it leaves the address, as a link that opened does
    expect(hash(page)).toBe('');
  });
}

test('a new player who opens a #p= link that lost its last cells is told, with a first game under the line', async ({ page }) => {
  await page.goto(`/#p=${HARD.slice(0, 78)}`);
  await expect(page.locator('.toast')).toContainText('The shared puzzle could not be opened.');
  await expect.poll(() => saved(page).then((s) => !!s.board)).toBe(true);
  await expect(page.locator('.toast')).toContainText('The shared puzzle could not be opened.');
});
