/** New game on the sudokUI scale and the personal challenge in either mode. */
import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import { publishedRating } from '../../src/engine/published';
import { toEntry } from '../../src/engine/worker';
import { lineText, readLine } from '../../src/personalRating/history';
import { answer, report } from '../../src/sudokuiRating';
import { EASY, openAim, overflow, slider } from './aimMenu';
import { dottedLines, GAME, WORKED, enter, finished, save, withPast } from './progress';
import { gameOnBoard } from './ready';

test.use({ serviceWorkers: 'block', contextOptions: { reducedMotion: 'reduce' } });

async function open(page: Page, settings: Record<string, unknown> = {}, lines = finished(Array(21).fill(1550)), lang = 'en') {
  await withPast(page, {
    settings: { lang, langNewsSeen: true, ratingShown: 'sudokui', personalRating: true, personalAlongside: true, ...settings },
    lines
  });
  await page.goto(`${lang === 'en' ? '/' : `/${lang}/`}#p=${EASY}`);
  await gameOnBoard(page, EASY);
}

/** the ready puzzles, read as a file: Playwright's loader takes no JSON import without an attribute */
const seeds: { form: string; rating: number }[] = JSON.parse(readFileSync('src/content/effortSeeds.json', 'utf8'));

const dialog = (page: Page) => page.locator('.new-dialog');
const challenge = (page: Page) => dialog(page).locator('.new-stretch');
async function menu(page: Page) {
  await page.locator('.menu-row button').first().click();
  await expect(dialog(page)).toBeVisible();
}

function points(puzzle: string) {
  const rating = answer(puzzle);
  if (rating.status !== 'rated') throw new Error(rating.status);
  return rating.rating;
}

test('the scale, needle, number and keyboard stay together from 500 to 3000+', async ({ page }) => {
  await open(page);
  const { aim } = await openAim(page);
  const range = slider(aim);
  const number = aim.getByRole('textbox', { name: 'sudokUI rating' });
  await expect(aim.locator('.aim-figure')).toHaveText(['500', '1000', '1500', '2000', '2500', '3000+']);
  await expect(aim.locator('.aim-info, .aim-levels')).toHaveCount(0);
  await expect(aim).not.toContainText('HoDoKu');
  await range.press('Home');
  await expect(number).toHaveValue('500');
  await expect(aim.getByRole('button', { name: '10 lower' })).toHaveAttribute('aria-disabled', 'true');
  await range.press('ArrowRight');
  await range.press('PageUp');
  await expect(number).toHaveValue('610');
  await range.press('End');
  await expect(range).toHaveAttribute('aria-valuetext', 'sudokUI 3000 or more');
  await expect(number).toHaveValue('3000');
  await expect(aim.locator('.aim-plus')).toHaveText('+');
  await number.fill('1486');
  await number.press('Enter');
  await expect(range).toHaveValue('1490');
  await expect(aim.locator('.aim-line')).toHaveText('1470 to 1510');
  await aim.getByRole('button', { name: '10 higher' }).click();
  await expect(range).toHaveValue('1500');
  // Drag the right-hand end to the top of the semicircle, halfway along the linear scale.
  const box = (await aim.locator('.aim-svg').boundingBox())!;
  const k = box.width / 300;
  await page.mouse.move(box.x + 256 * k, box.y + 146 * k);
  await page.mouse.down();
  await page.mouse.move(box.x + 150 * k, box.y + 40 * k, { steps: 8 });
  await page.mouse.up();
  await expect(number).toHaveValue('1750');
  await page.keyboard.press('Escape');
  await menu(page);
  await expect(number).toHaveValue('1750');
});

test('the game actually has the requested sudokUI rating and keeps its independent HoDoKu metadata', async ({ page }) => {
  const assets: string[] = [];
  page.on('request', (request) => {
    if (/effort(Search|Seeds)-/.test(request.url())) assets.push(request.url());
  });
  await open(page, { personalRating: false });
  for (const target of [500, 1500, 3000]) {
    const { aim } = await openAim(page);
    if (target === 500) expect(assets).toEqual([]);
    const number = aim.locator('.aim-field');
    await number.fill(String(target));
    await number.press('Enter');
    await aim.locator('.aim-find').click();
    await expect(dialog(page)).toHaveCount(0);
    const { info } = await save(page, GAME);
    const { level, score } = publishedRating(info.puzzle)!;
    expect(info).toMatchObject({ level, score, practiceTech: null });
    const rated = points(info.puzzle);
    if (target === 3000) expect(rated).toBeGreaterThanOrEqual(3000);
    else expect(Math.abs(target - rated)).toBeLessThanOrEqual(20);
    await expect(page.locator('.topbar .score-btn strong')).toHaveText(target === 3000 ? '3000+' : String(rated));
  }
});

test('switching the puzzle score restores the last aim on each scale independently', async ({ page }) => {
  await open(page);
  const { aim } = await openAim(page);
  await slider(aim).press('End');
  for (const system of ['hodoku', 'sudokui']) {
    await page.keyboard.press('Escape');
    await page.locator('.topbar .score-btn').click();
    await page.locator(`.rating-picker [data-system="${system}"]`).click();
    await page.keyboard.press('Escape');
    await menu(page);
    await expect(challenge(page)).toHaveAccessibleName(/sudokUI/);
    if (system === 'hodoku') {
      await expect(slider(aim)).toHaveValue('500');
      await aim.getByRole('radio', { name: 'Hard' }).check();
    } else {
      await expect(slider(aim)).toHaveValue('3000');
      await expect(aim.getByRole('radio')).toHaveCount(0);
    }
  }
});

test('a challenge near the ceiling keeps the difficulty hidden right through the start', async ({ page }) => {
  await open(page, { hideRating: true }, finished(Array(21).fill(2950)));
  await menu(page);
  await expect(challenge(page)).not.toHaveAccessibleName(/\d/);
  await challenge(page).click();
  await expect(dialog(page)).toHaveCount(0);
  expect(points((await save(page, GAME)).info.puzzle)).toBeGreaterThan(2950);
  await expect(page.locator('.topbar .level-hidden')).toBeVisible();
  await expect(page.locator('.topbar .score-btn')).toHaveCount(0);
});

for (const ratingShown of ['hodoku', 'sudokui']) {
  test(`Challenge me uses personal sudokUI progress with ${ratingShown} shown and skips both held games`, async ({ page }) => {
    await open(page, { ratingShown });
    await enter(page, 5);
    await menu(page);
    const button = challenge(page);
    await expect(button).toHaveAccessibleName(/Challenge me Just above my sudokUI rating/);
    await button.click();
    await expect(dialog(page)).toHaveCount(0);
    const first = (await save(page, GAME)).info;
    const firstRating = points(first.puzzle);
    expect(Math.abs(firstRating - 1700)).toBeLessThanOrEqual(20);
    await expect(page.locator('.topbar .score-btn strong')).toHaveText(String(ratingShown === 'hodoku' ? first.score : firstRating));
    if (ratingShown === 'hodoku') await expect(page.locator('.toast')).toContainText(`Challenge · sudokUI ${firstRating}`);
    await enter(page, 5);
    await menu(page);
    await button.click();
    const keep = page.locator('.keep-dialog');
    await expect(keep).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
    expect(await save(page, GAME)).toMatchObject({ info: first, setAside: { info: { puzzle: EASY } } });
    await button.click();
    await expect(keep).toBeVisible();
    await keep.getByRole('button', { name: /On the board now/ }).press('Enter');
    await expect(dialog(page)).toHaveCount(0);
    const now = await save(page, GAME);
    expect(now.setAside.info).toMatchObject(first);
    const second = now.info.puzzle;
    expect([EASY, first.puzzle].map((p) => report(p).fixedForm)).not.toContain(report(second).fixedForm);
    expect(points(second)).toBeGreaterThan(1550);
    expect(points(second)).toBeLessThanOrEqual(1850);
  });
}

for (const [name, settings, count, value] of [
  ['no number yet', {}, 9, 1550],
  ['progress hidden', { showProgress: false }, 21, 1550],
  ['personal rating off', { personalRating: false }, 21, 1550],
  ['already at the ceiling', {}, 21, 3000]
] as const) test(`no challenge with ${name}`, async ({ page }) => {
  await open(page, settings, finished(Array(count).fill(value)));
  await menu(page);
  await expect(challenge(page)).toHaveCount(0);
  await expect(dialog(page).locator('.aim-scale')).toHaveText('sudokUI rating');
});

for (const lang of ['en', 'nb', 'es', 'fr', 'de']) {
  test(`a narrow phone in ${lang} keeps both controls within reach`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, {}, undefined, lang);
    await menu(page);
    const button = challenge(page);
    const box = (await button.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.y + box.height).toBeLessThan((await dialog(page).locator('.level-rows').boundingBox())!.y);
    await expect(button).toHaveAccessibleName(/sudokUI/);
    expect(await overflow(dialog(page))).toEqual([]);
  });
}

test('a newer link wins even when it names the very same board and leaves New open', async ({ page }) => {
  let release!: () => void;
  const waiting = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/effortSearch-*.js', async (route) => {
    await waiting;
    await route.continue();
  });
  await open(page);
  await menu(page);
  const requested = page.waitForRequest('**/effortSearch-*.js');
  await challenge(page).click();
  await requested;
  await page.evaluate((puzzle) => new Promise<void>((resolve) => {
    window.addEventListener('hashchange', () => resolve(), { once: true });
    location.hash = `p=${puzzle}`;
  }), EASY);
  release();
  await expect(challenge(page)).toHaveAccessibleName(/Challenge me/);
  expect((await save(page, GAME)).info.puzzle).toBe(EASY);
});

// Send the fixture through Playwright's data channel. The intercepted
// module stays the same regardless of the puzzle or its rating.
async function provideMatch(page: Page) {
  const result = { entry: toEntry({ puzzle: WORKED, rating: publishedRating(WORKED)! }), rating: points(WORKED), estimate: false };
  await page.addInitScript((match) => { Object.assign(window, { mockEffort: match }); }, result);
}

// Make the request last long enough for Stop, a change of aim, a new
// search and Escape. A late answer from the previous request must lose.
test('Stop, changing the dial, starting the other search and closing all cancel the outstanding request', async ({ page }) => {
  await provideMatch(page);
  await page.route('**/effortSearch-*.js', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: `window.searches = [];
      export function findEffort({signal, above, target}) {
        const query = { above, target, aborted: false };
        window.searches.push(query);
        return new Promise(resolve => signal.addEventListener('abort', () => {
          query.aborted = true;
          resolve({ entry: window.mockEffort.entry, rating: target });
        }));
      }`
  }));
  await open(page);
  const { aim } = await openAim(page);
  const aborted = () => page.evaluate(() => (window as unknown as { searches?: { aborted: boolean }[] }).searches?.map((q) => q.aborted));
  await aim.locator('.aim-find').click();
  await expect.poll(aborted).toEqual([false]);
  await aim.locator('.aim-find').press('Enter');
  await expect.poll(aborted).toEqual([true]);
  await aim.locator('.aim-find').click();
  await expect.poll(aborted).toEqual([true, false]);
  await slider(aim).press('ArrowRight');
  await expect.poll(aborted).toEqual([true, true]);
  await aim.locator('.aim-find').click();
  await expect.poll(aborted).toEqual([true, true, false]);
  await challenge(page).click();
  await expect.poll(aborted).toEqual([true, true, true, false]);
  await aim.locator('.aim-field').fill('1900');
  await expect.poll(aborted).toEqual([true, true, true, true]);
  await aim.locator('.aim-field').press('Enter');
  await aim.locator('.aim-find').click();
  await expect.poll(aborted).toEqual([true, true, true, true, false]);
  await page.keyboard.press('Escape');
  await expect.poll(aborted).toEqual([true, true, true, true, true]);
  expect((await save(page, GAME)).info.puzzle).toBe(EASY);
});

// The long search ends on Stop, and where nobody sees it. What it had
// found by then is offered with its rating, and no game starts by itself.
for (const way of ['Stop', 'the tab hidden']) test(`${way} ends the dial's search and offers the closest so far`, async ({ page }) => {
  await provideMatch(page);
  await page.route('**/effortSearch-*.js', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: `export const findEffort = ({ signal, stopped }) => new Promise((resolve) => {
      const end = () => resolve(stopped() ? window.mockEffort : null);
      // (the press can come before this file does)
      if (signal.aborted) end();
      else signal.addEventListener('abort', end);
    });`
  }));
  await open(page);
  const { aim } = await openAim(page);
  const find = aim.locator('.aim-find');
  // (a board within the range too: a press on Stop is no wish to play)
  for (const target of ['1500', '1730']) {
    await aim.locator('.aim-field').fill(target);
    await aim.locator('.aim-field').press('Enter');
    await find.click();
    await expect(find).toHaveText('Stop');
    await expect(aim.locator('.aim-play')).toHaveCount(0);
    if (way === 'Stop') await find.press('Enter');
    else for (const state of ['hidden', 'visible']) await page.evaluate((v) => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v });
      document.dispatchEvent(new Event('visibilitychange'));
    }, state);
    await expect(find).toHaveText('Find a puzzle');
    await expect(aim.locator('.aim-status')).toHaveText('Closest match · sudokUI 1730');
    expect((await save(page, GAME)).info.puzzle).toBe(EASY);
  }
  await aim.locator('.aim-play').click();
  await expect(dialog(page)).toHaveCount(0);
  expect((await save(page, GAME)).info.puzzle).toBe(WORKED);
});

test('Stop before the search has loaded still offers the closest ready puzzle, and starts nothing', async ({ page }) => {
  let arrive = () => {};
  const held = new Promise<void>((resolve) => { arrive = resolve; });
  await page.route('**/effortSearch-*.js', async (route) => { await held; await route.continue(); });
  await open(page);
  const { aim } = await openAim(page);
  const find = aim.locator('.aim-find');
  await find.click();
  await expect(find).toHaveText('Stop');
  await find.press('Enter');
  await expect(aim.locator('.aim-status')).toHaveText('Stopped');
  arrive();
  await expect(aim.locator('.aim-status')).toHaveText('Closest match · sudokUI 1500');
  expect((await save(page, GAME)).info.puzzle).toBe(EASY);
});

test('another game opened by a link ends the dial’s search', async ({ page }) => {
  await page.route('**/effortSearch-*.js', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: `export const findEffort = ({ signal }) => new Promise((resolve) => {
      window.searches = 1;
      signal.addEventListener('abort', () => { window.searches = 0; resolve(null); });
    });`
  }));
  await open(page);
  const { aim } = await openAim(page);
  await aim.locator('.aim-find').click();
  await expect.poll(() => page.evaluate(() => (window as any).searches)).toBe(1);
  await page.evaluate((puzzle) => { location.hash = `p=${puzzle}`; }, WORKED);
  await expect.poll(async () => (await save(page, GAME)).info.puzzle).toBe(WORKED);
  await expect.poll(() => page.evaluate(() => (window as any).searches)).toBe(0);
  await page.waitForTimeout(500);
  expect((await save(page, GAME)).info.puzzle).toBe(WORKED);
});

test('another window taking the play ends the dial’s search', async ({ page, context }) => {
  await page.route('**/effortSearch-*.js', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: `export const findEffort = ({ signal }) => new Promise((resolve) => {
      window.searches = 1;
      signal.addEventListener('abort', () => { window.searches = 0; resolve(null); });
    });`
  }));
  await open(page);
  const { aim } = await openAim(page);
  await aim.locator('.aim-find').click();
  await expect.poll(() => page.evaluate(() => (window as any).searches)).toBe(1);
  // (beside it, so this one is still in view)
  const beside = await context.newPage();
  await beside.goto('/');
  await expect(page.locator('.play-cover')).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as any).searches)).toBe(0);
});

test('the last tick, its ready puzzles all played, searches on past the old limit and at Stop offers the highest one left', async ({ page }) => {
  // from the search on no worker answers, so it finds nothing of its own
  await page.addInitScript(() => {
    const Real = window.Worker;
    (window as any).Worker = function (url: URL, options: WorkerOptions) {
      return (window as any).deaf ? { postMessage() {}, terminate() {} } : new Real(url, options);
    };
  });
  const played = seeds.filter(({ rating }) => rating >= 3000).map(({ form: puzzle }, i) => {
    const line = readLine(finished([1550], [], { from: i })[0])!;
    return lineText({ ...line, puzzle, parts: { ...line.parts!, open: puzzle.split('0').length - 1 } });
  });
  await open(page, {}, played);
  await page.evaluate(() => { (window as any).deaf = true; });
  const { aim } = await openAim(page);
  await slider(aim).press('End');
  await aim.locator('.aim-find').click();
  await page.waitForTimeout(3000);
  await expect(aim.locator('.aim-status')).toHaveText('Searching for a matching puzzle');
  await aim.locator('.aim-find').press('Enter');
  await expect(aim.locator('.aim-status')).toHaveText('Closest match · sudokUI about 2980');
});

test('a number off the scale is answered until the next one is typed, also the one the dial stands at', async ({ page }) => {
  await open(page);
  const { aim } = await openAim(page);
  const field = aim.locator('.aim-field');
  await field.fill('0');
  await field.press('Enter');
  await expect(field).toHaveValue('500');
  await expect(aim.locator('.aim-line')).toHaveText('0 is off the scale: it runs from 500 to 3000+');
  // nothing typed changes nothing
  await field.fill('');
  await field.press('Enter');
  await expect(aim.locator('.aim-line')).toHaveText('0 is off the scale: it runs from 500 to 3000+');
  await field.selectText();
  await page.keyboard.type('500');
  await field.press('Enter');
  await expect(aim.locator('.aim-line')).toHaveText('500 to 520');
});

const LOOKS_EASY = '.8..69...96....4..1.5..476.3.....642.........652.....3.194..3.6..3....94...95..8.';
const EASY_WORDS = {
  en: 'Challenge · sudokUI ~1510. HoDoKu counts differently, so its level can look easy.',
  nb: 'Utfordring · sudokUI ~1510. HoDoKu regner på en annen måte, så nivået kan se lett ut.',
  es: 'Reto · sudokUI ~1510. HoDoKu calcula de otra forma, así que su nivel puede parecer fácil.',
  de: 'Herausforderung · sudokUI ~1510. HoDoKu rechnet anders, daher kann die Stufe leicht wirken.',
  fr: 'Défi · sudokUI ~1510. HoDoKu calcule autrement, son niveau peut donc sembler facile.'
};
for (const [lang, words] of Object.entries(EASY_WORDS)) test(`a challenge HoDoKu calls easy says why, in three lines at most on a narrow phone, and stays long enough to be read (${lang})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addInitScript((entry) => {
    Object.assign(window, { mockEffort: { entry, rating: 1510, estimate: true } });
  }, toEntry({ puzzle: LOOKS_EASY, rating: publishedRating(LOOKS_EASY)! }));
  await page.route('**/effortSearch-*.js', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: 'export async function findEffort() { return window.mockEffort; }'
  }));
  await open(page, { ratingShown: 'hodoku' }, undefined, lang);
  await menu(page);
  await challenge(page).click();
  await expect(dialog(page)).toHaveCount(0);
  const toast = page.locator('.toast');
  await expect(toast).toHaveText(words);
  const { lines, dots } = await dottedLines(page, '.toast');
  expect(lines).toBeLessThanOrEqual(3);
  expect(dots).toEqual([]);
  await page.waitForTimeout(4500);
  await expect(toast).toHaveText(words);
});

for (const hideRating of [true, false]) test(`a miss offers a choice on the right scale (difficulty hidden: ${hideRating})`, async ({ page }) => {
  await provideMatch(page);
  await page.route('**/effortSearch-*.js', (route) => route.fulfill({
    contentType: 'text/javascript',
    body: 'export async function findEffort() { return window.mockEffort; }'
  }));
  await open(page, { hideRating }, []);
  const { aim } = await openAim(page);
  await aim.locator('.aim-find').click();
  // (the player asked for a number, and is told how near this one is: HoDoKu's dial does the same)
  await expect(aim.locator('.aim-status')).toHaveText('Closest match · sudokUI 1730');
  expect((await save(page, GAME)).info.puzzle).toBe(EASY);
  await aim.getByRole('button', { name: 'Play this one' }).click();
  await expect(dialog(page)).toHaveCount(0);
  expect((await save(page, GAME)).info.puzzle).toBe(WORKED);
  if (hideRating) await expect(page.locator('.topbar')).not.toContainText('1730');
});
