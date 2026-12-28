/**
 * The rating page's three ratings (/sudoku-difficulty-rating/;
 * src/ratePage/ratePage.ts), in a real browser: sudokUI's own, the SE
 * rating and HoDoKu's, under one another (the owner, 24 December 2026: "our
 * rating at the top, then SE then HodoKu underneath. And all of them should
 * have export functions and png exports"). Each with the number its engine
 * gives, worked out here with the engines in src/; each with a picture of
 * its own, held against one drawn from its SVG; one tick for the three;
 * the three as text. The first two are worked out after HoDoKu's, each in a
 * worker of its own: another puzzle ends them, one that fails or never
 * answers says so and is tried again. A rating of 3000 or more keeps its
 * figure until it is asked for. HoDoKu's part and the page itself are in
 * ratePage.spec.ts.
 */
import { test, expect, Page } from '@playwright/test';
import { SCALES, scalePicture } from '../../src/ui/scaleImage';
import { gaugeSvg } from '../../src/ui/gaugeImage';
import { SETTLE_MS } from '../../src/ui/send';
import { encodePosition } from '../../src/state/positionCode';
import { gameOnBoard } from './ready';
import {
  EASY, HARD, WAPO, ESCARGOT, INKALA, LOKI, FILLED, LANGS, PARTS, L, say, levelName, line, num1,
  box, rateButton, result, part, figure, number, seen, heard, said, error, saveLink, tick, revealCrux, copyText, tryAgain, playLink, pictureMade,
  open, rate, rateFirst, settled, watchApi, pageLine, savedLine, ratingsOf, pixels, sizeOf, save, drawn, holdWorkers, inksOf, fitOf
} from './rateBox';

test.use({ serviceWorkers: 'block' });

/** what the page shows of each rating: the number seen and the one heard */
const shownOf = async (page: Page) => ({
  own: [await seen(page, 'own').textContent(), await heard(page, 'own').textContent()],
  se: [await seen(page, 'se').textContent(), await heard(page, 'se').textContent()],
  hodoku: await figure(page).textContent()
});

/** our rating has come */
const settledOwn = (page: Page) => expect(part(page, 'own').locator('.waits')).toHaveCount(0, { timeout: 25_000 });

/** a browser whose canvas gives no picture */
const noPictures = (page: Page) =>
  page.addInitScript(() => {
    HTMLCanvasElement.prototype.toBlob = function (callback: BlobCallback) {
      callback(null);
    };
  });

for (const lang of LANGS) {
  test(`${lang}: three ratings of one puzzle, ours, SE and HoDoKu’s, under one another, each its engine’s number`, async ({ page }) => {
    test.setTimeout(60_000);
    await watchApi(page);
    await open(page, lang);
    for (const [puzzle, level, literal] of [
      [HARD, 'Hard', { own: 2390, se: 4.5, hodoku: 1148 }],
      [WAPO, 'Extreme', { own: 2720, se: 7.2, hodoku: 3376 }],
      [EASY, 'Easy', { own: 610, se: 1.2, hodoku: 196 }]
    ] as const) {
      const is = ratingsOf(puzzle);
      // the engines' numbers, as they stood when this was written
      expect({ own: is.own, se: is.se, hodoku: is.hodoku }).toEqual(literal);
      await rate(page, puzzle, lang);
      expect(await shownOf(page)).toEqual({
        own: [is.short, say(lang, 'sudokUI {score}', { score: is.ear(lang) })],
        se: [num1(lang, is.se), say(lang, 'SE {score}', { score: num1(lang, is.se) })],
        hodoku: line(lang, level, is.hodoku)
      });
      // what the work is made of
      await expect(part(page, 'own').locator('.rated-work dd')).toHaveText(is.shares.map((n) => say(lang, '{p}%', { p: n })));
      // an estimate says that it is one, and nothing else does
      const note = say(lang, 'Experimental score. Few puzzles this hard have human timing data.');
      if (puzzle === WAPO) await expect(part(page, 'own')).toContainText(note);
      else await expect(part(page, 'own')).not.toContainText(note);
      // the word Preview stands by ours, and by no other
      await expect(result(page).locator('.rated-preview')).toHaveCount(1);
      await expect(part(page, 'own').locator('.rated-preview')).toHaveText(say(lang, 'Preview||the rating is still being tested'));
      // under one another, on the screen as in the page
      const tops = [];
      for (const which of PARTS) tops.push((await part(page, which).boundingBox())!);
      expect(await result(page).locator('.rated-part').evaluateAll((all) => all.map((e) => /rated-(own|se|hodoku)/.exec(e.className)![1]))).toEqual([...PARTS]);
      expect(tops[1].y).toBeGreaterThan(tops[0].y + tops[0].height);
      expect(tops[2].y).toBeGreaterThan(tops[1].y + tops[1].height);
      // each number is on a scale of its own
      await expect(result(page)).toContainText(say(lang, 'Each number is on a scale of its own, so do not compare one with another.'));
    }
  });
}

test('each rating’s picture: its file’s name, and the picture its rating gives, pixel for pixel; the pointer’s bar ends at the number', async ({ page }) => {
  test.setTimeout(60_000);
  await watchApi(page);
  await open(page);
  for (const [puzzle, level, names] of [
    [HARD, 'Hard', { own: 'sudokui-rating-2390-v1.0.png', se: 'se-rating-4.5.png', hodoku: 'hodoku-rating-hard-1148.png' }],
    [WAPO, 'Extreme', { own: 'sudokui-rating-2720-v1.0.png', se: 'se-rating-7.2.png', hodoku: 'hodoku-rating-extreme-3376.png' }]
  ] as const) {
    await rate(page, puzzle);
    const is = ratingsOf(puzzle);
    const svgs = {
      own: scalePicture(SCALES.sudokui, is.own, `sudokUI ${is.short}`, true),
      se: scalePicture(SCALES.se, is.se, `SE ${is.se.toFixed(1)}`, true),
      hodoku: gaugeSvg({ level, score: is.hodoku, line: `${level} · HoDoKu ${is.hodoku}`, site: true })
    };
    for (const which of PARTS) {
      const file = await save(page, which);
      expect(file.suggestedFilename()).toBe(names[which]);
      const png = await pixels(file);
      expect({ width: png.width, height: png.height }, which).toEqual(sizeOf(svgs[which]));
      expect(png.width).toBe(1280);
      // the very picture, words and all
      const same = await drawn(page, svgs[which]);
      expect(Buffer.compare(png.data, same.data), `${which} ${level}`).toBe(0);
      // not an empty one: a transparent ground, with a good part of it drawn on
      const at = (x: number, y: number) => [...png.data.subarray(4 * (y * png.width + x), 4 * (y * png.width + x) + 4)];
      for (const [x, y] of [[0, 0], [png.width - 1, 0], [0, png.height - 1], [png.width - 1, png.height - 1]]) expect(at(x, y)[3], `${which}: a corner`).toBe(0);
      let inked = 0;
      for (let i = 3; i < png.data.length; i += 4) if (png.data[i] > 200) inked++;
      expect(inked / (png.width * png.height), which).toBeGreaterThan(0.05);
      if (which === 'hodoku') continue;
      // the coloured bar, on a line of pixels through its middle, ends where the number stands on the rule
      const [r, g, b] = SCALES[which === 'own' ? 'sudokui' : 'se'].colour.match(/\w\w/g)!.map((h) => parseInt(h, 16));
      const row = 2 * (46 + 28);
      const coloured = Array.from({ length: png.width }, (_, x) => x).filter((x) => {
        const [pr, pg, pb, pa] = at(x, row);
        return pa > 250 && Math.abs(pr - r) + Math.abs(pg - g) + Math.abs(pb - b) < 12;
      });
      const [from, to] = which === 'own' ? [0, 3000] : [1, 12];
      const share = ((which === 'own' ? is.own : is.se) - from) / (to - from);
      expect(coloured[0] / 2, which).toBeCloseTo(46, 0);
      expect(coloured[coloured.length - 1] / 2, which).toBeGreaterThan(46 + 548 * share - 2);
      expect(coloured[coloured.length - 1] / 2, which).toBeLessThan(46 + 548 * share + 2);
    }
  }
});

test.describe('on a phone whose share sheet takes files', () => {
  test.use({ viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true });

  test('each link says Share and hands its own rating’s picture to the sheet', async ({ page }) => {
    await page.addInitScript(() => {
      const shared: { name: string; type: string; size: number; keys: string[] }[] = ((window as any).__shared = []);
      Object.defineProperty(navigator, 'canShare', { value: (d: ShareData) => !!d?.files?.length, configurable: true });
      Object.defineProperty(navigator, 'share', {
        value: async (d: ShareData) => void shared.push({ name: d.files![0].name, type: d.files![0].type, size: d.files![0].size, keys: Object.keys(d) }),
        configurable: true
      });
    });
    await watchApi(page);
    await open(page);
    await rate(page, HARD);
    for (const which of PARTS) {
      const share = part(page, which).getByRole('button', { name: 'Share rating as PNG' });
      await expect(share).not.toHaveAttribute('aria-disabled', { timeout: 15_000 });
      await share.tap();
    }
    const shared = () => page.evaluate(() => (window as any).__shared as { name: string; type: string; size: number; keys: string[] }[]);
    await expect.poll(async () => (await shared()).map((f) => f.name)).toEqual(['sudokui-rating-2390-v1.0.png', 'se-rating-4.5.png', 'hodoku-rating-hard-1148.png']);
    for (const { type, size, keys } of await shared()) {
      expect(type).toBe('image/png');
      expect(size).toBeGreaterThan(5000);
      // the picture alone goes to the sheet, no words and no address
      expect(keys).toEqual(['files']);
    }
  });
});

test('where the browser cannot make a picture, there is no link to one; the ratings, Play and the copy stay', async ({ page }) => {
  await noPictures(page);
  const { lines } = await watchApi(page);
  await open(page);
  await rate(page, HARD);
  for (const which of PARTS) await expect(saveLink(page, 'en', which)).toHaveCount(0);
  expect(await shownOf(page)).toEqual({ own: ['2390', 'sudokUI 2390'], se: ['4.5', 'SE 4.5'], hodoku: 'Hard · HoDoKu 1148' });
  await expect(playLink(page)).toBeVisible();
  await expect(copyText(page)).not.toHaveAttribute('aria-disabled');
  await page.waitForTimeout(500);
  expect(lines).toEqual([pageLine('Hard')]);
});

test('where the browser cannot make a picture, there is no tick for one either', async ({ page }) => {
  await noPictures(page);
  await watchApi(page);
  await open(page);
  await rate(page, HARD);
  for (const which of PARTS) await expect(saveLink(page, 'en', which)).toHaveCount(0);
  await expect(tick(page)).toHaveCount(0);
});

test('one tick rules the three pictures: unticked, each is made again without the site’s name, and none is handed on before it is', async ({ page }) => {
  test.setTimeout(60_000);
  const { lines } = await watchApi(page);
  await open(page);
  await rate(page, HARD);
  const heights: Record<string, number[]> = {};
  for (const which of PARTS) heights[which] = [(await pixels(await save(page, which))).height];
  await expect(result(page).getByRole('checkbox')).toHaveCount(1);
  for (const which of PARTS) await expect(saveLink(page, 'en', which)).toBeVisible({ timeout: 4_000 });
  // the press on the tick, and at once, before the page can draw the pictures again, a press on each link: nothing old is saved
  const downloads: string[] = [];
  page.on('download', (d) => downloads.push(d.suggestedFilename()));
  await page.evaluate(() => {
    document.querySelector<HTMLInputElement>('.rated-site input')!.click();
    for (const link of document.querySelectorAll<HTMLElement>('.rated-save[id$="-save"]')) link.click();
  });
  await expect(tick(page)).not.toBeChecked();
  await page.waitForTimeout(500);
  expect(downloads).toEqual([]);
  for (const which of PARTS) {
    const png = await pixels(await save(page, which));
    heights[which].push(png.height);
    // 40 units shorter, the name's line and the room over it, at two pixels each
    expect(heights[which][0] - heights[which][1], which).toBeGreaterThan(60);
  }
  // and ticked again, as they were
  await tick(page).check();
  for (const which of PARTS) await expect(saveLink(page, 'en', which)).toBeVisible({ timeout: 4_000 });
  for (const which of PARTS) expect((await pixels(await save(page, which))).height, which).toBe(heights[which][0]);
  // nine saves, each one share of kind gauge, and none says which rating's it was
  await expect.poll(() => lines.length).toBe(10);
  expect(lines).toEqual([pageLine('Hard'), ...Array.from({ length: 9 }, () => savedLine('Hard'))]);
});

test.describe('the three as text', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] });
  const clipboard = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

  for (const lang of LANGS) {
    test(`${lang}: the three numbers on one line, the puzzle, and a link that opens it in the app`, async ({ page }) => {
      test.setTimeout(60_000);
      await watchApi(page);
      await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
      await open(page, lang);
      const origin = new URL(page.url()).origin;
      for (const [puzzle, level] of [[HARD, 'Hard'], [WAPO, 'Extreme']] as const) {
        const is = ratingsOf(puzzle);
        await rate(page, puzzle, lang);
        await copyText(page, lang).click();
        await expect(result(page).getByRole('button', { name: `✓ ${say(lang, 'Copied')}` })).toBeVisible();
        const text = await clipboard(page);
        const [numbers, plain, link, ...rest] = text.split('\n');
        expect(rest).toEqual([]);
        expect(numbers).toBe(
          `${say(lang, 'sudokUI {score}', { score: is.short })} (v1.0) · ${say(lang, 'SE {score}', { score: num1(lang, is.se) })} · HoDoKu ${is.hodoku}, ${levelName(lang, level)}`
        );
        expect(plain).toBe(puzzle);
        expect(link).toBe(`${origin}${L[lang].app}#p=${puzzle}`);
        // the button says what it does again
        await expect(copyText(page, lang)).toBeVisible({ timeout: 4_000 });
        expect(text).not.toContain('\u00AD');
      }
      // the link opens the puzzle, in the page's language
      await page.goto((await clipboard(page)).split('\n')[2]);
      await gameOnBoard(page, WAPO);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
    });
  }

  test('waits for the three, and leaves out one that was not worked out', async ({ page }) => {
    await watchApi(page);
    const held = await holdWorkers(page, { own: 0, se: 'never' });
    await open(page);
    await rateFirst(page, HARD);
    await expect(seen(page, 'own')).toHaveText('2390', { timeout: 15_000 });
    // one of the three is still being worked out: nothing is copied
    await page.evaluate(() => navigator.clipboard.writeText('as it was'));
    await expect(copyText(page)).toHaveAttribute('aria-disabled', 'true');
    await copyText(page).focus();
    await page.keyboard.press('Enter');
    await copyText(page).dispatchEvent('click');
    await expect(copyText(page)).toBeVisible();
    expect(await clipboard(page)).toBe('as it was');
    // the SE rating's worker fails: the other two are copied, and no dash for it
    await held.set({ own: 0, se: 0 });
    await page.route(/seRatingWorker.*\.js/, (route) => route.abort());
    await rate(page, WAPO);
    await expect(seen(page, 'se')).toHaveText('—');
    await expect(copyText(page)).not.toHaveAttribute('aria-disabled');
    await copyText(page).click();
    await expect.poll(async () => (await clipboard(page)).split('\n')[0]).toBe('sudokUI ~2720 (v1.0) · HoDoKu 3376, Extreme');
    // worked out after all, it is there too
    await page.unroute(/seRatingWorker.*\.js/);
    await tryAgain(page, 'se').click();
    await expect(seen(page, 'se')).toHaveText('7.2', { timeout: 15_000 });
    await expect(copyText(page)).toBeVisible({ timeout: 4_000 });
    await copyText(page).click();
    await expect.poll(async () => (await clipboard(page)).split('\n')[0]).toBe('sudokUI ~2720 (v1.0) · SE 7.2 · HoDoKu 3376, Extreme');
  });
});

test.describe('while the two are being worked out', () => {
  /** every number the page has shown in the two parts since this was asked for */
  const listen = (page: Page) =>
    page.evaluate(() => {
      const seen: string[] = ((window as any).__numbers = []);
      const look = () => {
        for (const e of document.querySelectorAll('.rated-figure strong')) if (!seen.includes(e.textContent!)) seen.push(e.textContent!);
      };
      look();
      new MutationObserver(look).observe(document.getElementById('rate-result')!, { subtree: true, childList: true, characterData: true });
    });
  const numbersSeen = (page: Page) => page.evaluate(() => (window as any).__numbers as string[]);

  test('each says so, in a line a screen reader hears; HoDoKu’s is there already, its picture and Play too', async ({ page }) => {
    await watchApi(page);
    await holdWorkers(page, { own: 'never', se: 'never' });
    for (const lang of LANGS) {
      await open(page, lang);
      await rateFirst(page, HARD, lang);
      for (const which of ['own', 'se'] as const) {
        const live = number(page, which).locator('[aria-live=polite]');
        await expect(live).toHaveText(say(lang, 'Working it out…'));
        await expect(live).toBeVisible();
        await expect(part(page, which).getByRole('button')).toHaveCount(0);
      }
      await pictureMade(page, 'hodoku');
      await expect(playLink(page)).toBeVisible();
      await expect(revealCrux(page, lang)).toBeVisible();
      expect(await result(page).getAttribute('aria-busy')).toBeNull();
    }
  });

  test('an edit to another puzzle, or none, ends both, and no answer that comes late shows', async ({ page }) => {
    const { lines } = await watchApi(page);
    const held = await holdWorkers(page, { own: 1200, se: 1200 });
    await open(page);
    for (const text of [WAPO, '', 'not a puzzle']) {
      const had = (await held.workers()).length;
      await rateFirst(page, HARD);
      await listen(page);
      const two = (await held.workers()).slice(had);
      expect(two.map((w) => [w.which, w.puzzle, w.ended]).sort()).toEqual([['own', HARD, false], ['se', HARD, false]]);
      await box(page).fill(text);
      await expect(result(page)).toBeHidden();
      expect((await held.workers()).slice(had).map((w) => w.ended)).toEqual([true, true]);
      // the answers come all the same, as ones already on their way would
      await expect.poll(async () => (await held.workers()).slice(had).every((w) => w.told), { timeout: 15_000 }).toBe(true);
      await page.waitForTimeout(200);
      await expect(result(page)).toBeHidden();
      await expect(result(page)).toBeEmpty();
      await expect(said(page)).toBeEmpty();
      await expect(error(page)).toBeEmpty();
      expect(await numbersSeen(page)).toEqual([]);
    }
    // an edit that keeps the puzzle ends nothing
    const had = (await held.workers()).length;
    await rateFirst(page, HARD);
    await box(page).fill(HARD.replace(/\./g, '0'));
    await settled(page);
    await expect(seen(page, 'own')).toHaveText('2390');
    await expect(seen(page, 'se')).toHaveText('4.5');
    expect((await held.workers()).slice(had)).toHaveLength(2);
    // counted by what HoDoKu's showed, once for the puzzle
    expect(lines).toEqual([pageLine('Hard')]);
  });

  test('another puzzle rated meanwhile ends both, and never wears the first one’s numbers', async ({ page }) => {
    await watchApi(page);
    const held = await holdWorkers(page, { own: 1500, se: 1500 });
    await open(page);
    await rateFirst(page, HARD);
    await listen(page);
    // the first two answers would come after the second puzzle's
    await held.set({ own: 2500, se: 2500 });
    await box(page).fill(WAPO);
    await rateButton(page).click();
    await expect(figure(page)).toHaveText('Extreme · HoDoKu 3376', { timeout: 15_000 });
    expect((await held.workers()).map((w) => [w.puzzle, w.ended])).toEqual([[HARD, true], [HARD, true], [WAPO, false], [WAPO, false]]);
    await settled(page);
    await expect.poll(async () => (await held.workers()).every((w) => w.told), { timeout: 15_000 }).toBe(true);
    expect(await shownOf(page)).toEqual({ own: ['~2720', 'sudokUI about 2720'], se: ['7.2', 'SE 7.2'], hodoku: 'Extreme · HoDoKu 3376' });
    expect((await numbersSeen(page)).sort()).toEqual(['7.2', '~2720']);
    // the same puzzle rated again starts afresh, and the first go is ended
    await held.set({ own: 800, se: 800 });
    const had = (await held.workers()).length;
    await rateButton(page).click();
    await expect.poll(async () => (await held.workers()).length, { timeout: 15_000 }).toBe(had + 2);
    await rateButton(page).click();
    await expect.poll(async () => (await held.workers()).length, { timeout: 15_000 }).toBe(had + 4);
    expect((await held.workers()).slice(had, had + 2).every((w) => w.ended)).toBe(true);
    await settled(page);
    await expect(seen(page, 'own')).toHaveText('~2720');
    // no worker is left running
    expect((await held.workers()).every((w) => w.ended)).toBe(true);
  });
});

/** a rating that did not come: a dash for the eye, words for a screen reader, why, and Try again; no rule and no picture */
async function notWorkedOut(page: Page, which: 'own' | 'se', lang: (typeof LANGS)[number] = 'en') {
  await expect(seen(page, which)).toHaveText('—', { timeout: 15_000 });
  // which of the two it was, too: both can fail at once
  await expect(heard(page, which)).toHaveText(say(lang, which === 'own' ? 'sudokUI {score}' : 'SE {score}', { score: say(lang, 'no number') }));
  await expect(number(page, which).locator('[aria-live=polite]')).toHaveCount(1);
  await expect(part(page, which)).toContainText(say(lang, 'Not worked out this time.'));
  await expect(tryAgain(page, which, lang)).toBeVisible();
  await expect(part(page, which).locator('.rated-scale')).toHaveCount(0);
  await expect(part(page, which).getByRole('button')).toHaveCount(1);
}

for (const which of ['own', 'se'] as const) {
  const name = which === 'own' ? 'sudokUI’s own' : 'the SE rating';
  const other = which === 'own' ? 'se' : 'own';
  const answers = { own: '2390', se: '4.5' };
  const file = which === 'own' ? /ownRatingWorker.*\.js/ : /seRatingWorker.*\.js/;

  test(`${name}, whose worker fails, gives a dash, words and Try again, from the keyboard too; the other two are as they were`, async ({ page }) => {
    await watchApi(page);
    let broken = true;
    let asked = 0;
    await page.route(file, (route) => {
      asked++;
      return broken ? route.abort() : route.continue();
    });
    await open(page, 'nb');
    await rate(page, HARD, 'nb');
    await notWorkedOut(page, which, 'nb');
    await expect(seen(page, other)).toHaveText(other === 'own' ? '2390' : '4,5');
    await expect(figure(page)).toHaveText(line('nb', 'Hard', 1148));
    // pressed while it still fails: the same, with the focus on its line, not lost with the button
    expect(asked).toBe(1);
    await tryAgain(page, which, 'nb').focus();
    await page.keyboard.press('Enter');
    await expect(number(page, which)).toBeFocused();
    await expect.poll(() => asked).toBe(2);
    await notWorkedOut(page, which, 'nb');
    await expect(number(page, which)).toBeFocused();
    // and once it does not
    broken = false;
    await page.keyboard.press('Tab');
    await expect(tryAgain(page, which, 'nb')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(number(page, which)).toBeFocused();
    await expect(seen(page, which)).toHaveText(which === 'own' ? '2390' : '4,5', { timeout: 15_000 });
    await expect(number(page, which)).toBeFocused();
    await expect(tryAgain(page, which, 'nb')).toHaveCount(0);
    await expect(part(page, which)).not.toContainText(say('nb', 'Not worked out this time.'));
    // its rule and its picture have come with it
    await expect(part(page, which).locator('.rated-scale svg')).toBeVisible();
    await save(page, which, 'nb');
  });

  test(`${name}, whose worker has not answered after 20 seconds, is ended with a dash and Try again; its answer, come after that, does not show`, async ({ page }) => {
    await watchApi(page);
    const held = await holdWorkers(page, { [which]: 25_000 });
    await page.clock.install();
    await open(page);
    await rateFirst(page, HARD);
    await expect(seen(page, other)).toHaveText(answers[other], { timeout: 15_000 });
    await page.clock.fastForward(18_000);
    await expect(number(page, which)).toHaveText('Working it out…');
    await page.clock.fastForward(2_500);
    await notWorkedOut(page, which);
    const mine = async () => (await held.workers()).filter((w) => w.which === which);
    expect((await mine()).map((w) => [w.ended, w.told])).toEqual([[true, false]]);
    await page.clock.fastForward(6_000);
    await expect.poll(async () => (await mine()).map((w) => w.told)).toEqual([true]);
    await expect(seen(page, which)).toHaveText('—');
    // the page can still be used, and another try gives the number
    await held.set({});
    await tryAgain(page, which).click();
    await expect(seen(page, which)).toHaveText(answers[which], { timeout: 15_000 });
  });
}

test('3000+: the figure behind it is nowhere on the page nor in its picture until it is asked for, and asking keeps the keyboard’s place', async ({ page }) => {
  test.setTimeout(60_000);
  await watchApi(page);
  const { own } = ratingsOf(INKALA);
  expect(own).toBeGreaterThan(3000);
  for (const lang of ['en', 'nb'] as const) {
    await open(page, lang);
    await rate(page, INKALA, lang);
    expect((await shownOf(page)).own).toEqual(['3000+', say(lang, 'sudokUI {score}', { score: say(lang, '{n} or more', { n: 3000 }) })]);
    await expect(part(page, 'own')).toContainText(say(lang, 'Experimental score. Few puzzles this hard have human timing data.'));
    await expect(part(page, 'own').locator('.rated-work')).toHaveCount(0);
    expect(await result(page).innerHTML()).not.toContain(String(own));
    // its picture says no more than the page does
    const file = await save(page, 'own', lang);
    expect(file.suggestedFilename()).toBe('sudokui-rating-3000-plus-v1.0.png');
    const png = await pixels(file);
    expect(Buffer.compare(png.data, (await drawn(page, scalePicture(SCALES.sudokui, 3000, say(lang, 'sudokUI {score}', { score: '3000+' }), true))).data)).toBe(0);
    // asked for, from the keyboard
    const show = part(page, 'own').getByRole('button', { name: say(lang, 'Show the experimental score') });
    await show.focus();
    await page.keyboard.press('Enter');
    const about = say(lang, 'about {n}', { n: own });
    expect((await shownOf(page)).own).toEqual([`~${own}`, say(lang, 'sudokUI {score}', { score: about })]);
    await expect(number(page, 'own')).toBeFocused();
    await expect(show).toHaveCount(0);
    await expect(part(page, 'own').locator('.rated-work dd')).toHaveText(ratingsOf(INKALA).shares.map((n) => say(lang, '{p}%', { p: n })));
    // the picture stays at 3000+, for the experimental score is for the one who asked
    expect((await save(page, 'own', lang)).suggestedFilename()).toBe('sudokui-rating-3000-plus-v1.0.png');
    // the next rating of the puzzle starts at 3000+ again
    await rateButton(page, lang).click();
    await expect(seen(page, 'own')).toHaveText('3000+', { timeout: 15_000 });
    expect(await result(page).innerHTML()).not.toContain(String(own));
  }
});

test('a grid with every cell filled: nothing to rate, said as such, no picture of ours or of SE’s, and HoDoKu’s Easy 0', async ({ page }) => {
  const { lines } = await watchApi(page);
  await open(page);
  await rate(page, FILLED);
  await expect(seen(page, 'own')).toHaveText('—');
  await expect(heard(page, 'own')).toHaveText('sudokUI no number');
  await expect(part(page, 'own')).toContainText('Every cell is filled, so there is nothing to rate.');
  await expect(heard(page, 'se')).toHaveText('SE no number');
  for (const which of ['own', 'se'] as const) {
    // no attempt failed: nothing to try again, and nothing to save
    await expect(part(page, which).getByRole('button')).toHaveCount(0);
    await expect(part(page, which).locator('.rated-scale')).toHaveCount(0);
  }
  await expect(figure(page)).toHaveText('Easy · HoDoKu 0');
  expect((await save(page, 'hodoku')).suggestedFilename()).toBe('hodoku-rating-easy-0.png');
  await expect(revealCrux(page)).toHaveCount(0);
  await expect(copyText(page)).not.toHaveAttribute('aria-disabled');
  // nor is it a puzzle to play
  await expect(page.locator('#rate-result .rated-play')).toHaveCount(0);
  await expect.poll(() => lines).toEqual([pageLine('Easy'), savedLine('Easy')]);
});

test('a puzzle beyond our rating says so and gives no number, and the other two still give theirs', async ({ page }) => {
  // (HoDoKu's rater, ours and the SE rating's own limit take some seconds each over this one)
  test.setTimeout(90_000);
  await watchApi(page);
  await open(page);
  await box(page).fill(LOKI);
  await rateButton(page).click();
  await expect(figure(page)).toHaveText(/^Extreme · HoDoKu \d{5}$/, { timeout: 40_000 });
  await settled(page);
  await expect(seen(page, 'own')).toHaveText('—');
  await expect(heard(page, 'own')).toHaveText('sudokUI no number');
  await expect(part(page, 'own')).toContainText('Beyond this rating: the puzzle has one solution, but this version cannot tell how a person would get there.');
  // an answer, not a failure
  await expect(tryAgain(page, 'own')).toHaveCount(0);
  await expect(part(page, 'own').getByRole('button')).toHaveCount(0);
  // stopped before its end, the SE rating is what it is at the least
  await expect(seen(page, 'se')).toHaveText(/^at least \d+\.\d$/);
  await expect(heard(page, 'se')).toHaveText(/^SE at least \d+\.\d$/);
  await save(page, 'se');
  await save(page, 'hodoku');
});

test('nothing of the puzzle leaves the device, whatever is pressed: only the counts the privacy page names', async ({ page, context }) => {
  test.setTimeout(60_000);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const { lines } = await watchApi(page);
  const requests: { url: string; body: string; method: string }[] = [];
  page.on('request', (r) => requests.push({ url: r.url(), body: r.postData() ?? '', method: r.method() }));
  await open(page);
  await rate(page, INKALA);
  for (const which of PARTS) await save(page, which);
  await part(page, 'own').getByRole('button', { name: 'Show the experimental score' }).click();
  await revealCrux(page).click();
  // (a press meant, not the second half of a double click on Reveal, which the page takes no notice of)
  await page.waitForTimeout(SETTLE_MS);
  await tick(page).uncheck();
  await copyText(page).click();
  await page.waitForTimeout(1500);
  // one line for the rating shown, one for each picture saved; the SE rating, ours, the copied text and the crux send none
  expect(lines).toEqual([pageLine('Extreme'), savedLine('Extreme'), savedLine('Extreme'), savedLine('Extreme')]);
  // everything else is this site's own files, asked for by address alone
  const here = new URL(page.url()).origin;
  const { own, se, hodoku } = ratingsOf(INKALA);
  for (const { url, body, method } of requests) {
    if (/^(blob|data):/.test(url)) continue;
    expect(new URL(url).origin, url).toBe(here);
    const api = new URL(url).pathname.startsWith('/api/');
    if (!api) expect([method, body], url).toEqual(['GET', '']);
    else expect(new URL(url).pathname).toBe('/api/t');
    for (const told of [INKALA, INKALA.replace(/\./g, '0'), INKALA.slice(0, 20), String(own), String(hodoku), se.toFixed(1), '3000']) {
      if (api) expect(body, url).not.toContain(told);
      if (told.length > 5) expect(decodeURIComponent(url)).not.toContain(told);
    }
  }
  expect(requests.filter((r) => new URL(r.url).pathname === '/api/t').length).toBeGreaterThan(0);
  // nor is the puzzle kept on the device
  expect(await page.evaluate(() => JSON.stringify(localStorage) + JSON.stringify(sessionStorage) + document.cookie)).not.toContain(INKALA.slice(0, 20));
});

test('editing a daily link whose position has no unique solution clears its fallback Play link', async ({ page }) => {
  await watchApi(page);
  await open(page);
  const empty = Array.from({ length: 81 }, () => ({ given: false, value: 0, corner: 0, center: 0, excluded: 0, colors: [] }));
  const link = `/daily/2026-12-09#s=${encodePosition(empty, false)}`;
  for (const edit of [HARD, '']) {
    await box(page).fill(`https://sudokui.app${link}`);
    await rateButton(page).click();
    await expect(playLink(page)).toHaveAttribute('href', link);
    await box(page).fill(edit);
    await expect(result(page)).toBeHidden();
    await expect(playLink(page)).toHaveCount(0);
    await expect(said(page)).toBeEmpty();
  }
});

for (const action of ['Reveal', 'Save'] as const) {
  test(`the first answer moves ${action} under an article link: a tap meant for that link does nothing`, async ({ page }) => {
    await watchApi(page);
    await holdWorkers(page, { own: 'never', se: 'never' });
    await page.setViewportSize({ width: 390, height: 844 });
    const control = action === 'Reveal' ? revealCrux(page, 'nb') : saveLink(page, 'nb');
    // Find where the button lands with these fonts. A taller paste box puts
    // the article link there while the engine is still working.
    await open(page, 'nb');
    await rateFirst(page, HARD, 'nb');
    const point = await control.evaluate((button) => {
      const r = button.getBoundingClientRect();
      return { x: Math.round(r.left + 30), y: Math.round(r.top + r.height / 2) };
    });
    let release!: () => void;
    const gate = new Promise<void>((resolve) => { release = resolve; });
    await page.route(/\/assets\/worker-[\w-]+\.js/, async (route) => { await gate; await route.continue(); });
    await open(page, 'nb');
    await box(page).fill(HARD);
    await rateButton(page, 'nb').click();
    await expect(result(page).locator('.rated-wait')).toBeVisible();
    const aimed = await box(page).evaluate((box, { x, y }) => {
      const link = document.querySelector('.method-links a')!;
      const row = link.getClientRects()[0];
      box.style.height = `${box.getBoundingClientRect().height + y - (row.top + row.bottom) / 2}px`;
      return document.elementFromPoint(x, y) === link;
    }, point);
    expect(aimed).toBe(true);
    const arrived = result(page).evaluate((area) => new Promise<number>((done) => {
      const watch = new MutationObserver(() => {
        if (!area.querySelector('.rated-line')) return;
        watch.disconnect();
        done(performance.timeOrigin + performance.now());
      });
      watch.observe(area, { childList: true });
    }));
    await page.waitForTimeout(SETTLE_MS);
    release();
    const at = await arrived;
    await pictureMade(page);
    expect(await control.evaluate((button, { x, y }) => document.elementFromPoint(x, y) === button, point)).toBe(true);
    // PNG encoding can take longer than the tap window. Deliver the two
    // presses with their original input times, as on a busy device.
    const cdp = await page.context().newCDPSession(page);
    const press = async (ms: number) => {
      const args = { ...point, button: 'left' as const, clickCount: 1 };
      await cdp.send('Input.dispatchMouseEvent', { ...args, type: 'mousePressed', timestamp: (at + ms - 10) / 1000 });
      await cdp.send('Input.dispatchMouseEvent', { ...args, type: 'mouseReleased', timestamp: (at + ms) / 1000 });
    };
    await press(70);
    expect(await control.isVisible()).toBe(true);
    await press(SETTLE_MS + 100);
    await expect(control).toBeHidden();
  });
}

for (const { width, height } of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 900, height: 900 }]) {
  test(`at ${width} by ${height}, HoDoKu’s rating and what is pressed under it stay where they are while the other two come`, async ({ page }) => {
    await watchApi(page);
    const held = await holdWorkers(page, { own: 700, se: 700 });
    await page.setViewportSize({ width, height });
    await open(page);
    await rateFirst(page, HARD);
    // where on the page, however it is scrolled
    const at = () =>
      page.evaluate(() => ['.rated-line', '.rated-reveal', '.rated-play'].map((what) => document.querySelector(`#rate-result ${what}`)!.getBoundingClientRect().top + scrollY));
    const first = await at();
    expect((await held.workers()).map((w) => [w.which, w.told]).sort()).toEqual([['own', false], ['se', false]]);
    await settled(page);
    const after = await at();
    after.forEach((y, i) => expect(Math.abs(y - first[i])).toBeLessThan(2));
  });
}

for (const width of [390, 240, 160]) test(`in every language the room kept is the room needed, where a name takes two lines too, ${width} px wide`, async ({ page }) => {
  test.setTimeout(60_000);
  await watchApi(page);
  await holdWorkers(page, { own: 700, se: 700 });
  await page.setViewportSize({ width, height: 844 });
  for (const lang of LANGS) {
    await open(page, lang);
    await rateFirst(page, HARD, lang);
    const at = () => page.evaluate(() => document.querySelector('#rate-result .rated-line')!.getBoundingClientRect().top + scrollY);
    const first = await at();
    await settled(page);
    expect(Math.abs((await at()) - first), lang).toBeLessThan(2);
  }
});

// (all of it on the screen, and Copy at the screen's foot, from where it is pushed out of sight)
for (const height of [1500, 844]) test(`an answer that needs more room than was kept moves the buttons: a tap aimed at Copy does not press Play, which slid in under it; one on a button where it now stands works at once (${height} px high)`, async ({ page }) => {
  await watchApi(page);
  await holdWorkers(page, { own: 700, se: 'never' });
  await page.setViewportSize({ width: 390, height });
  await open(page, 'nb');
  await box(page).fill(WAPO);
  // from Rate on it all happens in the page, so that no answer comes before it is waited for.
  // The experimental score has a line that says so, which no room was kept for
  const taps = await page.evaluate(async (words) => {
    const until = (there: () => unknown) =>
      new Promise<void>((done) => {
        const look = () => there() && (watch.disconnect(), done());
        const watch = new MutationObserver(look);
        watch.observe(document.querySelector('#rate-result')!, { childList: true, subtree: true, attributes: true });
        look();
      });
    document.querySelector<HTMLElement>('#rate button[type=submit]')!.click();
    await until(() => document.querySelector('.rated-play'));
    const own = document.querySelector('.rated-own .rated-figure')!;
    const play = document.querySelector<HTMLElement>('.rated-play')!;
    const middle = (e: Element) => {
      const { left, right, top, bottom } = e.getBoundingClientRect();
      return { clientX: (left + right) / 2, clientY: (top + bottom) / 2 };
    };
    const at = (e: Element) => e.getBoundingClientRect().top;
    const copy = [...document.querySelectorAll('#rate-result button')].find((b) => b.textContent!.replace(/\u00ad/g, '') === words)!;
    if (copy.getBoundingClientRect().bottom > innerHeight - 6) scrollBy(0, copy.getBoundingClientRect().bottom - innerHeight + 6);
    const aimed = middle(copy);
    const before = at(play);
    await until(() => !own.querySelector('.waits'));
    const moved = at(play) - before;
    const met = document.elementFromPoint(aimed.clientX, aimed.clientY)?.closest('a, button') === play;
    // whether the press reached the link: it is stopped here, so that the page stays
    let reached = false;
    play.addEventListener('click', (e) => (e.preventDefault(), (reached = true)));
    const press = (where: { clientX: number; clientY: number }, detail = 1) => {
      reached = false;
      play.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail, ...where }));
      return reached;
    };
    const slidIn = press(aimed);
    const key = press({ clientX: 0, clientY: 0 }, 0);
    const meant = press({ ...middle(play), clientY: at(play) + 4 });
    await new Promise((r) => setTimeout(r, 700));
    return { moved, met, slidIn, key, meant, later: press(aimed) };
  }, say('nb', 'Copy the ratings as text'));
  expect(taps.moved).toBeGreaterThan(10);
  expect(taps).toMatchObject({ met: true, slidIn: false, key: true, meant: true, later: true });
});

test('a link under the result moves too: a tap aimed at it does not press Play, which slid in there; and a press after the result is gone fails at nothing', async ({ page }) => {
  await watchApi(page);
  await holdWorkers(page, { own: 700, se: 'never' });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  await rateFirst(page, WAPO);
  const tap = await page.evaluate(() => new Promise<{ aimed: string; met: string; reached: boolean }>((done) => {
    const own = document.querySelector('.rated-own')!;
    const play = document.querySelector<HTMLElement>('.rated-play')!;
    const foot = play.getBoundingClientRect().bottom;
    // the first link under the result, and the screen scrolled so that it is on it
    const link = [...document.querySelectorAll<HTMLElement>('main a')].find((a) => a.getBoundingClientRect().top >= foot)!;
    scrollBy(0, Math.max(0, link.getBoundingClientRect().bottom - innerHeight + 10));
    const at = link.getClientRects()[0];
    const [x, y] = [Math.min(at.right, play.getBoundingClientRect().right) - 4, at.top + 4];
    const watch = new MutationObserver(() => {
      if (own.querySelector('.waits')) return;
      watch.disconnect();
      setTimeout(() => {
        const there = document.elementFromPoint(x, y)!;
        let reached = false;
        // (stopped here, so that the page stays)
        there.addEventListener('click', (e) => (e.preventDefault(), (reached = true)), { once: true });
        there.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX: x, clientY: y }));
        done({ aimed: link.textContent!, met: there.closest('a, button')?.className ?? '', reached });
        // the result is emptied, and the page pressed at once
        const box = document.querySelector<HTMLTextAreaElement>('#puzzle')!;
        box.value = '';
        box.dispatchEvent(new Event('input', { bubbles: true }));
        document.querySelector('h1')!.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1, clientX: x, clientY: y }));
      }, 60);
    });
    watch.observe(own, { childList: true, subtree: true, attributes: true, characterData: true });
  }));
  expect(tap.met, tap.aimed).toContain('rated-play');
  expect(tap.reached).toBe(false);
  expect(errors).toEqual([]);
});

test('just after an answer moved the buttons, whoever has scrolled since presses what they see, however they scrolled', async ({ page }) => {
  await watchApi(page);
  await holdWorkers(page, { own: 700, se: 'never' });
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  await rateFirst(page, WAPO);
  const presses = await revealCrux(page).evaluate((reveal) => new Promise<{ made: number; got: number }>((done) => {
    const own = document.querySelector('.rated-part')!;
    const presses = { made: 0, got: 0 };
    // counted as it arrives, and gone no further: the crux stays hidden
    reveal.addEventListener('click', (e) => {
      presses.got++;
      e.stopImmediatePropagation();
    }, true);
    const watch = new MutationObserver(() => {
      if (own.querySelector('.waits')) return;
      watch.disconnect();
      // (the shift is noted after the figure has changed)
      setTimeout(() => {
        const from = scrollY;
        for (let by = -240; by <= 240; by += 20) {
          if (!by) continue;
          scrollTo(0, from + by);
          const at = reveal.getBoundingClientRect();
          const x = at.left + at.width / 2;
          const y = at.top + at.height / 2;
          const there = document.elementFromPoint(x, y);
          if (scrollY === from || !there || !reveal.contains(there)) continue;
          presses.made++;
          there.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1, clientX: x, clientY: y }));
        }
        done(presses);
      }, 60);
    });
    watch.observe(own, { childList: true, subtree: true, attributes: true, characterData: true });
  }));
  expect(presses.made).toBeGreaterThan(8);
  expect(presses.got).toBe(presses.made);
});

test('just after an answer moved the buttons, a press on the tick’s words turns the tick', async ({ page }) => {
  await watchApi(page);
  await holdWorkers(page, { own: 700, se: 'never' });
  await page.setViewportSize({ width: 1280, height: 1500 });
  await open(page);
  await rateFirst(page, WAPO);
  // (a real press, whose second click, on the tick itself, the browser makes)
  await settledOwn(page);
  const words = (await result(page).locator('.rated-site span').boundingBox())!;
  await page.mouse.click(words.x + words.width / 2, words.y + 4);
  await expect(tick(page)).not.toBeChecked({ timeout: 300 });
});

// Until 25 December 2026 a rating that needed less room than an ordinary one
// pulled the buttons up as it came, and a finger on its way to Save or
// Reveal the crux met Play this puzzle, which leaves the page.
for (const [what, puzzle] of [['beyond our rating', LOKI], ['3000+', INKALA], ['full', FILLED]] as const) {
  test(`nothing under it moves up when a puzzle ${what} gets its answers, on a phone and on a wide screen`, async ({ page }) => {
    await watchApi(page);
    await holdWorkers(page, { own: 700, se: 700 });
    for (const width of [390, 900]) {
      await page.setViewportSize({ width, height: 844 });
      await open(page);
      await rateFirst(page, puzzle);
      // (a full grid has no Play this puzzle: its copy button stands first in that row)
      const at = () => page.evaluate(() => ['.rated-line', '.rated-play, .rated-more button'].map((what) => document.querySelector(`#rate-result ${what}`)!.getBoundingClientRect().top + scrollY));
      const first = await at();
      await settled(page);
      (await at()).forEach((y, i) => expect(y - first[i], `${width}`).toBeGreaterThan(-2));
      // another width needs other room: none is kept from before
      await page.setViewportSize({ width: width - 30, height: 844 });
      await expect.poll(() => part(page, 'own').evaluate((e) => (e as HTMLElement).style.minHeight)).toBe('');
    }
  });
}

test('Rate pressed again for a puzzle under way asks nothing new, and another puzzle ends the work instead of standing in line behind it', async ({ page }) => {
  await watchApi(page);
  await page.addInitScript(() => {
    const log: string[] = ((window as any).__engine = []);
    window.Worker = new Proxy(window.Worker, {
      construct(Real, args: [string | URL, WorkerOptions?]) {
        const real = new Real(...args);
        if (!/\/worker-/.test(String(args[0]))) return real;
        const post = real.postMessage.bind(real);
        const end = real.terminate.bind(real);
        real.postMessage = (message: any) => (log.push(`asked ${message.puzzle}`), post(message));
        real.terminate = () => (log.push('ended'), end());
        return real;
      }
    });
  });
  const engine = () => page.evaluate(() => (window as any).__engine as string[]);
  await open(page);
  await box(page).fill(ESCARGOT);
  await rateButton(page).click();
  await expect.poll(engine).toEqual([`asked ${ESCARGOT}`]);
  await rateButton(page).click({ delay: 20 });
  await rateButton(page).click({ delay: 20 });
  expect(await engine()).toEqual([`asked ${ESCARGOT}`]);
  await rate(page, EASY);
  expect(await engine()).toEqual([`asked ${ESCARGOT}`, 'ended', `asked ${EASY}`]);
  await expect(figure(page)).toHaveText(line('en', 'Easy', 196));
});

test.describe('the copy', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

  for (const reason of ['missing', 'denied']) {
    test(`a ${reason} clipboard leaves the complete text selected for manual copying`, async ({ page }) => {
      await watchApi(page);
      await page.setViewportSize({ width: 320, height: 568 });
      await open(page, 'nb');
      await rate(page, HARD, 'nb');
      await page.evaluate((reason) => {
        Object.defineProperty(navigator, 'clipboard', {
          configurable: true,
          value: reason === 'missing' ? undefined : { writeText: () => Promise.reject(new DOMException('Denied', 'NotAllowedError')) }
        });
      }, reason);
      await copyText(page, 'nb').click();
      const field = result(page).getByRole('textbox', { name: say('nb', 'Copy the ratings as text') });
      await expect(field).toBeFocused();
      const text = await field.inputValue();
      expect(text).toContain(HARD);
      expect(text).toContain('SE 4,5');
      expect(await field.evaluate((area) => {
        const box = area as HTMLTextAreaElement;
        return box.readOnly && box.selectionStart === 0 && box.selectionEnd === box.value.length;
      })).toBe(true);
      await expect(box(page)).toHaveValue(HARD);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
      if (reason === 'missing') await box(page).fill('');
      else {
        await page.evaluate(() => Reflect.deleteProperty(navigator, 'clipboard'));
        await result(page).getByRole('button', { name: say('nb', 'Try again') }).click();
        await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(text);
      }
      await expect(field).toHaveCount(0);
    });
  }

  test('retrying a rating clears the old Copied message and ignores a late clipboard answer', async ({ page }) => {
    await watchApi(page);
    await page.route(/seRatingWorker.*\.js/, (route) => route.abort());
    await open(page);
    await rate(page, HARD);
    await copyText(page).click();
    await expect(result(page).getByRole('button', { name: '✓ Copied' })).toBeVisible();
    const label = await tryAgain(page, 'se').evaluate((again) => {
      (again as HTMLElement).click();
      return document.querySelector('.rated-more button')!.textContent;
    });
    expect(label).toBe('Copy the ratings as text');
    await expect(tryAgain(page, 'se')).toBeVisible();
    await page.unroute(/seRatingWorker.*\.js/);
    await page.evaluate(() => {
      const pending = new Promise<void>((resolve) => window.addEventListener('finish-copy', () => resolve(), { once: true }));
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => pending } });
    });
    await copyText(page).click();
    await tryAgain(page, 'se').click();
    await expect(seen(page, 'se')).toHaveText('4.5');
    await page.evaluate(() => window.dispatchEvent(new Event('finish-copy')));
    expect(await copyText(page).isVisible()).toBe(true);
  });

  test('“✓ Copied” moves nothing beside the button, as “✓ Saved” moves nothing', async ({ page }) => {
    await watchApi(page);
    await page.setViewportSize({ width: 900, height: 900 });
    await open(page);
    await rate(page, HARD);
    await copyText(page).scrollIntoViewIfNeeded();
    const before = await tick(page).boundingBox();
    await copyText(page).click();
    await expect(result(page).getByRole('button', { name: '✓ Copied' })).toBeVisible();
    expect(await tick(page).boundingBox()).toEqual(before);
  });

  test('waits again while a rating is tried again', async ({ page }) => {
    await watchApi(page);
    let broken = true;
    await page.route(/seRatingWorker.*\.js/, (route) => (broken ? route.abort() : route.continue()));
    const held = await holdWorkers(page, {});
    await open(page);
    await rate(page, HARD);
    await expect(seen(page, 'se')).toHaveText('—');
    broken = false;
    await held.set({ se: 'never' });
    await tryAgain(page, 'se').click();
    await expect(number(page, 'se')).toHaveText('Working it out…');
    await expect(copyText(page)).toHaveAttribute('aria-disabled', 'true', { timeout: 1_000 });
  });
});

/** what stands past the column's edge at each width, a word cut inside itself, or words too faint to read */
async function misfits(page: Page, state: string): Promise<string[]> {
  const found: string[] = [];
  for (const width of [160, 320, 390, 900]) {
    await page.setViewportSize({ width, height: 900 });
    const fit = await fitOf(page);
    found.push(...[...fit.outside, ...fit.broken, ...fit.small, ...(fit.sideways ? ['sideways'] : [])].map((e) => `${state}, ${width} px: ${e}`));
  }
  for (const colorScheme of ['dark', 'light'] as const) {
    await page.emulateMedia({ colorScheme });
    const { words } = await inksOf(page, '#rate-result');
    found.push(...words.filter((w) => w.contrast < 4.5).map((w) => `${state}, ${colorScheme}: ${w.what} ${w.contrast.toFixed(2)}`));
  }
  return found;
}

for (const lang of LANGS) {
  test(`${lang}: what else the three can show fits at 160, 320, 390 and 900 px, light and dark: working it out, failed, 3000+`, async ({ page }) => {
    test.setTimeout(90_000);
    await watchApi(page);
    const held = await holdWorkers(page, { own: 'never', se: 'never' });
    await page.emulateMedia({ colorScheme: 'light' });
    await open(page, lang);
    await rateFirst(page, INKALA, lang);
    await expect(number(page, 'own').locator('.waits')).toBeVisible();
    expect(await misfits(page, 'working it out')).toEqual([]);
    await page.route(/(own|se)RatingWorker.*\.js/, (route) => route.abort());
    await rateButton(page, lang).click();
    await expect(tryAgain(page, 'own', lang)).toBeVisible({ timeout: 15_000 });
    await expect(tryAgain(page, 'se', lang)).toBeVisible({ timeout: 15_000 });
    expect(await misfits(page, 'failed')).toEqual([]);
    await page.unroute(/(own|se)RatingWorker.*\.js/);
    await held.set({});
    await tryAgain(page, 'own', lang).click();
    await tryAgain(page, 'se', lang).click();
    await expect(seen(page, 'own')).toHaveText('3000+', { timeout: 15_000 });
    await pictureMade(page, 'se');
    expect(await misfits(page, '3000+')).toEqual([]);
  });

  test(`${lang}: the experimental score, asked for, fits at 160, 320, 390 and 900 px, light and dark`, async ({ page }) => {
    await watchApi(page);
    await page.emulateMedia({ colorScheme: 'light' });
    await open(page, lang);
    await rate(page, INKALA, lang);
    await part(page, 'own').getByRole('button', { name: say(lang, 'Show the experimental score') }).click();
    await expect(part(page, 'own').locator('.rated-work')).toBeVisible();
    expect(await misfits(page, 'the experimental score')).toEqual([]);
  });
}
