/**
 * You (src/ui/You.tsx, docs/you.md), what came out of its review: the title
 * and the number each with its name, and the one line that says what the last
 * puzzle did; a copy that goes to another device by the phone's own sheet;
 * the way back from a copy, for as long as nothing else has changed, also
 * with a second page of the app beside it; the keys on a page longer than
 * the window; where the focus goes when what opened You is gone; and the
 * switches in a browser that puts in its own colours. The rest of You is in
 * you.spec.ts.
 */
import { readFileSync } from 'node:fs';
import { test, expect, type Page } from '@playwright/test';
import { gameOnBoard } from './ready';
import { band, cut, finished, HISTORY, RATING, save, solveBoard, withPast, WORKED, type Past } from './progress';

test.use({ serviceWorkers: 'block' });

const NOW = new Date('2026-12-25T10:00:00');
const game = { unaided: {}, hinted: {}, errors: 0, beyond: 0 };
const RATINGS = [1500, 1600, 1550, 1200, 1400, 1650, 1610, 1620, 1000, 1100];
const PAST: Past = {
  settings: { ratingShown: 'sudokui' },
  lines: finished(RATINGS),
  stats: { techs: {}, game, bands: { Easy: band(30, 25) }, dailyDays: ['2026-12-24'], logoRecords: {} }
};
/** a copy from another of the player's devices: five solves, and a puzzle that is not here */
const COPY = JSON.stringify({
  kind: 'sudokUI history', format: 1, app: 'https://sudokui.app', made: '2026-12-25', engine: '1.0', title: null,
  finished: finished([1450], [], { from: 20 }), helped: [], counts: ['otherdevice1 Easy.alone=5 Easy.solved=5'],
  bests: {}, s: {}, daily: [], doors: [], helpedDaily: []
});

async function open(page: Page, past: Past = PAST) {
  await page.clock.install({ time: NOW });
  await page.route('**/api/**', (r) => r.fulfill({ status: 204 }));
  await withPast(page, past);
  await page.goto(`/#p=${WORKED}`);
  await gameOnBoard(page, WORKED);
}
const you = (page: Page) => page.locator('.you-dialog');
const at = (page: Page, name: string) => expect(you(page).locator(`.you-panel[data-page=${name}]`)).toBeVisible();
const row = (page: Page, to: string) => you(page).locator(`[data-to=${to}]`);
const back = (page: Page) => you(page).locator('.pref-back').click();
async function openYou(page: Page) {
  await page.locator('.topbar .gear').click();
  await page.locator('.pref-index > .pref-you').click();
  await at(page, 'home');
  return you(page);
}
const solved = (page: Page) => you(page).locator('.you-figures').innerText().then((text) => Number(/\d+/.exec(text)![0]));
async function bringIn(page: Page, name = 'copy.json', mimeType = 'application/json') {
  await row(page, 'copy').click();
  await you(page).locator('input[type=file]').setInputFiles({ name, mimeType, buffer: Buffer.from(COPY) });
  await at(page, 'found');
  await you(page).getByRole('button', { name: 'Bring it in' }).click();
  await expect(you(page).getByRole('status')).toHaveText('It is in, beside what was already here.');
}
const out = (page: Page) => you(page).getByRole('button', { name: 'Take it out again' });

test('a tenth puzzle brought in from a copy earns no celebration on the ninth win', async ({ page }) => {
  await open(page, { settings: PAST.settings, lines: finished(RATINGS.slice(0, 8)) });
  await page.clock.fastForward('10:00');
  await solveBoard(page);
  const win = page.locator('.victory[role=dialog]');
  await win.locator('.win-toggle').click();
  await win.getByRole('button', { name: 'Your record' }).click();
  await back(page);
  await bringIn(page);
  await you(page).getByRole('button', { name: 'Done', exact: true }).click();
  await expect(win).toBeVisible();
  await expect(win.locator('.new-title')).toHaveCount(0);
});

// ---- the title and the number

for (const [what, last, line] of [
  ['up', { rating: 2400, helped: '' }, 'The last puzzle that counted moved your rating up.'],
  ['down', { rating: 1450, helped: '0.0.2.0.0.1' }, 'The last puzzle that counted moved your rating down a little, because you were shown a step.'],
  ['nowhere', { rating: 1000, helped: '' }, null]
] as const)
  test(`the rating’s own page names the title and the number, and says in one line that the last puzzle moved it ${what}`, async ({ page }) => {
    // (more than twenty: until then the number is found afresh each time, and cannot go down)
    const lines = finished([...RATINGS, ...RATINGS, last.rating], last.helped ? [20] : []);
    if (last.helped) lines[20] = lines[20].replace(' 0.0.1.0.0.0 ', ` ${last.helped} `);
    await open(page, { ...PAST, lines });
    const dialog = await openYou(page);
    // the first page and the top bar say the two and no more
    const told = () => dialog.locator('.own-rating-line').evaluate((e) => e.textContent!.replace(/\u00ad/g, '').replace(/\s+/g, ' ').trim());
    await expect.poll(told).toMatch(/^Highest title (Knight|Tactician)Rating now about \d{4}$/);
    await expect(dialog.locator('.rating-named')).toHaveCount(2);
    await expect(dialog.locator('.rating-moved')).toHaveCount(0);
    await row(page, 'rating').click();
    await expect.poll(told).toMatch(/^Highest title (Knight|Tactician)Rating now about \d{4}$/);
    if (line) await expect(dialog.locator('.rating-moved')).toHaveText(line);
    else await expect(dialog.locator('.rating-moved')).toHaveCount(0);
  });

test('a rejected save never says the rating was reset successfully', async ({ page }) => {
  await open(page);
  const dialog = await openYou(page);
  await row(page, 'rating').click();
  await dialog.getByRole('button', { name: /^Start over/ }).click();
  const before = await save(page, RATING);
  await page.evaluate((key) => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key) throw new DOMException('Storage unavailable', 'QuotaExceededError');
      write.call(this, name, value);
    };
  }, RATING);
  await dialog.getByRole('button', { name: 'Remove my rating' }).click();
  await expect(dialog.locator('.rating-copy-said')).toHaveText('Could not save this reset. Nothing has changed.');
  await expect(dialog.locator('.rating-copy-said')).toBeFocused();
  expect(await save(page, RATING)).toEqual(before);
  // and the page shows what is still there
  await expect(dialog.locator('.own-rating-value')).toHaveText(/^about \d{4}$/);
  await expect(dialog.getByRole('button', { name: /^Start over/ })).toBeVisible();
});

// ---- a copy

test.describe('a copy', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('is sent as a text file, which the phone’s sheet takes, and saved as it was; either comes in', async ({ page }) => {
    await page.addInitScript(() => {
      // as Chrome on Android does it: it says yes to both, and takes the plain text alone
      navigator.canShare = () => true;
      navigator.share = async ({ files }: ShareData) => {
        if (files![0].type !== 'text/plain') throw new DOMException('Permission denied', 'NotAllowedError');
        Object.assign(window, { sent: { name: files![0].name, text: await files![0].text() } });
      };
    });
    await open(page);
    const dialog = await openYou(page);
    await row(page, 'copy').click();
    await dialog.getByRole('button', { name: /^Send a copy/ }).click();
    await expect(dialog.getByRole('status')).toHaveText('Sent');
    const sent = await page.evaluate(() => (window as unknown as { sent: { name: string; text: string } }).sent);
    expect(sent.name).toBe('sudokui-history-2026-12-25.txt');
    const [download] = await Promise.all([page.waitForEvent('download'), dialog.getByRole('button', { name: /^Save a copy/ }).click()]);
    expect(download.suggestedFilename()).toBe('sudokui-history-2026-12-25.json');
    expect(readFileSync(await download.path(), 'utf8')).toBe(sent.text);
    await back(page);
    await bringIn(page, 'from the other phone.txt', 'text/plain');
  });

  test('can be taken out from Back up and restore too, until You closes', async ({ page }) => {
    await open(page);
    const dialog = await openYou(page);
    await bringIn(page);
    await expect(out(page)).toBeVisible();
    // a look at what the figures became, and there is still a way back
    await back(page);
    await back(page);
    expect(await solved(page)).toBe(35);
    await row(page, 'copy').click();
    await expect(dialog).toContainText('The last copy you brought in stands beside what was already here.');
    await out(page).click();
    await expect(dialog.getByRole('status')).toHaveText('It is out again, and all is as it was.');
    await expect(dialog.getByRole('status')).toBeFocused();
    await expect(out(page)).toHaveCount(0);
    await back(page);
    expect(await solved(page)).toBe(30);
    expect((await save(page, RATING)).lines).toHaveLength(10);

    // in again, and You closed: it stays
    await bringIn(page);
    await dialog.locator('.close-btn').click();
    await page.locator('.pref-index > .pref-you').click();
    await row(page, 'copy').click();
    await expect(dialog.locator('.you-row').first()).toBeVisible();
    await expect(out(page)).toHaveCount(0);
    await back(page);
    expect(await solved(page)).toBe(35);
  });

  test('is not taken out once the rating has been started over: what was removed stays removed', async ({ page }) => {
    await open(page);
    const dialog = await openYou(page);
    await bringIn(page);
    await back(page);
    await back(page);
    await row(page, 'rating').click();
    await dialog.locator('summary').click();
    await dialog.getByRole('button', { name: /^Start over/ }).click();
    await dialog.getByRole('button', { name: 'Remove my rating' }).click();
    await expect.poll(async () => (await save(page, RATING)).lines).toEqual([]);
    await back(page);
    await row(page, 'copy').click();
    await expect(dialog.locator('.you-row').first()).toBeVisible();
    await expect(out(page)).toHaveCount(0);
  });

  test('with a second page of the app: taken out where nothing was done meanwhile, and not where something was', async ({ page, context }) => {
    await open(page);
    await openYou(page);
    await bringIn(page);
    const other = await context.newPage();
    await other.clock.install({ time: NOW });
    await other.route('**/api/**', (r) => r.fulfill({ status: 204 }));
    const cover = (p: Page) => p.getByRole('button', { name: 'Play here' });
    /** the play goes to the other page, and comes back when `done` is */
    const meanwhile = async (done: () => Promise<void>) => {
      await other.bringToFront();
      await other.goto('/');
      if (await cover(other).isVisible().catch(() => false)) await cover(other).click();
      await gameOnBoard(other);
      await done();
      await page.bringToFront();
      if (await cover(page).isVisible().catch(() => false)) await cover(page).click();
      await expect(cover(page)).toHaveCount(0);
    };
    await meanwhile(async () => {});
    await out(page).click();
    await expect(you(page).getByRole('status')).toHaveText('It is out again, and all is as it was.');
    await back(page);
    await back(page);
    await bringIn(page);
    // the rating removed on the other page
    await meanwhile(async () => {
      await openYou(other);
      await row(other, 'rating').click();
      await you(other).locator('summary').click();
      await you(other).getByRole('button', { name: /^Start over/ }).click();
      await you(other).getByRole('button', { name: 'Remove my rating' }).click();
      await expect.poll(async () => (await save(other, RATING)).lines).toEqual([]);
    });
    await expect(out(page)).toHaveCount(0);
    expect((await save(page, RATING)).lines).toEqual([]);
    expect(Object.keys((await save(page, HISTORY)).others)).toEqual(['otherdevice1']);
  });
});

// ---- the keys, the focus, the colours

test('a page longer than the window is reached and read with the keys alone', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 420 });
  await open(page);
  const dialog = await openYou(page);
  await row(page, 'rating').focus();
  await page.keyboard.press('Enter');
  await at(page, 'rating');
  const panel = dialog.locator('.you-panel');
  for (let i = 0; i < 6 && !(await panel.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press('Tab');
  await expect(panel).toBeFocused();
  expect(await panel.evaluate((e) => getComputedStyle(e).outlineStyle)).not.toBe('none');
  await page.keyboard.press('End');
  await expect.poll(() => panel.evaluate((e) => e.scrollTop + e.clientHeight >= e.scrollHeight - 1)).toBe(true);
});

test('opened by the shortcut and closed in a window too narrow for it, the focus is on the board', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page);
  await page.locator('.you-chip').click();
  await at(page, 'home');
  // (under 300 px the top bar never has room for it, in any font)
  await page.setViewportSize({ width: 280, height: 800 });
  // (the bar has seen its new width before You is closed)
  await expect(page.locator('.you-chip')).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('svg.board')).toBeFocused();
});

test('in a browser that puts in its own colours a switch still shows whether it is on', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await open(page);
  const dialog = await openYou(page);
  await row(page, 'options').click();
  const one = dialog.getByRole('switch').first();
  const look = () =>
    one.evaluate((e) => {
      const [track, knob] = [getComputedStyle(e), getComputedStyle(e, '::before').content !== 'none' ? getComputedStyle(e, '::before') : getComputedStyle(e.firstElementChild ?? e)];
      return { track: track.backgroundColor, knob: knob.backgroundColor, line: track.borderTopStyle !== 'none' || track.outlineStyle !== 'none' };
    });
  await expect(one).toBeChecked();
  const on = await look();
  await one.press('Space');
  await expect(one).not.toBeChecked();
  const off = await look();
  for (const each of [on, off]) expect(each.knob, JSON.stringify([on, off])).not.toBe(each.track);
  expect(on).not.toEqual(off);
  expect(off.line).toBe(true);
});

for (const lang of ['en', 'nb', 'es', 'de', 'fr'])
  test(`with HoDoKu’s rating the switches can be read on the narrowest phone too (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 700 });
    await open(page, { ...PAST, settings: { ratingShown: 'hodoku', lang, langNewsSeen: true } });
    await openYou(page);
    await row(page, 'options').click();
    for (const width of [160, 195, 320]) {
      await page.setViewportSize({ width, height: 700 });
      expect(await cut(page, '.you-dialog'), `at ${width}`).toEqual([]);
      expect(await you(page).locator('.you-panel').evaluate((e) => e.scrollWidth - e.clientWidth), `at ${width}`).toBeLessThanOrEqual(0);
    }
  });

test('a first credited solve opens the partial best lists without announcing an average', async ({ page }) => {
  await open(page, { settings: PAST.settings, lines: finished([1450]) });
  const dialog = await openYou(page);
  await row(page, 'five').click();
  await expect(dialog.locator('.best-five')).toContainText('1 of 5');
  await expect(dialog.locator('.best-five')).toContainText('1450');
  await expect(dialog.locator('.best-five')).toContainText('0 of 5');
  await expect(dialog.locator('.best-five')).not.toContainText('Average');
});

test.describe('confirmations under the opening finger', () => {
  test.use({ hasTouch: true, isMobile: true });
  for (const action of ['rating', 'history'] as const) {
    test('a repeated tap cannot erase the ' + action, async ({ page }) => {
      const rating = action === 'rating';
      await page.setViewportSize(rating ? { width: 390, height: 844 } : { width: 320, height: 568 });
      await open(page, { ...PAST, settings: { ...PAST.settings, lang: rating ? 'en' : 'fr' } });
      if (rating) {
        await openYou(page);
        await row(page, 'rating').click();
        await at(page, 'rating');
        await page.locator('.you-panel').evaluate(el => { el.scrollTop = el.scrollHeight; });
      } else {
        await page.locator('.topbar .gear').click();
        await page.locator('.pref-index [data-section="data"]').click();
      }
      const trigger = page.locator(rating ? '.rating-copy > button' : '.erase-open');
      await expect(trigger).toBeVisible();
      if (!rating) await trigger.evaluate(el => {
        el.scrollIntoView({ block: 'end' });
        let parent = el.parentElement;
        while (parent && !/auto|scroll/.test(getComputedStyle(parent).overflowY)) parent = parent.parentElement;
        if (parent) parent.scrollTop += 35;
      });
      const rect = (await trigger.boundingBox())!;
      const x = rect.x + rect.width * (rating ? .5 : .88);
      const y = rect.y + rect.height / 2;
      await page.touchscreen.tap(x, y);
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      await page.touchscreen.tap(x, y);
      await page.reload();
      await gameOnBoard(page, WORKED);
      expect((await save(page, RATING)).lines).toHaveLength(RATINGS.length);
    });
  }
});

test.describe('a second tab changes history while the file is open', () => {
  for (const change of ['preview', 'help alone', 'daily help alone'] as const) {
    test(change, async ({ page, context }) => {
      await open(page);
      await openYou(page);
      const preview = change === 'preview';
      if (preview) {
        await row(page, 'copy').click();
        await you(page).locator('input[type=file]').setInputFiles({ name: 'copy.json', mimeType: 'application/json', buffer: Buffer.from(COPY) });
        await expect(you(page).getByRole('button', { name: 'Bring it in' })).toBeVisible();
      } else {
        await bringIn(page);
        await expect(out(page)).toBeVisible();
      }
      const other = await context.newPage();
      await other.clock.install({ time: NOW });
      await other.route('**/api/**', r => r.fulfill({ status: 204 }));
      const take = async (active: Page) => {
        await active.bringToFront();
        const cover = active.getByRole('button', { name: 'Play here' });
        if (await cover.isVisible()) await cover.click();
        await expect(cover).toHaveCount(0);
      };
      await other.goto('/');
      await take(other);
      await gameOnBoard(other);
      await openYou(other);
      const contents = preview ? COPY : JSON.stringify({
        ...JSON.parse(COPY), counts: [], finished: [],
        helped: change === 'help alone' ? ['003050709050100206009020040070800000004090807001070504006040901002060050010700402 0 0 0 0 1 0 0'] : [],
        helpedDaily: change === 'daily help alone' ? [80] : []
      });
      await row(other, 'copy').click();
      await you(other).locator('input[type=file]').setInputFiles({ name: 'extra.json', mimeType: 'application/json', buffer: Buffer.from(contents) });
      await you(other).getByRole('button', { name: 'Bring it in' }).click();
      await expect(out(other)).toBeVisible();
      await take(page);
      if (preview) {
        await expect(you(page)).toContainText('Everything in this copy is already here.');
        await expect(you(page).getByRole('button', { name: 'Bring it in' })).toHaveCount(0);
      } else {
        await expect(out(page)).toHaveCount(0);
        await expect(you(page).getByRole('status')).toContainText('It is in');
      }
    });
  }
});
