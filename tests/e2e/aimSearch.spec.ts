/**
 * "Find a puzzle", the search of "Aim for a rating", in a real browser on
 * the production build (src/ui/AimFind.tsx, src/state/aimSearch.ts,
 * docs/new-game.md): a hit from the pools of ready puzzles; a hit the
 * worker finds; a search that says how many it has tried and the closest
 * so far, stopped and played from the closest; one that stops by itself
 * after a minute (the page's clock is moved on: the product's minute is
 * not made shorter); another aim and the dialog closing ending it; a
 * player without uniqueness served by the rating without it; and its
 * words in Norwegian and Spanish. The matching and the closest themselves
 * are tests/aimSearch.test.ts.
 */
import { test, expect, Page, Locator } from '@playwright/test';
import { ratePuzzle } from '../../src/engine/humanSolver';
import { toEntry } from '../../src/engine/worker';
import type { PoolEntry } from '../../src/engine/worker';
import { NO_UNIQUENESS_ORDER } from '../../src/engine/ratings';
import { EASY, openApp, openAim, field, rating, level } from './aimMenu';

test.use({ serviceWorkers: 'block' });

// puzzles the generator made, rated here as the app rates them: a Hard one
// near 700 and an Extreme one far under 4000
const HARD = '34.....67..87..3.5.......2..9.872....7.1.9.8....563.9..2.......4.9..56..73.....14';
const EXTREME = '.2..8...3....3.7..5.97..8..4..2..97.9.......5.87..9..6..4..23.7..5.9....2...6..4.';

/** a puzzle as the pools keep it, with its rating without uniqueness */
const pooled = (puzzle: string): PoolEntry => toEntry({ puzzle, rating: ratePuzzle(puzzle)! }, ratePuzzle(puzzle, NO_UNIQUENESS_ORDER));


/** the game and the pools as they are saved */
const saved = (page: Page) =>
  page.evaluate(() => {
    const game = JSON.parse(localStorage.getItem('sudokui-game-v1') ?? '{}').state ?? {};
    const pools = JSON.parse(localStorage.getItem('sudokui-pools-v13') ?? '{}') as Record<string, { puzzle: string }[]>;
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

  /**
   * The pools with an Extreme puzzle ready, and something in each pool the
   * app stocks by itself a few seconds after it starts (src/content/seeds.ts,
   * SEEDED_LEVELS), so that nothing but the search under test files
   * puzzles: the Hard one is no Extreme puzzle, and is never a candidate.
   */
  const READY = (extreme: PoolEntry) => ({ 'level:Extreme': [extreme], 'level:Nightmare': [extreme], 'level:Unfair': [pooled(HARD)] });

  /** the search under way for a rating no Extreme puzzle of the pool has, and hardly one in thousands generated: the closest is the pool's */
  async function searching(page: Page) {
    const extreme = pooled(EXTREME);
    expect(extreme.level).toBe('Extreme');
    await openApp(page, { pools: READY(extreme) });
    const { dialog, aim } = await openAim(page);
    await setAim(aim, 'Extreme', 3990);
    await aim.getByRole('button', { name: 'Find a puzzle' }).tap();
    const status = aim.locator('.aim-status [role="status"]');
    await expect(status).toHaveText(/^Closest so far: Extreme · \d+$/);
    await expect(aim.getByRole('button', { name: 'Stop' })).toBeVisible();
    await expect(aim.getByRole('button', { name: 'Find a puzzle' })).toHaveCount(0);
    await expect(aim.getByRole('button', { name: 'Play this one' })).toBeVisible();
    return { dialog, aim, status, extreme };
  }
  const tried = async (aim: Locator) => Number(((await aim.locator('.aim-tried').innerText()).match(/^(\d+) puzzles? tried$/) ?? [])[1] ?? NaN);

  test('while it runs it says how many it has tried and the closest so far; stopped, the closest is played', async ({ page }) => {
    const { dialog, aim, status, extreme } = await searching(page);
    // the pool's own puzzle is the closest from the start
    expect(await status.innerText()).toBe(`Closest so far: Extreme · ${extreme.score}`);
    // the worker is at work: the count rises
    await expect.poll(() => tried(aim), { timeout: 15_000 }).toBeGreaterThan(0);
    const first = await tried(aim);
    await expect.poll(() => tried(aim), { timeout: 15_000 }).toBeGreaterThan(first);
    await aim.getByRole('button', { name: 'Stop' }).tap();
    await expect(status).toHaveText(/^Stopped\. The closest: Extreme · \d+$/);
    await expect(aim.getByRole('button', { name: 'Find a puzzle' })).toBeVisible();
    await expect(aim.getByRole('button', { name: 'Stop' })).toHaveCount(0);
    await expect(aim.locator('.aim-tried')).toHaveCount(0);
    const closest = Number((await status.innerText()).match(/· (\d+)$/)![1]);
    // nearer the aim than the pool's, or the pool's own
    expect(3990 - closest).toBeLessThanOrEqual(3990 - extreme.score);
    await aim.getByRole('button', { name: 'Play this one' }).tap();
    await expect(dialog).toHaveCount(0);
    await expect(page.locator('.topbar .game-meta .level-badge')).toHaveText('Extreme');
    const game = await saved(page);
    expect({ level: game.level, score: game.score }).toEqual({ level: 'Extreme', score: closest });
    expect(await shown(page)).toEqual({ level: 'Extreme', score: closest });
    expect(game.pooled).not.toContain(game.puzzle);
    if (closest === extreme.score) expect(game.puzzle).toBe(EXTREME);
  });

  test('after a minute without a hit it stops by itself and offers the closest', async ({ page }) => {
    const { dialog, aim, status } = await searching(page);
    // most of the minute gone (the seconds the test itself has taken are within the rest)
    await page.clock.fastForward(50_000);
    await expect(aim.getByRole('button', { name: 'Stop' })).toBeVisible();
    await expect(status).toHaveText(/^Closest so far: Extreme · \d+$/);
    await page.clock.fastForward(10_000);
    await expect(status).toHaveText(/^Nothing within 10 of 3990 after a minute\. The closest: Extreme · \d+$/);
    await expect(aim.getByRole('button', { name: 'Find a puzzle' })).toBeVisible();
    await expect(aim.getByRole('button', { name: 'Stop' })).toHaveCount(0);
    const closest = Number((await status.innerText()).match(/· (\d+)$/)![1]);
    await aim.getByRole('button', { name: 'Play this one' }).tap();
    await expect(dialog).toHaveCount(0);
    expect(await shown(page)).toEqual({ level: 'Extreme', score: closest });
  });

  test('another aim ends the search for the last one, and Play this one before any stop plays the closest', async ({ page }) => {
    const { dialog, aim, status } = await searching(page);
    await aim.getByRole('button', { name: '10 lower' }).tap();
    await expect(status).toHaveCount(0);
    await expect(aim.getByRole('button', { name: 'Find a puzzle' })).toBeVisible();
    await expect(aim.getByRole('button', { name: 'Play this one' })).toHaveCount(0);
    expect(await rating(aim)).toBe(3980);
    await aim.getByRole('button', { name: 'Find a puzzle' }).tap();
    await expect(status).toHaveText(/^Closest so far: Extreme · \d+$/);
    const closest = Number((await status.innerText()).match(/· (\d+)$/)![1]);
    await aim.getByRole('button', { name: 'Play this one' }).tap();
    await expect(dialog).toHaveCount(0);
    const game = await saved(page);
    expect(game.level).toBe('Extreme');
    // (a nearer one may have come between the reading and the tap)
    expect(3980 - game.score!).toBeLessThanOrEqual(3980 - closest);
  });

  test('closing the dialog cancels it: no game starts, the pools come to rest, and the menu opens on the aim as it was left', async ({ page }) => {
    const { dialog, aim } = await searching(page);
    await expect.poll(() => tried(aim), { timeout: 15_000 }).toBeGreaterThan(0);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    // what the worker had rated is filed; nothing more arrives
    await page.waitForTimeout(400);
    const rest = await page.evaluate(() => localStorage.getItem('sudokui-pools-v13'));
    await page.waitForTimeout(1200);
    expect(await page.evaluate(() => localStorage.getItem('sudokui-pools-v13'))).toBe(rest);
    expect((await saved(page)).puzzle).toBe(EASY);
    const again = await openAim(page);
    await expect(level(again.aim, 'Extreme')).toBeChecked();
    expect(await rating(again.aim)).toBe(3990);
    await expect(again.aim.locator('.aim-status')).toHaveCount(0);
    await expect(again.aim.getByRole('button', { name: 'Find a puzzle' })).toBeVisible();
  });

  test('a player who does not use uniqueness is served by the level and the rating without it, and the board shows those', async ({ page }) => {
    const hard = pooled(HARD);
    const plain = hard.plain!;
    expect(plain.fit).toBe(true);
    await openApp(page, { settings: { useUniqueness: false }, pools: { [`plain:${plain.level}`]: [hard] } });
    const { dialog, aim } = await openAim(page);
    const names: Record<string, string> = { Easy: 'Easy', Medium: 'Medium', Hard: 'Hard', Unfair: 'Unfair', Extreme: 'Extreme' };
    await setAim(aim, names[plain.level], Math.round(plain.score / 10) * 10);
    await aim.getByRole('button', { name: 'Find a puzzle' }).tap();
    await expect(dialog).toHaveCount(0);
    expect((await saved(page)).puzzle).toBe(HARD);
    await expect(page.locator('.topbar .game-meta .level-badge')).toHaveText(plain.level);
    await expect(page.locator('.topbar .score-btn strong')).toHaveText(String(plain.score));
  });

  for (const lang of ['nb', 'es'] as const) {
    test(`${lang}: the part in its language, from the heading to the search’s words`, async ({ page }) => {
      const words = {
        nb: { any: 'Alle', extreme: 'Ekstrem', find: 'Finn en oppgave', stop: 'Stopp', closest: /^Nærmest så langt: Ekstrem · \d+$/, stopped: /^Stoppet\. Den nærmeste: Ekstrem · \d+$/, play: 'Spill denne', line: 'Oppgaver på nivået Ekstrem har vanskelighetsgrad fra 1800 til 4000+', slider: 'Vanskelighetsgrad å sikte mot', value: 'Ekstrem, 3990' },
        es: { any: 'Cualquiera', extreme: 'Extremo', find: 'Buscar un sudoku', stop: 'Detener', closest: /^El más cercano hasta ahora: Extremo · \d+$/, stopped: /^Búsqueda detenida\. El más cercano: Extremo · \d+$/, play: 'Jugar este', line: 'Los sudokus de nivel Extremo tienen una dificultad de 1800 a 4000+', slider: 'Dificultad a la que apuntar', value: 'Extremo, 3990' }
      }[lang];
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
      await aim.getByRole('button', { name: words.stop, exact: true }).tap();
      await expect(status).toHaveText(words.stopped);
      await expect(aim.getByRole('button', { name: words.play })).toBeVisible();
      await expect(aim.getByRole('button', { name: words.find })).toBeVisible();
    });
  }
});
