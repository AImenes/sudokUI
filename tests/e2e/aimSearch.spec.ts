/**
 * "Find a puzzle", the search of "Aim for a rating", in a real browser on
 * the production build (src/ui/AimFind.tsx, src/state/aimSearch.ts,
 * docs/new-game.md): a hit from the pools of ready puzzles; a hit the
 * worker finds, within ten of the aim or, above 500, within 2% of it; a
 * search that says how many it has tried and the closest so far, stopped
 * and played from the closest; one that stops by itself after a minute
 * (the page's clock is moved on: the product's minute is not made
 * shorter); a double press on Find a puzzle, which starts it and does not
 * stop it; the part holding still as the search goes; another aim and the
 * dialog closing ending it; a player without uniqueness served by the
 * rating without it; and its words in Norwegian and Spanish. The matching
 * and the closest themselves are tests/aimSearch.test.ts.
 *
 * The searches that must go on without a hit are a search of the test's
 * own (aimMenu.ts, standInSearch): no aim the menu allows is rare enough
 * to keep the worker's own search from hitting while a test looks on.
 */
import { test, expect, Page, Locator } from '@playwright/test';
import { ratePuzzle } from '../../src/engine/humanSolver';
import { toEntry } from '../../src/engine/worker';
import type { PoolEntry } from '../../src/engine/worker';
import { NO_UNIQUENESS_ORDER } from '../../src/engine/ratings';
import { EASY, openApp, openAim, field, rating, level, standInSearch, aimsAsked } from './aimMenu';

test.use({ serviceWorkers: 'block' });

// puzzles the generator made, rated here as the app rates them: a Hard one
// near 700, an Extreme one far under 4000 (2682) and one nearer it (3132; 3416 before the chains
// were searched breadth first, 18 December 2026, and 3776 before the general Sue de Coq of 17
// December 2026)
const HARD = '34.....67..87..3.5.......2..9.872....7.1.9.8....563.9..2.......4.9..56..73.....14';
const EXTREME = '.2..8...3....3.7..5.97..8..4..2..97.9.......5.87..9..6..4..23.7..5.9....2...6..4.';
const NEARER = '7...54..3..2.6..........7653.1..6....8.....46.7...9.......8.91.......8.4..4.13..7';
/** a no-break space: a level and its rating never part at a line's end */
const NB = '\u00a0';

/** a puzzle as the pools keep it, with its rating without uniqueness */
const pooled = (puzzle: string): PoolEntry => toEntry({ puzzle, rating: ratePuzzle(puzzle)! }, ratePuzzle(puzzle, NO_UNIQUENESS_ORDER));


/** the game and the pools as they are saved */
const saved = (page: Page) =>
  page.evaluate(() => {
    const game = JSON.parse(localStorage.getItem('sudokui-game-v1') ?? '{}').state ?? {};
    const pools = JSON.parse(localStorage.getItem('sudokui-pools-v14') ?? '{}') as Record<string, { puzzle: string }[]>;
    return {
      puzzle: (game.info?.puzzle ?? null) as string | null,
      level: (game.info?.level ?? null) as string | null,
      score: (game.info?.score ?? null) as number | null,
      secret: !!game.info?.secret,
      pooled: [...new Set(Object.values(pools).flatMap((p) => p.map((e) => e.puzzle)))]
    };
  });

test.describe('Find a puzzle', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  /** the level and the rating the top bar shows */
  const shown = async (page: Page) => ({
    level: await page.locator('.topbar .game-meta .level-badge').innerText(),
    score: Number(await page.locator('.topbar .score-btn strong').innerText())
  });

  /** an aim set by the chips and the number field */
  async function setAim(aim: Locator, name: string, to: number) {
    await level(aim, name).check();
    await field(aim).fill(String(to));
    await field(aim).press('Enter');
    expect(await rating(aim)).toBe(to);
  }

  test('a ready puzzle that fits starts at once: an ordinary game, its level and rating on show, gone from the pool', async ({ page }) => {
    const hard = pooled(HARD);
    expect(hard.level).toBe('Hard');
    expect(Math.abs(hard.score - 700)).toBeLessThanOrEqual(10);
    await openApp(page, { pools: { 'level:Hard': [hard] } });
    const { dialog, aim } = await openAim(page);
    // Find a puzzle: under the dial, across the part, a finger high, the last of the part's stops for the keyboard
    const [find, dial] = [(await aim.locator('.aim-find').boundingBox())!, (await aim.locator('.aim-dial').boundingBox())!];
    expect(find.y).toBeGreaterThan(dial.y + dial.height);
    expect(find.width).toBeGreaterThanOrEqual(dial.width - 1);
    expect(find.height).toBeGreaterThanOrEqual(44);
    await aim.getByRole('button', { name: '10 higher' }).focus();
    await page.keyboard.press('Tab');
    await expect(aim.getByRole('button', { name: 'Find a puzzle' })).toBeFocused();
    await setAim(aim, 'Hard', 700);
    await aim.getByRole('button', { name: 'Find a puzzle' }).tap();
    await expect(dialog).toHaveCount(0);
    await expect(page.locator('.topbar .game-meta .level-badge')).toHaveText('Hard');
    const game = await saved(page);
    expect(game.level).toBe('Hard');
    expect(Math.abs(game.score! - 700)).toBeLessThanOrEqual(10);
    expect(game.secret).toBe(false);
    expect(await shown(page)).toEqual({ level: 'Hard', score: game.score });
    // the puzzle on the board is in no pool any more
    expect(game.pooled).not.toContain(game.puzzle);
    expect(game.puzzle).toBe(HARD);
  });

  test('the worker searches where no ready puzzle fits, and its hit starts the game: of the level, rated within ten of the aim', async ({ page }) => {
    await openApp(page);
    const { dialog, aim } = await openAim(page);
    await setAim(aim, 'Easy', 320);
    await aim.getByRole('button', { name: 'Find a puzzle' }).tap();
    await expect(dialog).toHaveCount(0, { timeout: 25_000 });
    await expect(page.locator('.topbar .game-meta .level-badge')).toHaveText('Easy');
    const game = await saved(page);
    expect(game.puzzle).not.toBe(EASY);
    expect(game.level).toBe('Easy');
    expect(Math.abs(game.score! - 320)).toBeLessThanOrEqual(10);
    // as a rating of it confirms
    const rated = ratePuzzle(game.puzzle!)!;
    expect({ level: rated.level, score: rated.score }).toEqual({ level: game.level, score: game.score });
    expect(await shown(page)).toEqual({ level: 'Easy', score: game.score });
    expect(game.pooled).not.toContain(game.puzzle);
  });

  test('above 500 the worker’s hit is rated within 2% of the aim: any level, within 20 of 1000', async ({ page }) => {
    await openApp(page);
    const { dialog, aim } = await openAim(page);
    await setAim(aim, 'Any', 1000);
    await aim.getByRole('button', { name: 'Find a puzzle' }).tap();
    await expect(dialog).toHaveCount(0, { timeout: 25_000 });
    const game = await saved(page);
    expect(game.puzzle).not.toBe(EASY);
    expect(Math.abs(game.score! - 1000)).toBeLessThanOrEqual(20);
    const rated = ratePuzzle(game.puzzle!)!;
    expect({ level: rated.level, score: rated.score }).toEqual({ level: game.level, score: game.score });
    expect(await shown(page)).toEqual({ level: rated.level, score: game.score });
    expect(game.pooled).not.toContain(game.puzzle);
  });

  /**
   * The pools with an Extreme puzzle ready, and something in each pool the
   * app stocks by itself a few seconds after it starts (src/content/seeds.ts,
   * SEEDED_LEVELS), so that nothing but the search under test files
   * puzzles: the Hard one is no Extreme puzzle, and is never a candidate.
   */
  const READY = (extreme: PoolEntry) => ({ 'level:Extreme': [extreme], 'level:Nightmare': [extreme], 'level:Unfair': [pooled(HARD)] });

  /**
   * A search under way that does not hit: the test's own (standInSearch),
   * for a rating no Extreme puzzle of the pool has, so the closest is the
   * pool's from the start; `nearer`: what the search then meets.
   */
  async function searching(page: Page, { nearer = [] as PoolEntry[], wait = 0 } = {}) {
    const extreme = pooled(EXTREME);
    expect(extreme).toMatchObject({ level: 'Extreme', score: 2682 });
    await standInSearch(page, { nearer, wait });
    await openApp(page, { pools: READY(extreme) });
    const { dialog, aim } = await openAim(page);
    await setAim(aim, 'Extreme', 3990);
    await aim.getByRole('button', { name: 'Find a puzzle' }).tap();
    const status = aim.locator('.aim-status [role="status"]');
    await expect(status).toHaveText(new RegExp(`^Closest so far: Extreme${NB}·${NB}\\d+$`));
    await expect(aim.getByRole('button', { name: 'Stop' })).toBeVisible();
    await expect(aim.getByRole('button', { name: 'Find a puzzle' })).toHaveCount(0);
    await expect(aim.getByRole('button', { name: 'Play this one' })).toBeVisible();
    // the menu asked for the aim as it stands, once
    expect(await aimsAsked(page)).toEqual({ asked: [{ level: 'Extreme', rating: 3990, noUniqueness: false }], cancelled: 0, running: 1 });
    return { dialog, aim, status, extreme };
  }
  const tried = async (aim: Locator) => Number(((await aim.locator('.aim-tried').innerText()).match(/^(\d+) puzzles? tried$/) ?? [])[1] ?? NaN);

  test('while it runs it says how many it has tried and the closest so far; stopped, the closest is played', async ({ page }) => {
    const nearer = pooled(NEARER);
    expect(nearer).toMatchObject({ level: 'Extreme', score: 3132, fit: true });
    const { dialog, aim, status, extreme } = await searching(page, { nearer: [nearer], wait: 12 });
    // the pool's own puzzle is the closest from the start
    expect(await status.evaluate((el) => el.textContent)).toBe(`Closest so far: Extreme${NB}·${NB}${extreme.score}`);
    // the search is at work: the count rises
    await expect.poll(() => tried(aim), { timeout: 15_000 }).toBeGreaterThan(0);
    const first = await tried(aim);
    await expect.poll(() => tried(aim), { timeout: 15_000 }).toBeGreaterThan(first);
    // and a nearer puzzle it meets takes the pool's place
    await expect(status).toHaveText(`Closest so far: Extreme · ${nearer.score}`);
    await aim.getByRole('button', { name: 'Stop' }).tap();
    await expect(status).toHaveText(`Stopped. The closest: Extreme · ${nearer.score}`);
    expect(await status.evaluate((el) => el.textContent)).toBe(`Stopped. The closest: Extreme${NB}·${NB}${nearer.score}`);
    await expect(aim.getByRole('button', { name: 'Find a puzzle' })).toBeVisible();
    await expect(aim.getByRole('button', { name: 'Stop' })).toHaveCount(0);
    await expect(aim.locator('.aim-tried')).toHaveCount(0);
    expect(await aimsAsked(page)).toMatchObject({ cancelled: 1, running: 0 });
    // the line breaks before the level, never between it and its rating: no rating alone on the last line
    const lines = await status.evaluate((el) => {
      const text = el.firstChild as Text;
      const whole = text.data;
      const part = (from: number, to: number) => {
        const r = document.createRange();
        r.setStart(text, from);
        r.setEnd(text, to);
        return [...r.getClientRects()].map((b) => Math.round(b.top));
      };
      const at = whole.indexOf('Extreme');
      return { all: [...new Set(part(0, whole.length))].length, pair: [...new Set(part(at, whole.length))].length };
    });
    expect(lines.all).toBe(2);
    expect(lines.pair).toBe(1);
    await aim.getByRole('button', { name: 'Play this one' }).tap();
    await expect(dialog).toHaveCount(0);
    await expect(page.locator('.topbar .game-meta .level-badge')).toHaveText('Extreme');
    const game = await saved(page);
    expect({ puzzle: game.puzzle, level: game.level, score: game.score }).toEqual({ puzzle: NEARER, level: 'Extreme', score: nearer.score });
    expect(await shown(page)).toEqual({ level: 'Extreme', score: nearer.score });
    // filed as every candidate is, and out of the pools once it is played; the pool's own stays
    expect(game.pooled).not.toContain(NEARER);
    expect(game.pooled).toContain(EXTREME);
  });

  test('after a minute without a hit it stops by itself and offers the closest, saying how near a hit would have been', async ({ page }) => {
    const { dialog, aim, status, extreme } = await searching(page);
    // most of the minute gone (the seconds the test itself has taken are within the rest)
    await page.clock.fastForward(50_000);
    await expect(aim.getByRole('button', { name: 'Stop' })).toBeVisible();
    await expect(status).toHaveText(`Closest so far: Extreme · ${extreme.score}`);
    await page.clock.fastForward(10_000);
    // 2% of 3990, to the whole point
    await expect(status).toHaveText(`Nothing within 79 of 3990 after a minute. The closest: Extreme · ${extreme.score}`);
    expect(await status.evaluate((el) => el.textContent)).toContain(`Extreme${NB}·${NB}${extreme.score}`);
    await expect(aim.getByRole('button', { name: 'Find a puzzle' })).toBeVisible();
    await expect(aim.getByRole('button', { name: 'Stop' })).toHaveCount(0);
    expect(await aimsAsked(page)).toMatchObject({ cancelled: 1, running: 0 });
    await aim.getByRole('button', { name: 'Play this one' }).tap();
    await expect(dialog).toHaveCount(0);
    expect(await shown(page)).toEqual({ level: 'Extreme', score: extreme.score });
    expect((await saved(page)).puzzle).toBe(EXTREME);
  });

  test('under 500 the line names ten, the window there', async ({ page }) => {
    await standInSearch(page);
    await openApp(page, { pools: { ...READY(pooled(EXTREME)), 'level:Easy': [pooled(EASY)] } });
    const { aim } = await openAim(page);
    await setAim(aim, 'Easy', 400);
    await aim.getByRole('button', { name: 'Find a puzzle' }).tap();
    const status = aim.locator('.aim-status [role="status"]');
    await expect(status).toHaveText('Closest so far: Easy · 196');
    await page.clock.fastForward(60_000);
    await expect(status).toHaveText('Nothing within 10 of 400 after a minute. The closest: Easy · 196');
  });

  test('a double click or a double tap on Find a puzzle starts the search and does not stop it; Stop, pressed by itself, stops it', async ({ page }) => {
    await standInSearch(page);
    await openApp(page, { pools: READY(pooled(EXTREME)) });
    const { aim } = await openAim(page);
    await setAim(aim, 'Extreme', 3990);
    const find = aim.getByRole('button', { name: 'Find a puzzle' });
    const stop = aim.getByRole('button', { name: 'Stop' });
    const status = aim.locator('.aim-status [role="status"]');
    const running = async () => {
      await expect(stop).toBeVisible();
      await expect(find).toHaveCount(0);
      await expect(status).toHaveText(/^Closest so far: /);
    };
    // a double click: its second half lands on Stop, which stands where Find a puzzle stood
    await find.dblclick();
    await running();
    await page.waitForTimeout(700);
    await running();
    expect(await aimsAsked(page)).toMatchObject({ cancelled: 0, running: 1 });
    // Stop, pressed by itself
    await stop.click();
    await expect(status).toHaveText(/^Stopped\. The closest: /);
    await expect(find).toBeVisible();
    expect(await aimsAsked(page)).toMatchObject({ cancelled: 1, running: 0 });
    // a double tap, a finger's
    const at = (await find.boundingBox())!;
    await page.waitForTimeout(700);
    await page.touchscreen.tap(at.x + at.width / 2, at.y + at.height / 2);
    await page.waitForTimeout(120);
    await page.touchscreen.tap(at.x + at.width / 2, at.y + at.height / 2);
    await running();
    await page.waitForTimeout(700);
    await running();
    expect(await aimsAsked(page)).toMatchObject({ cancelled: 1, running: 1 });
    await stop.tap();
    await expect(find).toBeVisible();
    // a triple click is no wish to stop either
    await page.waitForTimeout(700);
    await find.click({ clickCount: 3 });
    await running();
    await page.waitForTimeout(700);
    await stop.click();
    await expect(find).toBeVisible();
    // by the keyboard each press is its own: Enter starts it, Enter stops it
    await page.waitForTimeout(700);
    await find.focus();
    await page.keyboard.press('Enter');
    await running();
    await page.keyboard.press('Enter');
    await expect(find).toBeVisible();
    await expect(status).toHaveText(/^Stopped\. The closest: /);
    expect(await aimsAsked(page)).toMatchObject({ cancelled: 4, running: 0 });
  });

  test('the part holds still as the search goes: the row under the button is as high as its button from the first frame, and nothing under it moves when the closest comes', async ({ page }) => {
    // no ready Easy puzzle: the search has no closest until it meets one
    const easy = pooled(EASY);
    expect(easy).toMatchObject({ level: 'Easy', score: 196 });
    await standInSearch(page, { nearer: [easy], wait: 4 });
    await openApp(page, { pools: READY(pooled(EXTREME)) });
    const { dialog, aim } = await openAim(page);
    await setAim(aim, 'Easy', 400);
    /** where things stand in the menu, whatever it is scrolled to */
    const places = () =>
      dialog.evaluate((d) => {
        const top = (sel: string) => {
          const el = d.querySelector(sel);
          return el ? Math.round((el.getBoundingClientRect().top - d.getBoundingClientRect().top + d.scrollTop) * 2) / 2 : null;
        };
        const found = d.querySelector('.aim-found')?.getBoundingClientRect();
        return { find: top('.aim-find'), found: top('.aim-found'), foundHeight: found ? Math.round(found.height * 2) / 2 : null, own: top('.own-tiles'), play: !!d.querySelector('.aim-play') };
      });
    const idle = await places();
    expect(idle.found).toBeNull();
    await aim.getByRole('button', { name: 'Find a puzzle' }).tap();
    const status = aim.locator('.aim-status [role="status"]');
    await expect(status).toHaveText('Searching for a matching puzzle');
    await expect(aim.locator('.aim-tried')).toHaveText(/^\d+ puzzles? tried$/);
    const first = await places();
    expect(first.play).toBe(false);
    // the press itself brings the row, a finger high already though it holds no button yet
    expect(first.find).toBe(idle.find);
    expect(first.foundHeight).toBeGreaterThanOrEqual(44);
    expect(first.own).toBe(idle.own! + first.foundHeight! + 8);
    // the first closest brings its button: the row is as high as it was, and the tiles under it are where they were
    await expect(status).toHaveText('Closest so far: Easy · 196');
    await expect(aim.getByRole('button', { name: 'Play this one' })).toBeVisible();
    const then = await places();
    expect(then.play).toBe(true);
    expect(then).toEqual({ ...first, play: true });
    // and stopped, with its line of other words, the same
    await aim.getByRole('button', { name: 'Stop' }).tap();
    await expect(status).toHaveText('Stopped. The closest: Easy · 196');
    expect(await places()).toEqual(then);
  });

  test('another aim ends the search for the last one, and Play this one before any stop plays the closest', async ({ page }) => {
    const { dialog, aim, status, extreme } = await searching(page);
    await aim.getByRole('button', { name: '10 lower' }).tap();
    await expect(status).toHaveCount(0);
    await expect(aim.getByRole('button', { name: 'Find a puzzle' })).toBeVisible();
    await expect(aim.getByRole('button', { name: 'Play this one' })).toHaveCount(0);
    expect(await rating(aim)).toBe(3980);
    expect(await aimsAsked(page)).toMatchObject({ cancelled: 1, running: 0 });
    await aim.getByRole('button', { name: 'Find a puzzle' }).tap();
    await expect(status).toHaveText(`Closest so far: Extreme · ${extreme.score}`);
    expect((await aimsAsked(page)).asked).toEqual([
      { level: 'Extreme', rating: 3990, noUniqueness: false },
      { level: 'Extreme', rating: 3980, noUniqueness: false }
    ]);
    await aim.getByRole('button', { name: 'Play this one' }).tap();
    await expect(dialog).toHaveCount(0);
    const game = await saved(page);
    expect({ puzzle: game.puzzle, level: game.level, score: game.score }).toEqual({ puzzle: EXTREME, level: 'Extreme', score: extreme.score });
    // the search it was taken from is over
    expect(await aimsAsked(page)).toMatchObject({ cancelled: 2, running: 0 });
  });

  test('closing the dialog cancels it: no game starts, the pools come to rest, and the menu opens on the aim as it was left', async ({ page }) => {
    const { dialog, aim } = await searching(page);
    await expect.poll(() => tried(aim), { timeout: 15_000 }).toBeGreaterThan(0);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    // the search was told to stop, and nothing more arrives
    expect(await aimsAsked(page)).toMatchObject({ cancelled: 1, running: 0 });
    await page.waitForTimeout(400);
    const rest = await page.evaluate(() => localStorage.getItem('sudokui-pools-v14'));
    await page.waitForTimeout(1200);
    expect(await page.evaluate(() => localStorage.getItem('sudokui-pools-v14'))).toBe(rest);
    expect((await saved(page)).puzzle).toBe(EASY);
    const again = await openAim(page);
    await expect(level(again.aim, 'Extreme')).toBeChecked();
    expect(await rating(again.aim)).toBe(3990);
    await expect(again.aim.locator('.aim-status')).toHaveCount(0);
    await expect(again.aim.getByRole('button', { name: 'Find a puzzle' })).toBeVisible();
  });

  test("a player who does not use uniqueness is served by the puzzle's rating, a puzzle of its level both ways, and the board shows the puzzle's (the owner's decision of 18 December 2026)", async ({ page }) => {
    const hard = pooled(HARD);
    const plain = hard.plain!;
    // Hard with uniqueness and without it alike
    expect([plain.fit, plain.level]).toEqual([true, hard.level]);
    await openApp(page, { settings: { useUniqueness: false }, pools: { [`plain:${hard.level}`]: [hard] } });
    const { dialog, aim } = await openAim(page);
    const names: Record<string, string> = { Easy: 'Easy', Medium: 'Medium', Hard: 'Hard', Unfair: 'Unfair', Extreme: 'Extreme' };
    await setAim(aim, names[hard.level], Math.round(hard.score / 10) * 10);
    await aim.getByRole('button', { name: 'Find a puzzle' }).tap();
    await expect(dialog).toHaveCount(0);
    expect((await saved(page)).puzzle).toBe(HARD);
    await expect(page.locator('.topbar .game-meta .level-badge')).toHaveText(hard.level);
    await expect(page.locator('.topbar .score-btn strong')).toHaveText(String(hard.score));
  });

  for (const lang of ['nb', 'es'] as const) {
    test(`${lang}: the part in its language, from the heading to the search’s words`, async ({ page }) => {
      const words = {
        nb: {
          any: 'Alle',
          extreme: 'Ekstrem',
          find: 'Finn en oppgave',
          stop: 'Stopp',
          closest: 'Nærmest så langt: Ekstrem · 2682',
          stopped: 'Stoppet. Den nærmeste: Ekstrem · 2682',
          timeout: 'Ingenting innenfor 79 fra 3990 etter ett minutt. Den nærmeste: Ekstrem · 2682',
          play: 'Spill denne',
          line: 'Ekstrem: sikte fra 1800 til 4000+',
          slider: 'Vanskelighetsgrad å sikte mot',
          value: 'Ekstrem, 3990'
        },
        es: {
          any: 'Todos',
          extreme: 'Extremo',
          find: 'Buscar un sudoku',
          stop: 'Detener',
          closest: 'El más cercano hasta ahora: Extremo · 2682',
          stopped: 'Búsqueda detenida. El más cercano: Extremo · 2682',
          timeout: 'Nada a 79 o menos de 3990 tras un minuto. El más cercano: Extremo · 2682',
          play: 'Jugar este',
          line: 'Extremo: objetivo de 1800 a 4000+',
          slider: 'Dificultad a la que apuntar',
          value: 'Extremo, 3990'
        }
      }[lang];
      await standInSearch(page);
      await openApp(page, { lang, pools: READY(pooled(EXTREME)) });
      const { aim } = await openAim(page, lang);
      await expect(aim.getByRole('radio').first()).toBeChecked();
      expect((await aim.locator('.aim-chip').allInnerTexts())[0]).toBe(words.any);
      await aim.getByRole('radio', { name: words.extreme, exact: true }).check();
      const number = aim.locator('.aim-field');
      await number.fill('3990');
      await number.press('Enter');
      // (the long word may carry soft hyphens for a narrow screen)
      expect((await aim.locator('.aim-line').innerText()).split('\u00AD').join('')).toBe(words.line);
      await expect(aim.getByRole('slider', { name: words.slider })).toHaveAttribute('aria-valuetext', words.value);
      await aim.getByRole('button', { name: words.find }).tap();
      const status = aim.locator('.aim-status [role="status"]');
      await expect(status).toHaveText(words.closest);
      // the level and its rating never part at a line's end, in any language
      expect(await status.evaluate((el) => el.textContent)).toContain(`${words.extreme}${NB}·${NB}2682`);
      // (a press on Stop counts once the press on the button it took the place of has settled)
      await page.waitForTimeout(600);
      await aim.getByRole('button', { name: words.stop, exact: true }).tap();
      await expect(status).toHaveText(words.stopped);
      await expect(aim.getByRole('button', { name: words.play })).toBeVisible();
      await expect(aim.getByRole('button', { name: words.find })).toBeVisible();
      // and left to itself for its minute, it says how near a hit would have been
      await page.waitForTimeout(600);
      await aim.getByRole('button', { name: words.find }).tap();
      await expect(status).toHaveText(words.closest);
      await page.clock.fastForward(60_000);
      await expect(status).toHaveText(words.timeout);
    });
  }
});
