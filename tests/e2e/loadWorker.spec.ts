/**
 * A puzzle that opens with a fresh rating is rated in the worker, and the
 * page goes on painting and taking touches meanwhile (docs/import.md, Load
 * and the worker). Until 1.2.1 Load rated AI Escargot on the main thread, a
 * task of a second and more, and a #p= link, a puzzle typed in and a Learn
 * example did the same.
 *
 * Each case watches the main thread's long tasks (PerformanceObserver) from
 * the press, and counts the ratings asked of the worker (its postMessage).
 */
import { test, expect, Page } from '@playwright/test';

const ESCARGOT = '1....7.9..3..2...8..96..5....53..9...1..8...26....4...3......1..4......7..7...3..';
const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
/** another easy puzzle: EASY with its digits renamed */
const OTHER = EASY.replace(/[1-9]/g, (d) => String((Number(d) % 9) + 1));
/** the longest of the Learn examples to rate, HoDoKu's way */
const LEARN_TECH = 'ALIGNED_PAIR_EXCLUSION';

test.use({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });

/** long tasks and the worker's ratings, recorded from the page's start */
async function watch(page: Page, settings?: Record<string, unknown>) {
  await page.addInitScript((settings) => {
    localStorage.setItem('sudokui-welcomed', '1');
    if (settings) localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: settings, version: 2 }));
    const w = window as unknown as { __long: { start: number; ms: number }[]; __rated: number; __answered: number; __answers: number[] };
    w.__long = [];
    w.__rated = 0;
    w.__answered = 0;
    w.__answers = [];
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) w.__long.push({ start: e.startTime, ms: Math.round(e.duration) });
    }).observe({ type: 'longtask', buffered: true });
    const post = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (this: Worker, message: unknown, ...rest: unknown[]) {
      if ((message as { kind?: string })?.kind === 'preview') w.__rated++;
      return (post as (...a: unknown[]) => void).call(this, message, ...rest);
    } as typeof post;
    // when the worker's last rating came back
    const Original = window.Worker;
    window.Worker = class extends Original {
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        this.addEventListener('message', (e: MessageEvent) => {
          if ((e.data as { type?: string })?.type === 'previewed') w.__answers.push((w.__answered = performance.now()));
        });
      }
    };
  }, settings ?? null);
}

const now = (page: Page) => page.evaluate(() => performance.now());
/** the long tasks since `from` (ms on the page's clock) */
const longSince = (page: Page, from: number) =>
  page.evaluate((from) => (window as unknown as { __long: { start: number; ms: number }[] }).__long.filter((t) => t.start >= from).map((t) => t.ms), from);
const rated = (page: Page) => page.evaluate(() => (window as unknown as { __rated: number }).__rated);
const answered = (page: Page) => page.evaluate(() => (window as unknown as { __answered: number }).__answered);
/** when each of the worker's ratings came back, in order */
const answers = (page: Page) => page.evaluate(() => (window as unknown as { __answers: number[] }).__answers);
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1') ?? '{}').state?.info as { puzzle: string; score: number; level: string } | undefined);
const meta = (page: Page) => page.locator('.topbar .game-meta');

/** the page on an easy game (rated in the worker as it opens: the ratings asked from here on are counted apart, `asked`) */
async function open(page: Page, settings?: Record<string, unknown>) {
  await watch(page, settings);
  await page.goto(`/#p=${EASY}`);
  await expect(page.locator('.topbar .game-meta .level-badge')).toBeVisible();
  await expect.poll(() => rated(page)).toBe(1);
  await page.evaluate(() => ((window as unknown as { __rated: number }).__rated = 0));
}

async function importBox(page: Page) {
  await page.locator('.menu-row button', { hasText: 'Import' }).click();
  const dialog = page.getByRole('dialog', { name: 'Import a puzzle' });
  await expect(dialog).toBeVisible();
  return { dialog, box: dialog.locator('textarea'), load: dialog.getByRole('button', { name: 'Load puzzle' }) };
}

/** AI Escargot on the board, with its rating shown */
async function escargotOn(page: Page) {
  await expect(meta(page)).toContainText('Extreme');
  await expect(meta(page)).toContainText('24894');
  expect(await saved(page)).toMatchObject({ puzzle: ESCARGOT, score: 24894, level: 'Extreme' });
}

test.describe('Load rates in the worker', () => {
  test('pressed at once after the paste: busy, a tap taken while it waits, Extreme 24894, no long task', async ({ page }) => {
    await open(page);
    const { dialog, box, load } = await importBox(page);
    await box.fill(ESCARGOT);
    const from = await now(page);
    await load.click();
    await expect(load).toHaveAttribute('aria-busy', 'true');
    // a tap on the box while Load waits: taken at once (the focus moves), and Load still waits
    await box.evaluate((el) => (el as HTMLTextAreaElement).blur());
    const r = (await box.boundingBox())!;
    await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
    await expect(box).toBeFocused({ timeout: 300 });
    await expect(load).toHaveAttribute('aria-busy', 'true');
    await expect(dialog).toBeHidden({ timeout: 15_000 });
    await escargotOn(page);
    expect(Math.max(0, ...(await longSince(page, from)))).toBeLessThan(200);
    // the preview, asked 300 ms after the paste, joined Load's request
    await page.waitForTimeout(500);
    expect(await rated(page)).toBe(1);
  });

  test('pressed once the preview has its answer: it opens at once, asking nothing more', async ({ page }) => {
    await open(page);
    const { dialog, box, load } = await importBox(page);
    await box.fill(ESCARGOT);
    await expect(dialog.getByRole('button', { name: 'Reveal rating' })).toBeVisible({ timeout: 15_000 });
    const from = await now(page);
    await load.click();
    await expect(dialog).toBeHidden({ timeout: 1000 });
    await escargotOn(page);
    expect(Math.max(0, ...(await longSince(page, from)))).toBeLessThan(200);
    expect(await rated(page)).toBe(1);
  });

  test('pressed while the preview waits on the worker: it joins that request', async ({ page }) => {
    await open(page);
    const { dialog, box, load } = await importBox(page);
    await box.fill(ESCARGOT);
    await expect.poll(() => rated(page)).toBe(1);
    const from = await now(page);
    await load.click();
    await expect(load).toHaveAttribute('aria-busy', 'true');
    await expect(dialog).toBeHidden({ timeout: 15_000 });
    await escargotOn(page);
    expect(Math.max(0, ...(await longSince(page, from)))).toBeLessThan(200);
    expect(await rated(page)).toBe(1);
  });

  test('with the difficulty hidden: no preview, the worker asked at Load, and the rating kept hidden', async ({ page }) => {
    await open(page, { hideRating: true });
    const { dialog, box, load } = await importBox(page);
    await box.fill(ESCARGOT);
    const from = await now(page);
    await load.click();
    await expect(dialog).toBeHidden({ timeout: 15_000 });
    expect(await saved(page)).toMatchObject({ puzzle: ESCARGOT, score: 24894, level: 'Extreme' });
    await expect(meta(page)).not.toContainText('24894');
    await expect(meta(page)).not.toContainText('Extreme');
    expect(Math.max(0, ...(await longSince(page, from)))).toBeLessThan(200);
    expect(await rated(page)).toBe(1);
  });

  test('a slow hidden import has a quiet status, cancelled by a new paste, and never moves Load', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, { hideRating: true });
    // Hold just the next rating so this does not depend on machine speed.
    await page.evaluate(() => {
      const send = Worker.prototype.postMessage;
      Worker.prototype.postMessage = function (this: Worker, message: unknown, ...args: unknown[]) {
        if ((message as { kind?: string })?.kind !== 'preview')
          return (send as (...a: unknown[]) => void).call(this, message, ...args);
      } as typeof send;
    });
    const { dialog, box, load } = await importBox(page);
    await box.fill(ESCARGOT);
    await load.scrollIntoViewIfNeeded();
    const before = await load.boundingBox();
    await load.click();
    const status = dialog.locator('.import-wait');
    await expect(status).toHaveText('Loading…');
    expect(await load.boundingBox()).toEqual(before);
    await expect(dialog).not.toContainText(/24894|Extreme|Reveal rating/);
    expect(await status.locator('span').evaluate((el) => getComputedStyle(el, '::before').animationName)).toBe('none');
    await box.fill(OTHER);
    await expect(status).toBeEmpty();
    await expect(load).not.toHaveAttribute('aria-busy', 'true');
    expect((await saved(page))?.puzzle).toBe(EASY);
  });

  test('a #p= link opens rated by the worker, with no long task on the way', async ({ page }) => {
    await watch(page);
    await page.goto(`/#p=${ESCARGOT}`);
    await escargotOn(page);
    expect(Math.max(0, ...(await longSince(page, 0)))).toBeLessThan(200);
    expect(await rated(page)).toBe(1);
  });

  test('a puzzle typed in: Check & play busy while it rates, then Extreme 24894', async ({ page }) => {
    await open(page);
    await page.locator('.menu-row button', { hasText: 'New' }).click();
    await page.getByRole('dialog', { name: 'New game' }).getByRole('button', { name: /^Type it in/ }).click();
    const board = (await page.locator('svg.board').boundingBox())!;
    const size = board.width / 9;
    for (let i = 0; i < 81; i++) {
      if (ESCARGOT[i] === '.') continue;
      await page.mouse.click(board.x + ((i % 9) + 0.5) * size, board.y + (Math.floor(i / 9) + 0.5) * size);
      await page.keyboard.press(`Digit${ESCARGOT[i]}`);
    }
    const check = page.getByRole('button', { name: /Check & play/ });
    const from = await now(page);
    await check.click();
    await expect(check).toHaveAttribute('aria-busy', 'true');
    await escargotOn(page);
    expect(Math.max(0, ...(await longSince(page, from)))).toBeLessThan(200);
    expect(await rated(page)).toBe(1);
  });

  test('a Learn example opens rated by the worker: no long task while it rates', async ({ page }) => {
    await watch(page);
    await page.goto(`/#learn=${LEARN_TECH}`);
    const open = page.getByRole('button', { name: 'Open this position on the board' });
    await expect(open).toBeVisible();
    const before = await rated(page);
    const from = await now(page);
    await open.click();
    await expect(page.getByRole('dialog')).toHaveCount(0, { timeout: 15_000 });
    await expect(meta(page)).toContainText('9228');
    expect(await rated(page)).toBe(before + 1);
    // the rating is the worker's, and nothing long ran on the page while it worked; the task its
    // answer starts (the practice's walk to its technique by sudokUI's own solver, which is not a
    // rating) is left on the main thread (docs/import.md, Load and the worker)
    const came = await answered(page);
    const tasks = await page.evaluate(
      ([from, came]) => (window as unknown as { __long: { start: number; ms: number }[] }).__long.filter((t) => t.start >= from && t.start < came - 5).map((t) => t.ms),
      [from, came]
    );
    expect(Math.max(0, ...tasks)).toBeLessThan(200);
  });
});

test.describe('a Load that waits can be dropped', () => {
  test('a new paste while A rates: A never opens, and B loads', async ({ page }) => {
    await open(page);
    const { dialog, box, load } = await importBox(page);
    await box.fill(ESCARGOT);
    await load.click();
    await expect(load).toHaveAttribute('aria-busy', 'true');
    await box.fill(OTHER);
    await expect(load).not.toHaveAttribute('aria-busy', 'true');
    // long enough for A's rating to have come
    await page.waitForTimeout(3000);
    await expect(dialog).toBeVisible();
    expect((await saved(page))?.puzzle).toBe(EASY);
    await expect(page.locator('.toast')).toHaveCount(0);
    await load.click();
    await expect(dialog).toBeHidden({ timeout: 15_000 });
    expect((await saved(page))?.puzzle).toBe(OTHER);
  });

  test('Load, then the dialog closed: the game on the board stays, and nothing is said', async ({ page }) => {
    await open(page);
    const { dialog, box, load } = await importBox(page);
    await box.fill(ESCARGOT);
    await load.click();
    await expect(load).toHaveAttribute('aria-busy', 'true');
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();
    await page.waitForTimeout(3000);
    expect((await saved(page))?.puzzle).toBe(EASY);
    await expect(page.locator('.toast')).toHaveCount(0);
  });

  test('Load pressed three times: one load, the game under way set aside once', async ({ page }) => {
    await open(page);
    // a digit in: the game is under way, and goes aside when another opens
    const board = (await page.locator('svg.board').boundingBox())!;
    await page.mouse.click(board.x + board.width / 18, board.y + board.width / 18);
    await page.keyboard.press('Digit4');
    const { dialog, box, load } = await importBox(page);
    await box.fill(ESCARGOT);
    await load.click();
    await load.click();
    await load.click();
    await expect(dialog).toBeHidden({ timeout: 15_000 });
    await escargotOn(page);
    await expect(page.locator('.toast', { hasText: 'where you left it' })).toHaveCount(0);
    // the game under way is the one set aside, not a first Escargot that a second load would have put there
    const aside = await page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1')!).state.setAside?.info?.puzzle ?? null);
    expect(aside).toBe(EASY);
    expect(await rated(page)).toBe(1);
  });

  test('the puzzle already on the board goes on where it was left, rating nothing', async ({ page }) => {
    await watch(page);
    await page.goto(`/#p=${ESCARGOT}`);
    await escargotOn(page);
    expect(await rated(page)).toBe(1);
    const { dialog, box, load } = await importBox(page);
    await box.fill(ESCARGOT);
    const from = await now(page);
    await load.click();
    await expect(dialog).toBeHidden({ timeout: 1000 });
    await expect(page.locator('.toast')).toHaveText('Your game on this puzzle, where you left it');
    expect(Math.max(0, ...(await longSince(page, from)))).toBeLessThan(200);
    expect(await rated(page)).toBe(1);
  });

  test('an address opened while Load waits: the address opens, and Load\'s puzzle never does', async ({ page }) => {
    await open(page);
    const { dialog, box, load } = await importBox(page);
    await box.fill(ESCARGOT);
    await load.click();
    await expect(load).toHaveAttribute('aria-busy', 'true');
    // Escargot's rating, asked first of the same worker, comes first
    await page.evaluate((other) => (location.hash = `#p=${other}`), OTHER);
    await expect.poll(async () => (await saved(page))?.puzzle, { timeout: 15_000 }).toBe(OTHER);
    await expect(page).not.toHaveURL(/#/);
    const there = page.url();
    // long enough for Escargot's rating to have come, and gone unused
    await expect.poll(() => answers(page).then((a) => a.length), { timeout: 15_000 }).toBeGreaterThanOrEqual(2);
    await page.waitForTimeout(500);
    expect((await saved(page))?.puzzle).toBe(OTHER);
    expect(page.url()).toBe(there);
    expect(there).not.toContain('24894');
    await expect(meta(page)).not.toContainText('Extreme');
    // the address took the page to its game, and the dialog with it: no refusal waits there
    await expect(dialog).toBeHidden();
    await expect(page.locator('.toast', { hasText: 'Imported' })).toHaveCount(0);
    const aside = await page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1')!).state.setAside?.info?.puzzle ?? null);
    expect(aside).not.toBe(ESCARGOT);
  });

  test('Load pressed while a link\'s puzzle is still being rated: Load\'s puzzle opens, and the link does not open over it', async ({ page }) => {
    await open(page);
    // the page opened afresh on AI Escargot's link: its rating takes a second and more
    await page.goto(`/#p=${ESCARGOT}`);
    const { dialog, box, load } = await importBox(page);
    await box.fill(OTHER);
    const pressed = await now(page);
    await load.click();
    await expect(dialog).toBeHidden({ timeout: 15_000 });
    expect((await saved(page))?.puzzle).toBe(OTHER);
    // the link's rating was still to come when Load was pressed, and has come since
    await expect.poll(() => answers(page).then((a) => a.length), { timeout: 15_000 }).toBeGreaterThanOrEqual(1);
    expect((await answers(page))[0]).toBeGreaterThan(pressed);
    await page.waitForTimeout(500);
    expect((await saved(page))?.puzzle).toBe(OTHER);
    await expect(meta(page)).not.toContainText('Extreme');
    await expect(page.locator('.toast', { hasText: 'Imported' })).toHaveCount(0);
  });
});

test.describe('ratings have a worker of their own', () => {
  test('New game does not wait behind a preview nobody waits for any more', async ({ page }) => {
    await open(page);
    const { dialog, box } = await importBox(page);
    await box.fill(ESCARGOT);
    await expect.poll(() => rated(page)).toBe(1);
    const before = (await answers(page)).length;
    await dialog.getByRole('button', { name: 'Close' }).click();
    await page.locator('.menu-row button', { hasText: 'New' }).click();
    await page.getByRole('dialog', { name: 'New game' }).getByRole('button', { name: /^Hard/ }).first().click();
    await expect.poll(async () => (await saved(page))?.level, { timeout: 15_000 }).toBe('Hard');
    // the new game came before Escargot's rating, which took its own worker a second and more
    expect((await answers(page)).length).toBe(before);
  });
});
