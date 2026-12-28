/**
 * The New game menu in a real browser on the production build
 * (src/ui/Dialogs.tsx, NewGameDialog; the owner, December 2026: "Can this
 * get a natural facelift that is easier to read?", and "Make sure things
 * are beautiful on all main phones"). What its parts hold is
 * tests/newGameMenu.test.ts; here, how it is drawn and pressed:
 *
 * - Today through the season, on the days it turns: the daily and the
 *   calendar side by side from 1 November to 31 December, the daily and the
 *   S collection for the rest of the year, a button with its drawing at both
 *   widths; each card as high as its words and no higher (the owner,
 *   December 2026: "make the buttons a little less tall, and it is OK for
 *   some of the text to go over the icon underneath"), its drawing a
 *   watermark far larger than the words, bleeding off the lower right
 *   corner, the day's number standing on the card's lower edge and on no
 *   line of the words, or whole beside the words where the card is a wide
 *   one;
 * - on every main phone and a laptop: nothing past the dialog's edge, no
 *   sideways scroll, a finger's room on every control, and the first view
 *   showing Today and the start of the levels; the same on a 320 px phone
 *   and on one zoomed to 200% (160 px), in each language; every level's
 *   tag beside its name, or under it where a row is crowded; a tile no
 *   higher than its name needs; one left and one right edge for all;
 * - the words over the two drawings at 4.5:1 or better, in every look and
 *   for every drawing of the round, and the drawing under them a texture
 *   and no more, on every main phone's width in three languages;
 * - the keyboard's order from top to bottom, the parts as headings;
 * - Surprise me's game keeping its level secret by a mark of its own, a
 *   reload keeping it, Settings showing the switch on and revealing it,
 *   and the menu the hidden level opens saying how to see it; Surprise
 *   me's own line, one short one, under the list with the list's note;
 * - the level in the top bar opening the menu, the rating beside it its
 *   explanation as before;
 * - the four ways in to a puzzle of one's own, three without a camera.
 */
import { test, expect, Page, Locator } from '@playwright/test';
import { PNG } from 'pngjs';
import { gameOnBoard } from './ready';

test.use({ serviceWorkers: 'block' });

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const NEW = { en: 'New game', nb: 'Nytt spill', es: 'Nueva partida' };
type Lang = keyof typeof NEW;

/** the player's local noon of a day: no time zone moves the date */
const noon = (date: string) => {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
};

/** the app on a day, an Easy game on the board, with these settings stored (the look chosen, so the season does not choose it) */
async function openApp(page: Page, { date = '2026-12-15', lang = 'en' as Lang, settings = {} as Record<string, unknown> } = {}) {
  await page.addInitScript((state) => {
    localStorage.setItem('sudokui-welcomed', '1');
    // once: a reload keeps what the test changed since
    if (!localStorage.getItem('sudokui-settings-v1')) localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state, version: 2 }));
  }, { lang, theme: 'dark', themePicked: true, ...settings });
  await page.clock.install({ time: noon(date) });
  await page.goto(`${lang === 'en' ? '/' : `/${lang}/`}#p=${EASY}`);
  await gameOnBoard(page);
}

/** the menu, opened from the menu row */
async function openMenu(page: Page, lang: Lang = 'en') {
  await page.locator('.menu-row button').first().click();
  const dialog = page.getByRole('dialog', { name: NEW[lang] });
  await expect(dialog).toBeVisible();
  return dialog;
}

/** the game and the settings as they were saved */
const saved = (page: Page) =>
  page.evaluate(() => {
    const game = JSON.parse(localStorage.getItem('sudokui-game-v1') ?? '{}').state ?? {};
    const settings = JSON.parse(localStorage.getItem('sudokui-settings-v1') ?? '{}').state ?? {};
    return {
      puzzle: (game.info?.puzzle ?? null) as string | null,
      level: (game.info?.level ?? null) as string | null,
      secret: game.info?.secret as boolean | undefined,
      hideRating: !!settings.hideRating
    };
  });

/** what of the dialog reaches past its edge or scrolls it sideways: nothing, where it fits */
const overflow = (dialog: Locator) =>
  dialog.evaluate((d) => {
    const out: string[] = [];
    const box = d.getBoundingClientRect();
    const style = getComputedStyle(d);
    const left = box.left + parseFloat(style.borderLeftWidth);
    const right = box.right - parseFloat(style.borderRightWidth);
    if (d.scrollWidth > d.clientWidth) out.push(`the dialog scrolls sideways: ${d.scrollWidth} > ${d.clientWidth}`);
    if (document.documentElement.scrollWidth > innerWidth) out.push(`the page scrolls sideways: ${document.documentElement.scrollWidth} > ${innerWidth}`);
    if (box.left < 0 || box.right > innerWidth) out.push(`the dialog leaves the screen: ${box.left} to ${box.right}`);
    // every control and every word of it (a drawing is cut by its button, on purpose)
    for (const el of d.querySelectorAll<HTMLElement>('button, h3, h4, p, strong, span, li, input, video')) {
      if (el.closest('svg') || el.hidden || el.closest('[hidden]')) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      if (r.left < left - 0.5 || r.right > right + 0.5) out.push(`${el.className || el.tagName} "${(el.textContent ?? '').trim().slice(0, 24)}": ${r.left.toFixed(1)} to ${r.right.toFixed(1)} of ${left} to ${right}`);
    }
    // and no word runs out of its own button
    for (const btn of d.querySelectorAll<HTMLElement>('button')) {
      const b = btn.getBoundingClientRect();
      const walk = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        if (!n.textContent?.trim() || n.parentElement?.closest('svg')) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const r of range.getClientRects()) {
          if (r.left < b.left - 0.5 || r.right > b.right + 0.5 || r.top < b.top - 0.5 || r.bottom > b.bottom + 0.5) out.push(`"${n.textContent.trim().slice(0, 24)}" out of its button`);
        }
      }
    }
    return out;
  });

/** each button of the dialog with its box, in the order of the page */
const buttons = (dialog: Locator) =>
  dialog.evaluate((d) =>
    [...d.querySelectorAll<HTMLElement>('button')].map((b) => {
      const r = b.getBoundingClientRect();
      return { name: `${b.className.split(' ')[0]} ${(b.getAttribute('aria-label') ?? b.textContent ?? '').trim().slice(0, 20)}`, left: r.left, top: r.top, width: r.width, height: r.height };
    })
  );

/** each stop of the Tab key in the dialog with its box, in the order of the page: its buttons, and the fields of Aim for a rating (of its radio buttons the one chosen) */
const stops = (dialog: Locator) =>
  dialog.evaluate((d) =>
    [...d.querySelectorAll<HTMLElement>('button, input[type="range"], input[type="text"], input[type="radio"]:checked')].map((b) => {
      const r = b.getBoundingClientRect();
      return { name: `${b.className.split(' ')[0]} ${(b.getAttribute('aria-label') ?? b.textContent ?? '').trim().slice(0, 20)}`, left: r.left, top: r.top, width: r.width, height: r.height };
    })
  );

const box = async (l: Locator) => (await l.boundingBox())!;

/** a card's padding and its edge: what stands between its words and its border's outside */
const CARD_PAD = 12 + 1;
/** a card is never lower than this, the height of a wide card's drawing with room around it */
const CARD_MIN = 72;

/** Today's cards as they are drawn: each with its words and its drawing (the daily's calendar, the calendar's door) */
const cards = (dialog: Locator) =>
  dialog.locator('.today-card').evaluateAll((all) =>
    all.map((c) => {
      const r = (el: Element) => {
        const b = el.getBoundingClientRect();
        return { left: b.left, top: b.top, right: b.right, bottom: b.bottom, width: b.width, height: b.height };
      };
      const art = c.querySelector('.daily-art, .advent-door-art, .logo-puzzle-mark')!;
      const style = getComputedStyle(art);
      const line = c.querySelector('.today-text span')!;
      const name = c.querySelector('.today-text strong')!;
      // the day's number on the drawing (the calendar's door has none from 25 December), and the words' lines, one box each
      const day = art.querySelector('.art-day');
      const lines: ReturnType<typeof r>[] = [];
      const walk = document.createTreeWalker(c.querySelector('.today-text')!, NodeFilter.SHOW_TEXT);
      for (let n = walk.nextNode(); n; n = walk.nextNode()) {
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const b of range.getClientRects()) lines.push({ left: b.left, top: b.top, right: b.right, bottom: b.bottom, width: b.width, height: b.height });
      }
      return {
        card: r(c),
        words: r(c.querySelector('.today-text')!),
        art: r(art),
        day: day ? r(day) : null,
        lines,
        lineHeight: parseFloat(getComputedStyle(line).lineHeight),
        opacity: Number(style.opacity),
        mask: style.maskImage || style.webkitMaskImage || 'none',
        nameLines: Math.round(r(name).height / parseFloat(getComputedStyle(name).lineHeight)),
        lineLines: Math.round(r(line).height / parseFloat(getComputedStyle(line).lineHeight)),
        // a name and one line, and nothing else to read
        parts: [...c.querySelector('.today-text')!.children].map((e) => e.tagName)
      };
    })
  );

/**
 * The day's number on a narrow card's drawing can be no figure of the
 * words' sentence ("Christmas Eve 15"): it is two and a half lines high or
 * more, three times the words' own figures, and it stands on the card's
 * lower edge, a line lower than the words' last line stands: on no line's
 * band of theirs, and beside none of their words as one of them.
 */
function expectNoFigureOfTheSentence(c: Awaited<ReturnType<typeof cards>>[number]) {
  if (!c.day) return;
  const last = c.lines[c.lines.length - 1];
  expect(c.day.height, 'the number, in lines').toBeGreaterThanOrEqual(2.5 * c.lineHeight);
  expect(c.day.height / last.height, 'the number, to a line of the words').toBeGreaterThanOrEqual(2.5);
  expect(c.day.bottom, 'the number’s foot on the card’s lower edge').toBeGreaterThanOrEqual(c.card.bottom - 4);
  expect(c.day.bottom - last.bottom, 'the number stands lower than the last line').toBeGreaterThanOrEqual(c.lineHeight);
  expect(c.day.top, 'and begins over the last line’s foot').toBeLessThan(last.bottom);
}

/** the level rows as they are drawn: the name, the tag that says whose the level is, the range, the dot */
const levelRows = (dialog: Locator) =>
  dialog.locator('.level-row').evaluateAll((all) =>
    all.map((row) => {
      const r = (sel: string | null) => {
        const b = (sel ? row.querySelector(sel)! : row).getBoundingClientRect();
        return { left: b.left, top: b.top, right: b.right, bottom: b.bottom, width: b.width, height: b.height };
      };
      const tag = row.querySelector<HTMLElement>('.level-tag')!;
      const style = getComputedStyle(tag);
      return {
        level: (row as HTMLElement).dataset.level!,
        nested: row.classList.contains('nested'),
        row: r(null),
        dot: r('.level-dot'),
        name: r('.level-name strong'),
        tag: r('.level-tag'),
        range: r('.level-range'),
        line: r('.level-line'),
        word: tag.querySelector('[aria-hidden]')!.textContent,
        by: tag.dataset.by,
        shape: [style.borderRadius, style.borderTopWidth, style.borderTopColor, style.color, style.fontSize, style.fontWeight, style.paddingLeft, style.backgroundColor].join(' | ')
      };
    })
  );

test.describe('Today, through the season', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  for (const [date, offer, door] of [
    ['2026-10-31', null, null],
    ['2026-11-01', 'soon', 'soon'],
    ['2026-11-30', 'soon', 'soon'],
    ['2026-12-01', 'open', '1'],
    ['2026-12-24', 'open', '24'],
    ['2026-12-31', 'open', 'all'],
    ['2027-01-01', null, null]
  ] as const) {
    test(`${date}: ${offer ? `the daily and the calendar side by side, the calendar ${offer === 'soon' ? 'with its first door locked' : 'open'}` : 'the S collection beside the daily, with no duplicate row'}`, async ({ page }) => {
      await openApp(page, { date });
      const dialog = await openMenu(page);
      const today = dialog.getByRole('region', { name: 'Today' });
      const daily = today.getByRole('button', { name: /^Daily puzzle/ });
      const advent = today.getByRole('button', { name: /^Advent calendar/ });
      const row = await box(today.locator('.today-cards'));
      const d = await box(daily);
      // the daily's calendar wears the day
      const [, month, day] = date.split('-').map(Number);
      await expect(daily.locator('.daily-art .art-day')).toHaveText(String(day));
      await expect(daily.locator('.daily-art .art-band')).toHaveText(['', 'JAN', '', '', '', '', '', '', '', '', 'OCT', 'NOV', 'DEC'][month]);
      await expect(today.getByRole('button')).toHaveCount(2);
      const logos = dialog.getByRole('button', { name: 'sudokUI puzzles', exact: true });
      await expect(logos).toHaveCount(1);
      const a = await box(offer ? advent : logos);
      // side by side: one row, the same size, the daily first
      expect(Math.abs(a.y - d.y)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(a.height - d.height)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(a.width - d.width)).toBeLessThanOrEqual(0.5);
      expect(d.x + d.width).toBeLessThan(a.x);
      expect(Math.abs(a.x + a.width - (row.x + row.width))).toBeLessThanOrEqual(0.5);
      await expect(daily.locator('.today-text')).toHaveText('Daily puzzleThe same board for everyone today');
      if (offer) {
        await expect(advent.locator('.advent-door-art')).toHaveAttribute('data-door', door!);
        await expect(advent.locator('.today-text')).toHaveText(`Advent calendar${offer === 'soon' ? 'Its doors open on 1 December' : door === 'all' ? 'All 24 doors are open until 31 December' : 'A door a day until Christmas Eve'}`);
        expect((await box(logos)).y).toBeGreaterThan((await box(dialog.locator('.level-rows'))).y);
      } else {
        await expect(advent).toHaveCount(0);
        await expect(today.locator('.logo-toggle')).toHaveCount(1);
        await expect(logos).toHaveAccessibleDescription(/^250 puzzles\s+50 per level$/);
      }
      // a card is as high as the words of the higher of the two need and no higher: no band left empty under them for the drawing
      const pair = await cards(dialog);
      expect(pair).toHaveLength(2);
      const needed = Math.max(CARD_MIN, Math.max(pair[0].words.height, pair[1].words.height) + 2 * CARD_PAD);
      for (const c of pair) {
        expect(Math.abs(c.card.height - needed)).toBeLessThanOrEqual(1);
        expect(Math.abs(c.words.top - (c.card.top + CARD_PAD))).toBeLessThanOrEqual(0.5);
        expect(c.parts).toEqual(['STRONG', 'SPAN']);
        expect(c.nameLines).toBeLessThanOrEqual(2);
        expect(c.lineLines).toBeLessThanOrEqual(3);
        // the drawing is the card's background and no more: a watermark far larger than the words, bleeding off
        // the card's lower right corner, faint, and fainter the nearer it comes to where the lines begin
        if (!offer && c === pair[1]) {
          expect(c.opacity).toBeLessThanOrEqual(0.14);
          expect(c.mask).toContain('linear-gradient');
          continue;
        }
        expect(c.art.height).toBeGreaterThan(c.card.height);
        expect(c.art.right).toBeGreaterThan(c.card.right + 12);
        expect(c.art.bottom).toBeGreaterThan(c.card.bottom + 12);
        expect(c.art.left).toBeGreaterThan(c.card.left);
        expect(c.opacity).toBeLessThanOrEqual(0.26);
        expect(c.mask).toContain('linear-gradient');
        expectNoFigureOfTheSentence(c);
      }
      // the daily's calendar wears its number on every day; the calendar's door on its own day, and the locked first door its 1
      expect(pair[0].day).not.toBeNull();
      if (!offer) {
        const height = await dialog.evaluate(d => d.scrollHeight);
        await logos.tap();
        await expect(today.locator('.logo-level')).toHaveCount(5);
        const expanded = await box(today.locator('.logo-puzzles'));
        expect(Math.abs(expanded.width - row.width)).toBeLessThanOrEqual(1);
        await logos.tap();
        await expect(today.locator('.logo-level')).toHaveCount(0);
        expect(await dialog.evaluate(d => d.scrollHeight)).toBe(height);
        return;
      }
      expect(pair[1].day === null).toBe(door === 'all');
      // (the words stay readable over it: "the words over the drawings", below)
      // and it still opens the calendar, its doors locked in November
      await advent.click();
      const calendar = page.getByRole('dialog', { name: 'Advent calendar' });
      await expect(calendar).toBeVisible();
      await expect(calendar.locator('.advent-door')).toHaveCount(24);
      await expect(calendar.locator('.advent-door.locked')).toHaveCount(offer === 'soon' ? 24 : date === '2026-12-01' ? 23 : 0);
    });
  }

  test('the German Advent title fits between the card edges at phone widths', async ({ page }) => {
    await page.clock.setFixedTime(noon('2027-11-01'));
    await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
    await page.goto('/de/');
    await gameOnBoard(page);
    await page.locator('.menu-row button').first().click();
    const advent = page.getByRole('button', { name: /^Adventskalender / });
    await expect(advent).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    for (const width of [280, 340, 360, 375, 393, 1280]) {
      await page.setViewportSize({ width, height: 720 });
      expect(await advent.locator('strong').evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
    }
  });

  test('an open New menu follows the local year and season without leaving a second S entry', async ({ page }) => {
    await openApp(page, { date: '2027-10-31' });
    const dialog = await openMenu(page);
    const logos = dialog.locator('.logo-toggle');
    const compact = await dialog.evaluate(d => d.scrollHeight);
    for (const date of ['2027-11-01', '2027-12-31', '2028-01-01', '2028-11-01', '2029-01-01']) {
      const winter = !date.endsWith('-01-01');
      await page.clock.setSystemTime(noon(date));
      await page.evaluate(() => window.dispatchEvent(new Event('focus')));
      await expect(dialog.locator('.today-card.advent')).toHaveCount(winter ? 1 : 0);
      await expect(dialog.locator('.today-card.collection')).toHaveCount(winter ? 0 : 1);
      await expect(logos).toHaveCount(1);
      const height = await dialog.evaluate(d => d.scrollHeight);
      if (winter) expect(height).toBeGreaterThan(compact);
      else expect(height).toBe(compact);
      await logos.click();
      await expect(dialog.locator('.logo-level')).toHaveCount(5);
      await logos.click();
    }
  });

  test('on a laptop the daily and the S collection have room for their drawings', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openApp(page, { date: '2027-02-03' });
    const dialog = await openMenu(page);
    const daily = dialog.getByRole('button', { name: /^Daily puzzle/ });
    const d = await box(daily);
    const row = await box(dialog.locator('.today-cards'));
    const s = await box(dialog.locator('.today-card.collection'));
    expect(Math.abs(d.width - s.width)).toBeLessThanOrEqual(0.5);
    expect(Math.abs(s.x + s.width - row.x - row.width)).toBeLessThanOrEqual(0.5);
    const mark = await box(dialog.locator('.logo-puzzle-mark'));
    const label = await box(dialog.locator('.collection .today-text'));
    expect(label.x + label.width).toBeLessThanOrEqual(mark.x);
    expect(mark.x + mark.width).toBeLessThanOrEqual(s.x + s.width);
    const words = await box(daily.locator('.today-text'));
    const art = await box(daily.locator('.daily-art'));
    expect(words.x + words.width).toBeLessThanOrEqual(art.x);
    expect(art.x + art.width).toBeLessThanOrEqual(d.x + d.width);
    await expect(daily.locator('.daily-art')).toHaveAttribute('data-art', 'pad');
    // it starts the daily
    await daily.click();
    await expect(dialog).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1') ?? '{}').state?.info?.dailyKey)).toBe('2027-02-03');
  });
});

test.describe('the menu on the main phones', () => {
  for (const [width, height] of [
    [360, 640],
    [360, 800],
    [375, 667],
    [390, 844],
    [393, 852],
    [412, 915],
    [430, 932]
  ]) {
    test.describe(`${width}x${height}`, () => {
      test.use({ viewport: { width, height }, hasTouch: true, isMobile: true });

      for (const lang of ['en', 'nb', 'es'] as const) {
        test(`${lang}: nothing past the dialog’s edge, a finger’s room on every control, Today and the start of the levels in the first view`, async ({ page }) => {
          await openApp(page, { lang });
          const dialog = await openMenu(page, lang);
          expect(await overflow(dialog)).toEqual([]);
          const all = await buttons(dialog);
          // close, the two large buttons, Surprise me, seven levels, S collection, the aim's ⓘ, lower, higher and Find a puzzle, four tiles
          expect(all.map((b) => b.name.split(' ')[0])).toEqual([
            'close-btn',
            'today-card',
            'today-card',
            'surprise-btn',
            ...Array(7).fill('level-row'),
            'logo-toggle',
            'aim-info',
            'aim-step',
            'aim-step',
            'aim-find',
            ...Array(4).fill('own-tile')
          ]);
          for (const b of all) {
            expect(b.height, `${b.name}: height`).toBeGreaterThanOrEqual(44);
            expect(b.width, `${b.name}: width`).toBeGreaterThanOrEqual(44);
          }
          // Today's two buttons side by side, each as wide as before and less tall (140 px they were): as high as
          // the words of the higher need, a name and one short line, with no band left empty under them
          const [, daily, advent] = all;
          expect(Math.abs(daily.top - advent.top)).toBeLessThanOrEqual(0.5);
          expect(Math.abs(daily.height - advent.height)).toBeLessThanOrEqual(0.5);
          expect(daily.width).toBeGreaterThanOrEqual(140);
          expect(daily.height).toBeLessThan(140);
          const pair = await cards(dialog);
          expect(Math.abs(daily.height - Math.max(CARD_MIN, Math.max(pair[0].words.height, pair[1].words.height) + 2 * CARD_PAD))).toBeLessThanOrEqual(1);
          for (const c of pair) {
            expect(c.parts).toEqual(['STRONG', 'SPAN']);
            expect(c.nameLines).toBeLessThanOrEqual(2);
            expect(c.lineLines).toBeLessThanOrEqual(3);
          }
          // the first view: both of them whole, the heading of the levels, and the first level's name
          const seen = await dialog.evaluate((d) => {
            const view = d.getBoundingClientRect();
            const bottom = Math.min(view.bottom, innerHeight);
            const within = (sel: string) => {
              const r = d.querySelector(sel)!.getBoundingClientRect();
              return r.top >= view.top && r.bottom <= bottom;
            };
            return { scrolled: d.scrollTop, cards: within('.today-cards'), heading: within('.new-heading-row'), first: within('.level-row .level-name') };
          });
          expect(seen).toEqual({ scrolled: 0, cards: true, heading: true, first: true });
          // the tiles two by two
          const tiles = all.slice(-4);
          expect(Math.abs(tiles[0].top - tiles[1].top)).toBeLessThanOrEqual(0.5);
          expect(Math.abs(tiles[2].top - tiles[3].top)).toBeLessThanOrEqual(0.5);
          expect(tiles[2].top).toBeGreaterThan(tiles[0].top + tiles[0].height);
          // equal tiles: one width and one height, whatever each has to say
          for (const t of tiles) {
            expect(Math.abs(t.width - tiles[0].width), `${t.name}: width`).toBeLessThanOrEqual(0.5);
            expect(Math.abs(t.height - tiles[0].height), `${t.name}: height`).toBeLessThanOrEqual(0.5);
          }
          // a tile is its icon and, beside it, its name, both in the middle of its height: as high as the
          // longest name needs (a finger at the least) and no higher
          const inTiles = await dialog.locator('.own-tile').evaluateAll((all) =>
            all.map((t) => {
              const [icon, name, tile] = [t.querySelector('.own-icon')!, t.querySelector('strong')!, t].map((el) => el.getBoundingClientRect());
              // how far inside the tile's padding its name's words end, the nearer side (negative: past it)
              const range = document.createRange();
              range.selectNodeContents(t.querySelector('strong')!);
              const cs = getComputedStyle(t);
              const words = range.getBoundingClientRect();
              const spare = Math.min(words.left - (tile.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft)), tile.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight) - words.right);
              return { children: t.children.length, iconRight: icon.right, iconMid: icon.top + icon.height / 2, nameLeft: name.left, nameMid: name.top + name.height / 2, nameHeight: name.height, mid: tile.top + tile.height / 2, spare: Math.round(spare * 10) / 10 };
            })
          );
          for (const t of inTiles) {
            expect(t.children).toBe(2);
            // the name inside the tile's padding ("Escribirlo" ran 4 px into it on a 320 px phone)
            expect(t.spare).toBeGreaterThanOrEqual(-0.5);
            expect(t.iconRight).toBeLessThan(t.nameLeft);
            expect(Math.abs(t.iconMid - t.mid)).toBeLessThanOrEqual(0.75);
            expect(Math.abs(t.nameMid - t.mid)).toBeLessThanOrEqual(0.75);
          }
          expect(Math.abs(tiles[0].height - Math.max(48, Math.max(...inTiles.map((t) => t.nameHeight)) + 2 * (8 + 1)))).toBeLessThanOrEqual(1);
          // every level wears its tag, "HoDoKu" or "sudokUI", in one shape: beside its name where the row has the room,
          // under the name where it is crowded; the range stays on the name's line, clear of both, and the dot with it
          const rows = await levelRows(dialog);
          expect(rows.map((r) => [r.level, r.word, r.by])).toEqual([
            ['Easy', 'HoDoKu', 'HoDoKu'],
            ['Beginner', 'sudokUI', 'sudokUI'],
            ['Medium', 'HoDoKu', 'HoDoKu'],
            ['Hard', 'HoDoKu', 'HoDoKu'],
            ['Unfair', 'HoDoKu', 'HoDoKu'],
            ['Extreme', 'HoDoKu', 'HoDoKu'],
            ['Nightmare', 'sudokUI', 'sudokUI']
          ]);
          expect(new Set(rows.map((r) => r.shape)).size).toBe(1);
          for (const r of rows) {
            const beside = r.tag.top < r.name.bottom - 4;
            if (beside) {
              expect(r.tag.left, `${r.level}: the tag after the name`).toBeGreaterThanOrEqual(r.name.right + 4);
              expect(Math.abs(r.tag.top + r.tag.height / 2 - (r.name.top + r.name.height / 2)), `${r.level}: on the name's line`).toBeLessThanOrEqual(1);
            } else {
              expect(Math.abs(r.tag.left - r.name.left), `${r.level}: the tag under the name`).toBeLessThanOrEqual(0.5);
              expect(r.tag.top).toBeGreaterThanOrEqual(r.name.bottom);
              expect(r.line.top).toBeGreaterThanOrEqual(r.tag.bottom);
            }
            expect(r.tag.right, `${r.level}: the tag clear of the range`).toBeLessThanOrEqual(r.range.left + 0.5);
            expect(r.name.right, `${r.level}: the name clear of the range`).toBeLessThanOrEqual(r.range.left + 0.5);
            expect(Math.abs(r.range.top - r.name.top), `${r.level}: the range on the name's line`).toBeLessThanOrEqual(1);
            expect(Math.abs(r.dot.top + r.dot.height / 2 - (r.name.top + r.name.height / 2)), `${r.level}: the dot on the name's line`).toBeLessThanOrEqual(1);
            expect(Math.abs(r.range.right - (r.row.right - 12)), `${r.level}: the range at the row's right edge`).toBeLessThanOrEqual(1);
            // the five levels have the room on every main phone, and sudokUI's two, further in, from 390 px
            if (!r.nested || width >= 390) expect(beside, `${r.level}: the tag beside the name`).toBe(true);
          }
          // one left and one right edge for every part: the headings, the cards, the list, the notes, the search and the tiles
          const edges = await dialog.evaluate((d) =>
            ['.today-cards', '.new-heading', '.new-heading-row', '.new-note', '.level-rows', '.aim-find', '.own-tiles'].flatMap((sel) =>
              [...d.querySelectorAll(sel)].map((el) => {
                const r = el.getBoundingClientRect();
                // (a heading ends with its words, and the aim's line stands in the middle)
                return { sel, left: r.left, right: r.right, across: !el.matches('.new-heading, .aim-line') };
              })
            )
          );
          expect(edges.length).toBeGreaterThanOrEqual(12);
          for (const e of edges) {
            if (e.sel !== '.new-note' || e.across) expect(Math.abs(e.left - edges[0].left), `${e.sel}: left`).toBeLessThanOrEqual(0.5);
            if (e.across) expect(Math.abs(e.right - edges[0].right), `${e.sel}: right`).toBeLessThanOrEqual(0.5);
          }
          // and one distance between every two parts
          const gaps = await dialog.evaluate((d) => {
            const parts = [...d.querySelectorAll('.new-section')].map((s) => s.getBoundingClientRect());
            return parts.slice(1).map((p, i) => Math.round((p.top - parts[i].bottom) * 2) / 2);
          });
          expect(gaps).toEqual([24, 24, 24, 24]);
          // a level's line of description holds two lines at the most on a phone
          const lines = await dialog.locator('.level-line').evaluateAll((all) => all.map((l) => [l.textContent, Math.round(l.getBoundingClientRect().height / parseFloat(getComputedStyle(l).lineHeight))] as const));
          expect(lines).toHaveLength(7);
          expect(lines.filter(([, n]) => n > 2)).toEqual([]);
          // Pick a level: name the scale just above the ranges, with nothing about the other button between them;
          // under the list the part's foot, two quiet notes close to each other: whose the nested rows are, and, in
          // one line, what Surprise me does
          const part = await dialog.evaluate((d) => {
            const r = (el: Element) => el.getBoundingClientRect();
            const section = d.querySelectorAll('.new-section')[1];
            const [row, list, foot] = [r(section.querySelector('.new-heading-row')!), r(section.querySelector('.level-rows')!), section.querySelector('.new-foot')!];
            const scale = section.querySelector('.level-scale')!;
            const notes = [...foot.querySelectorAll('.new-note')].map((n) => ({ top: r(n).top, bottom: r(n).bottom, rows: Math.round(r(n).height / parseFloat(getComputedStyle(n).lineHeight)), colour: getComputedStyle(n).color, size: getComputedStyle(n).fontSize }));
            return {
              children: [...section.children].map((c) => c.className),
              underHeading: r(scale).top - row.bottom,
              scale: scale.textContent,
              underScale: list.top - r(scale).bottom,
              underList: notes[0].top - list.bottom,
              between: notes[1].top - notes[0].bottom,
              notes,
              described: section.querySelector('.surprise-btn')!.getAttribute('aria-describedby') === foot.querySelectorAll('.new-note')[1].id,
              end: r(section).bottom - notes[1].bottom
            };
          });
          expect(part.children).toEqual(['new-heading-row', 'new-note level-scale', 'level-rows', 'new-foot']);
          expect(part.underHeading).toBe(8);
          expect(part.scale).toContain('HoDoKu');
          expect(part.underScale).toBe(8);
          expect(part.underList).toBe(8);
          expect(part.between).toBe(4);
          expect(part.end).toBe(0);
          expect(part.notes).toHaveLength(2);
          expect(part.notes[1].rows, 'Surprise me’s line: one line').toBe(1);
          expect(part.notes[0].rows).toBeLessThanOrEqual(3);
          expect([part.notes[0].colour, part.notes[0].size]).toEqual([part.notes[1].colour, part.notes[1].size]);
          expect(part.described).toBe(true);
          // no game on the board keeps its level secret: the menu has no word about that
          await expect(dialog.locator('.new-secret')).toHaveCount(0);
        });
      }
    });
  }

  test.describe('1280x800', () => {
    test.use({ viewport: { width: 1280, height: 800 } });

    test('a laptop: nothing past the dialog’s edge, the two cards side by side with their drawings whole beside the words, the tiles two by two as on a phone', async ({ page }) => {
      await openApp(page);
      const dialog = await openMenu(page);
      expect(await overflow(dialog)).toEqual([]);
      const all = await buttons(dialog);
      const [, daily, advent] = all;
      expect(Math.abs(daily.top - advent.top)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(daily.width - advent.width)).toBeLessThanOrEqual(0.5);
      // a card has the room here: its words at the left, in the middle of its height, its drawing whole at the right, clear of them
      const pair = await cards(dialog);
      expect(pair).toHaveLength(2);
      for (const c of pair) {
        expect(c.words.right).toBeLessThanOrEqual(c.art.left);
        expect(c.art.right).toBeLessThanOrEqual(c.card.right);
        expect(c.art.top).toBeGreaterThanOrEqual(c.card.top);
        expect(c.art.bottom).toBeLessThanOrEqual(c.card.bottom);
        expect(Math.abs(c.words.top + c.words.height / 2 - (c.card.top + c.card.height / 2))).toBeLessThanOrEqual(1);
        expect(Math.abs(c.card.height - Math.max(CARD_MIN, Math.max(pair[0].words.height, pair[1].words.height) + 2 * CARD_PAD))).toBeLessThanOrEqual(1);
        expect(c.mask).toBe('none');
      }
      // the tiles in Today's two columns, two rows of two, one size
      const tiles = all.slice(-4);
      for (const t of tiles) {
        expect(Math.abs(t.width - tiles[0].width)).toBeLessThanOrEqual(0.5);
        expect(Math.abs(t.height - tiles[0].height)).toBeLessThanOrEqual(0.5);
      }
      expect(Math.abs(tiles[0].top - tiles[1].top)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(tiles[2].top - tiles[3].top)).toBeLessThanOrEqual(0.5);
      expect(tiles[2].top).toBeGreaterThan(tiles[0].top + tiles[0].height);
      expect(Math.abs(tiles[0].left - daily.left)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(tiles[1].left - advent.left)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(tiles[0].width - daily.width)).toBeLessThanOrEqual(0.5);
      // a name fits one line beside its icon: a tile is a finger high and no more
      expect(tiles[0].height).toBe(48);
      // every tag beside its name
      for (const r of await levelRows(dialog)) {
        expect(r.tag.left, r.level).toBeGreaterThanOrEqual(r.name.right + 4);
        expect(r.tag.right, r.level).toBeLessThanOrEqual(r.range.left);
        expect(Math.abs(r.tag.top + r.tag.height / 2 - (r.name.top + r.name.height / 2)), r.level).toBeLessThanOrEqual(1);
      }
      // a level's row: the dot, the name and the range on one line, the line of description under the name
      const row = await dialog.locator('.level-row[data-level="Hard"]').evaluate((r) => {
        const b = (sel: string) => r.querySelector(sel)!.getBoundingClientRect();
        return { dot: b('.level-dot'), name: b('.level-name'), range: b('.level-range'), line: b('.level-line'), row: r.getBoundingClientRect() };
      });
      expect(row.dot.right).toBeLessThanOrEqual(row.name.left);
      expect(row.name.right).toBeLessThanOrEqual(row.range.left);
      expect(Math.abs(row.range.right - (row.row.right - 12))).toBeLessThanOrEqual(1);
      expect(row.line.top).toBeGreaterThanOrEqual(row.name.bottom - 0.5);
      expect(Math.abs(row.line.left - row.name.left)).toBeLessThanOrEqual(0.5);
    });
  });
});

test.describe('the menu on a narrow and a zoomed phone', () => {
  for (const [width, height, what] of [
    [320, 568, 'a 320 px phone'],
    [160, 284, 'a 320 px phone zoomed to 200%']
  ] as const) {
    test.describe(what, () => {
      test.use({ viewport: { width, height }, hasTouch: true, isMobile: true });

      for (const lang of ['en', 'nb', 'es'] as const) {
        test(`${lang}: no sideways scroll, nothing past the dialog’s edge, a finger’s room on every control`, async ({ page }) => {
          await openApp(page, { lang });
          const dialog = await openMenu(page, lang);
          expect(await overflow(dialog)).toEqual([]);
          const all = await buttons(dialog);
          expect(all).toHaveLength(20);
          for (const b of all) {
            expect(b.height, `${b.name}: height`).toBeGreaterThanOrEqual(44);
            expect(b.width, `${b.name}: width`).toBeGreaterThanOrEqual(44);
          }
          // the two large buttons one under the other here, each across the row
          const [, daily, advent] = all;
          expect(advent.top).toBeGreaterThanOrEqual(daily.top + daily.height);
          expect(Math.abs(daily.width - advent.width)).toBeLessThanOrEqual(0.5);
          // each as high as its own words need and no higher; at 320 px a wide card, its drawing whole beside the words
          for (const c of await cards(dialog)) {
            const pad = width >= 280 ? CARD_PAD : 8 + 1;
            expect(Math.abs(c.card.height - Math.max(CARD_MIN, c.words.height + 2 * pad)), 'a card as high as its words').toBeLessThanOrEqual(1);
            if (width >= 280) {
              expect(c.words.right).toBeLessThanOrEqual(c.art.left);
              expect(c.art.right).toBeLessThanOrEqual(c.card.right);
              expect(c.mask).toBe('none');
            }
          }
          // a level's tag never over its range, and the range never past the row: beside the name, or under it
          for (const r of await levelRows(dialog)) {
            const beside = r.tag.top < r.name.bottom - 4;
            if (!beside) expect(Math.abs(r.tag.left - r.name.left), `${r.level}: the tag under the name`).toBeLessThanOrEqual(0.5);
            if (width >= 280) {
              expect(r.tag.right, `${r.level}: the tag clear of the range`).toBeLessThanOrEqual(r.range.left + 0.5);
              expect(Math.abs(r.range.top - r.name.top), `${r.level}: the range on the name's line`).toBeLessThanOrEqual(1);
            }
            expect(r.tag.right).toBeLessThanOrEqual(r.row.right);
          }
          // and it scrolls to its end, up and down only
          await dialog.locator('.own-tile').last().scrollIntoViewIfNeeded();
          await expect(dialog.locator('.own-tile').last()).toBeInViewport();
          await dialog.evaluate((d) => d.scrollTo(0, d.scrollHeight));
          expect(await dialog.evaluate((d) => [d.scrollLeft, Math.round(d.scrollTop + d.clientHeight - d.scrollHeight)])).toEqual([0, 0]);
          expect(await overflow(dialog)).toEqual([]);
        });
      }
    });
  }
});

test.describe('the words over the drawings', () => {
  test.use({ viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true });

  /** the contrast of a colour with the pixel of a picture that is nearest to it in lightness */
  const worst = (png: Buffer, colour: string) => {
    const lum = (r: number, g: number, b: number) => {
      const f = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const [r, g, b] = colour.match(/[\d.]+/g)!.map(Number);
    const text = lum(r, g, b);
    const { data } = PNG.sync.read(png);
    let low = Infinity;
    for (let i = 0; i < data.length; i += 4) {
      const p = lum(data[i], data[i + 1], data[i + 2]);
      const ratio = (Math.max(text, p) + 0.05) / (Math.min(text, p) + 0.05);
      if (ratio < low) low = ratio;
    }
    return low;
  };

  // each day draws another of the round: the calendar as a leaf, on its nail, as a pad; lights, snowflakes, firs; and the locked door of November
  for (const [date, daily, motif] of [
    ['2026-12-15', 'leaf', 'lights'],
    ['2026-12-16', 'wall', 'flakes'],
    ['2026-12-17', 'pad', 'firs'],
    ['2026-11-20', 'pad', 'firs']
  ] as const) {
    test(`${date} (${daily}, ${motif}): at 4.5:1 or better in every look, on every point of the button and its drawing`, async ({ page }) => {
      await openApp(page, { date, lang: 'es' });
      const dialog = await openMenu(page, 'es');
      const cards = dialog.locator('.today-card');
      await expect(cards).toHaveCount(2);
      await expect(cards.nth(0).locator('.daily-art')).toHaveAttribute('data-art', daily);
      await expect(cards.nth(1).locator('.advent-motif')).toHaveAttribute('data-art', motif);
      for (const look of ['dark', 'light', 'rose', 'forest', 'christmas']) {
        await page.evaluate((look) => (document.documentElement.dataset.theme = look), look);
        for (const card of [cards.nth(0), cards.nth(1)]) {
          const name = `${look}, ${await card.getAttribute('class')}`;
          const inks = await card.evaluate((c) => [getComputedStyle(c.querySelector('.today-text strong')!).color, getComputedStyle(c.querySelector('.today-text span')!).color]);
          // the whole button as it is drawn, without its words and its edge: wherever a word may come to stand
          await card.evaluate((c) => {
            (c.querySelector('.today-text') as HTMLElement).style.visibility = 'hidden';
            (c as HTMLElement).style.borderColor = 'transparent';
          });
          const picture = await page.screenshot({ clip: await box(card) });
          await card.evaluate((c) => {
            (c.querySelector('.today-text') as HTMLElement).style.visibility = '';
            (c as HTMLElement).style.borderColor = '';
          });
          for (const ink of inks) expect(worst(picture, ink), `${name}: ${ink}`).toBeGreaterThanOrEqual(4.5);
        }
      }
    });
  }
});

test.describe('the drawings under the words of a narrow card', () => {
  const lum = (r: number, g: number, b: number) => {
    const f = (v: number) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  /** the highest contrast, under these boxes, of a pixel of one picture with the same pixel of another */
  const strongest = (a: Buffer, b: Buffer, boxes: { left: number; top: number; right: number; bottom: number }[]) => {
    const [A, B] = [PNG.sync.read(a), PNG.sync.read(b)];
    let high = 1;
    for (let y = 0; y < A.height; y++) {
      for (let x = 0; x < A.width; x++) {
        if (!boxes.some((r) => x >= r.left && x < r.right && y >= r.top && y < r.bottom)) continue;
        const i = (y * A.width + x) * 4;
        const [p, q] = [lum(A.data[i], A.data[i + 1], A.data[i + 2]), lum(B.data[i], B.data[i + 1], B.data[i + 2])];
        high = Math.max(high, (Math.max(p, q) + 0.05) / (Math.min(p, q) + 0.05));
      }
    }
    return high;
  };
  // the round of drawings and November's locked door, turned through the widths and the languages
  const DAYS = ['2026-12-15', '2026-12-16', '2026-12-17', '2026-11-20', '2026-12-28'];
  const WIDTHS = [360, 375, 393, 412];
  WIDTHS.forEach((width, wi) => {
    test.describe(`${width} px`, () => {
      test.use({ viewport: { width, height: 800 }, hasTouch: true, isMobile: true });

      (['en', 'nb', 'es'] as const).forEach((lang, li) => {
        const date = DAYS[(wi + 2 * li) % DAYS.length];
        test(`${lang}, ${date}: under the words the drawing is a faint texture, no figure and no mark among them, in the dark, the light and the rosé look; the day’s number stands on no line of theirs`, async ({ page }) => {
          await openApp(page, { date, lang });
          const dialog = await openMenu(page, lang);
          const both = dialog.locator('.today-card');
          await expect(both).toHaveCount(2);
          const drawn = await cards(dialog);
          drawn.forEach(expectNoFigureOfTheSentence);
          for (const look of ['dark', 'light', 'rose']) {
            await page.evaluate((look) => (document.documentElement.dataset.theme = look), look);
            for (const [i, c] of drawn.entries()) {
              const card = both.nth(i);
              const picture = async (art: boolean) => {
                await card.evaluate((el, art) => {
                  (el.querySelector('.today-text') as HTMLElement).style.visibility = 'hidden';
                  for (const a of el.querySelectorAll<SVGElement>('.today-art')) a.style.visibility = art ? '' : 'hidden';
                }, art);
                const shot = await page.screenshot({ clip: { x: c.card.left, y: c.card.top, width: c.card.width, height: c.card.height } });
                await card.evaluate((el) => {
                  (el.querySelector('.today-text') as HTMLElement).style.visibility = '';
                  for (const a of el.querySelectorAll<SVGElement>('.today-art')) a.style.visibility = '';
                });
                return shot;
              };
              // every line of the words, as wide and as high as it stands
              const lines = c.lines.map((l) => ({ left: l.left - c.card.left, top: l.top - c.card.top, right: l.right - c.card.left, bottom: l.bottom - c.card.top }));
              expect(lines.length).toBeGreaterThanOrEqual(2);
              const under = strongest(await picture(true), await picture(false), lines);
              // a drawing to be seen as one needs 3:1; under the words it has a little over a tenth of that to spare over nothing
              expect(under, `${look}, ${i ? 'the calendar' : 'the daily'}: the drawing under the words`).toBeLessThanOrEqual(1.35);
              // and it is there: a watermark, not a blank card
              const whole = strongest(await picture(true), await picture(false), [{ left: 0, top: 0, right: c.card.width, bottom: c.card.height }]);
              expect(whole, `${look}, ${i ? 'the calendar' : 'the daily'}: the drawing on the card`).toBeGreaterThan(1.08);
            }
          }
        });
      });
    });
  });
});

test.describe('by the keyboard and a screen reader', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('the parts are headings and named regions, and Tab goes through every control from top to bottom', async ({ page }) => {
    await openApp(page);
    const dialog = await openMenu(page);
    const headings = ['Today', 'Pick a level', 'sudokUI puzzles', 'Aim for a rating', 'Your own puzzle'];
    await expect(dialog.getByRole('heading', { level: 4 })).toHaveCount(headings.length);
    for (const [i, name] of headings.entries()) {
      await expect(dialog.getByRole('heading', { level: 4 }).nth(i)).toHaveAccessibleName(name);
      await expect(dialog.getByRole('region', { name, exact: true })).toBeVisible();
    }
    // the levels are a list, the two ranges of sudokUI's own a list inside their level
    const levels = dialog.getByRole('region', { name: 'Pick a level' }).getByRole('list').first();
    await expect(levels.locator(':scope > li')).toHaveCount(5);
    await expect(levels.locator(':scope > li').nth(0).getByRole('list').getByRole('button')).toHaveText(/^Beginner\s*sudokUI/);
    await expect(levels.locator(':scope > li').nth(4).getByRole('list').getByRole('button')).toHaveText(/^Nightmare\s*sudokUI/);
    // Surprise me is told with its line, the one that stands under the list
    await expect(dialog.getByRole('button', { name: 'Surprise me' })).toHaveAccessibleDescription('Surprise me: any level, kept secret');
    await expect(dialog.getByRole('region', { name: 'Pick a level' }).locator('.new-foot .new-note')).toHaveText([
      'Beginner and Nightmare are sudokUI’s own ranges inside HoDoKu’s Easy and Extreme',
      'Surprise me: any level, kept secret'
    ]);
    // every stop of the Tab key: the buttons, and the aim's level (a radio group is one stop, at the level chosen), slider and number
    const order = await stops(dialog);
    expect(order.map((b) => b.name.split(' ')[0]).filter((n) => !/^(close-btn|today-card|surprise-btn|level-row|own-tile)$/.test(n))).toEqual(['logo-toggle', 'aim-info', '', 'aim-range', 'aim-step', 'aim-field', 'aim-step', 'aim-find']);
    const focused: string[] = [];
    for (let i = 0; i < order.length; i++) {
      await page.keyboard.press('Tab');
      focused.push(await page.evaluate(() => `${document.activeElement!.className.split(' ')[0]} ${(document.activeElement!.getAttribute('aria-label') ?? document.activeElement!.textContent ?? '').trim().slice(0, 20)}`));
    }
    expect(focused).toEqual(order.map((b) => b.name));
    // which is the screen's own order: down the dialog, and along a row from the left
    for (let i = 2; i < order.length; i++) {
      const [a, b] = [order[i - 1], order[i]];
      const sameRow = Math.abs(a.top - b.top) < 1;
      expect(sameRow ? b.left > a.left : b.top > a.top, `${b.name} after ${a.name}`).toBe(true);
    }
    // a level's row starts that level, by the keyboard
    await dialog.locator('.level-row[data-level="Easy"]').focus();
    await page.keyboard.press('Enter');
    await expect(dialog).toHaveCount(0);
    await expect(page.locator('.game-meta .level-badge')).toHaveText('Easy');
    await expect.poll(() => saved(page).then((s) => s.puzzle)).not.toBe(EASY);
  });
});

test.describe('Surprise me', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  /** Surprise me pressed, its pick the first of the seven this once (Beginner), so the game is there at once */
  async function surprise(page: Page) {
    const dialog = await openMenu(page);
    await page.evaluate(() => {
      const random = Math.random;
      Math.random = () => {
        Math.random = random;
        return 0;
      };
    });
    await dialog.getByRole('button', { name: 'Surprise me' }).tap();
    await expect(dialog).toHaveCount(0);
    await expect.poll(() => saved(page).then((s) => s.puzzle), { timeout: 20_000 }).not.toBe(EASY);
  }
  const hideSwitch = (page: Page) => page.getByRole('dialog', { name: 'Settings' }).getByRole('switch', { name: /^Hide difficulty while playing/ });
  const openSettings = async (page: Page) => {
    await page.getByRole('button', { name: 'Settings', exact: true }).first().tap();
    await page.locator('[data-section="ratings"]').click();
    await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible();
  };

  test('hides the level and the rating of its game alone: a mark saved with the game, the setting left off, the address without them, a reload keeping it', async ({ page }) => {
    await openApp(page);
    // the game before: its level and rating in the bar and in the address
    await expect(page.locator('.game-meta .level-badge')).toHaveText('Easy');
    await expect.poll(() => page.evaluate(() => location.search)).toContain('b=easy');
    await surprise(page);
    await expect(page.locator('.game-meta .level-badge')).toHaveText('🎲 hidden');
    await expect(page.locator('.topbar .score-btn strong')).toHaveCount(0);
    await expect(page.locator('.topbar .rating-gauge')).toHaveCount(0);
    expect(await saved(page)).toMatchObject({ secret: true, hideRating: false, level: 'Easy' });
    // the address names the puzzle and nothing of its level or rating
    await expect.poll(() => page.evaluate(() => location.pathname + location.search)).toMatch(/^\/p\/[1-9.]{81}\/?$/);
    // the help does not tell it either
    await page.getByRole('button', { name: 'How to play, modes and shortcuts', exact: true }).tap();
    const help = page.getByRole('dialog', { name: 'How to play sudokUI' });
    await expect(help.locator('.legend-entry').first().locator('.key-copy')).toHaveText('🎲 hidden');
    await page.keyboard.press('Escape');
    await expect(help).toHaveCount(0);
    // the hidden level in the top bar opens the menu, and there, first of all, the menu says how to see the level after all
    await page.getByRole('button', { name: 'Difficulty hidden: opens New game', exact: true }).tap();
    const menu = page.getByRole('dialog', { name: 'New game' });
    const note = menu.locator('.new-secret');
    await expect(note).toHaveText('This game’s level is secret. Switch off "Hide difficulty while playing" in Settings to see it');
    await expect(note).toBeInViewport({ ratio: 1 });
    const placed = await menu.evaluate((d) => {
      const r = (sel: string) => d.querySelector(sel)!.getBoundingClientRect();
      const [note, today, head, cards] = [r('.new-secret'), r('.new-heading'), r('.modal-head'), r('.today-cards')];
      return { afterTitle: note.top >= head.bottom, toToday: today.top - note.bottom, left: note.left - cards.left, right: cards.right - note.right, rows: Math.round(note.height / 18) };
    });
    expect(placed).toMatchObject({ afterTitle: true, toToday: 12, left: 0, right: 0 });
    expect(placed.rows).toBeLessThanOrEqual(3);
    // and nothing past the dialog's edge with it there
    expect(await overflow(menu)).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
    // in Settings the switch shows as on
    await openSettings(page);
    await expect(hideSwitch(page)).toHaveAttribute('aria-checked', 'true');
    await page.keyboard.press('Escape');
    // a reload keeps the secret
    await page.reload();
    await expect(page.locator('.game-meta .level-badge')).toHaveText('🎲 hidden');
    expect(await saved(page)).toMatchObject({ secret: true, hideRating: false });
    // and so does Restart
    await page.locator('.menu-row button', { hasText: 'Restart' }).tap();
    await page.getByRole('dialog', { name: 'Restart puzzle?' }).getByRole('button', { name: 'Restart', exact: true }).tap();
    await expect(page.locator('.game-meta .level-badge')).toHaveText('🎲 hidden');
    expect(await saved(page)).toMatchObject({ secret: true });
  });

  test('switching “Hide difficulty while playing” off in Settings shows that game’s level and rating and leaves the setting off; the next game shows its own as usual', async ({ page }) => {
    await openApp(page);
    await surprise(page);
    await openSettings(page);
    await hideSwitch(page).tap();
    await expect(hideSwitch(page)).toHaveAttribute('aria-checked', 'false');
    await page.keyboard.press('Escape');
    await expect(page.locator('.game-meta .level-badge')).toHaveText('Easy');
    await expect(page.locator('.topbar .score-btn strong')).toHaveText(/^\d+$/);
    const shown = await saved(page);
    expect(shown).toMatchObject({ hideRating: false, level: 'Easy' });
    expect(shown.secret).toBeUndefined();
    await expect.poll(() => page.evaluate(() => location.search)).toContain('b=easy');
    // the level is told: the menu it opens has no more to say about a secret
    await page.getByRole('button', { name: 'Easy: opens New game', exact: true }).tap();
    await expect(page.getByRole('dialog', { name: 'New game' }).getByRole('heading', { level: 4 }).first()).toHaveText('Today');
    await expect(page.locator('.new-secret')).toHaveCount(0);
    await page.keyboard.press('Escape');
    // another Surprise me, then a level chosen: the level's game tells its level
    await surprise(page);
    await expect(page.locator('.game-meta .level-badge')).toHaveText('🎲 hidden');
    const dialog = await openMenu(page);
    await dialog.locator('.level-row[data-level="Easy"]').tap();
    await expect(dialog).toHaveCount(0);
    await expect(page.locator('.game-meta .level-badge')).toHaveText('Easy');
    await expect(page.locator('.topbar .score-btn')).toBeVisible();
    const next = await saved(page);
    expect(next.secret).toBeUndefined();
    expect(next.hideRating).toBe(false);
    await openSettings(page);
    await expect(hideSwitch(page)).toHaveAttribute('aria-checked', 'false');
  });

  test('a player whose setting is on notices nothing new: hidden before, hidden after, and the setting still on', async ({ page }) => {
    await openApp(page, { settings: { hideRating: true } });
    await expect(page.locator('.game-meta .level-badge')).toHaveText('🎲 hidden');
    await surprise(page);
    await expect(page.locator('.game-meta .level-badge')).toHaveText('🎲 hidden');
    const dialog = await openMenu(page);
    // the difficulty is hidden by the player's own setting: the menu does not tell them of it
    await expect(dialog.locator('.new-secret')).toHaveCount(0);
    await dialog.locator('.level-row[data-level="Easy"]').tap();
    await expect(dialog).toHaveCount(0);
    await expect.poll(() => saved(page).then((s) => s.secret)).toBeUndefined();
    await expect(page.locator('.game-meta .level-badge')).toHaveText('🎲 hidden');
    expect((await saved(page)).hideRating).toBe(true);
    await openSettings(page);
    await expect(hideSwitch(page)).toHaveAttribute('aria-checked', 'true');
  });
});

test.describe('the level in the top bar', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('is a button that opens New game and says so, still drawn as the badge; the rating beside it opens its explanation as before', async ({ page }) => {
    await openApp(page);
    const chip = page.getByRole('button', { name: 'Easy: opens New game', exact: true });
    await expect(chip).toBeVisible();
    await expect(chip).toHaveText('Easy');
    await expect(chip).toHaveClass('level-chip');
    // the badge's own look: a pill in the level's colours, the button around it bare and a finger high
    const look = await chip.evaluate((c) => {
      const badge = c.querySelector('.level-badge')!;
      const [b, s] = [getComputedStyle(badge), getComputedStyle(c)];
      return { radius: b.borderRadius, ground: b.backgroundColor, ink: b.color, button: [s.backgroundColor, s.borderTopWidth, s.paddingLeft], height: c.getBoundingClientRect().height, width: c.getBoundingClientRect().width };
    });
    expect(look).toMatchObject({ radius: '20px', ground: 'rgba(46, 125, 50, 0.19)', ink: 'rgb(127, 212, 134)', button: ['rgba(0, 0, 0, 0)', '0px', '0px'] });
    expect(look.height).toBeGreaterThanOrEqual(40);
    expect(look.width).toBeGreaterThanOrEqual(44);
    await chip.tap();
    const dialog = page.getByRole('dialog', { name: 'New game' });
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    // by the keyboard too
    await chip.focus();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    // the number opens this grid and its link to the rating guide
    await page.locator('.topbar .score-btn').tap();
    await page.getByRole('dialog', { name: 'This puzzle' }).getByRole('button', { name: 'Rating guide' }).tap();
    await expect(page.getByRole('dialog', { name: 'Learn' }).getByRole('tab', { name: /rating/i })).toHaveAttribute('aria-selected', 'true');
  });

  test('a hidden level’s 🎲 opens New game too, and the help’s legend says of both what a tap does', async ({ page }) => {
    await openApp(page, { settings: { hideRating: true } });
    const chip = page.getByRole('button', { name: 'Difficulty hidden: opens New game', exact: true });
    await expect(chip).toHaveText('🎲 hidden');
    await chip.tap();
    await expect(page.getByRole('dialog', { name: 'New game' })).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'How to play, modes and shortcuts', exact: true }).tap();
    const help = page.getByRole('dialog', { name: 'How to play sudokUI' });
    const level = help.locator('.legend-entry[data-entry]', { has: page.getByRole('button', { name: 'Level and rating', exact: true }) });
    await level.getByRole('button', { name: 'Level and rating', exact: true }).tap();
    await expect(level.locator('.legend-more p')).toHaveText(['Tap the level to open New game.', 'Difficulty is hidden until you solve the puzzle. Change this in Settings']);
    const fresh = help.locator('.legend-entry', { has: page.getByRole('button', { name: 'New', exact: true }) });
    await fresh.getByRole('button', { name: 'New', exact: true }).tap();
    await expect(fresh.locator('.legend-more p')).toHaveText(['The level at the top of the screen opens it too.', 'There, "Aim for a rating" finds a puzzle of the level and the rating you set.']);
  });

  for (const [lang, name] of [
    ['nb', 'Lett: åpner Nytt spill'],
    ['es', 'Fácil: abre Nueva partida']
  ] as const) {
    test(`${lang}: named in the player’s language`, async ({ page }) => {
      await openApp(page, { lang });
      await page.getByRole('button', { name, exact: true }).tap();
      await expect(page.getByRole('dialog', { name: NEW[lang] })).toBeVisible();
    });
  }
});

test.describe('Your own puzzle', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  /** a camera that shows a blank picture, or one that cannot be opened */
  const camera = (page: Page, works: boolean) =>
    page.addInitScript((works) => {
      Object.defineProperty(navigator, 'mediaDevices', {
        configurable: true,
        value: {
          getUserMedia: async () => {
            if (!works) throw new DOMException('denied', 'NotAllowedError');
            const canvas = document.createElement('canvas');
            canvas.width = canvas.height = 320;
            canvas.getContext('2d')!.fillRect(0, 0, 320, 320);
            return canvas.captureStream();
          }
        }
      });
    }, works);

  test('Type it in opens an empty board to type on', async ({ page }) => {
    await openApp(page);
    const dialog = await openMenu(page);
    await dialog.getByRole('region', { name: 'Your own puzzle' }).getByRole('button', { name: /^Type it in/ }).tap();
    await expect(dialog).toHaveCount(0);
    await expect(page.locator('.hint-panel', { hasText: 'Custom puzzle' })).toBeVisible();
    await expect(page.locator('.hint-panel', { hasText: 'Custom puzzle' })).toContainText('(0 so far)');
  });

  test('Paste opens the Import dialog and asks for the clipboard on that very press, its text going into the box; the menu row’s Import asks for nothing', async ({ page }) => {
    // a clipboard that says when it was asked, and whether the browser still counted the tap then (it hands the text over only then)
    await page.addInitScript((text) => {
      const asked: boolean[] = ((window as unknown as { __asked: boolean[] }).__asked = []);
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          readText: () => {
            asked.push(!!(navigator as unknown as { userActivation?: { isActive: boolean } }).userActivation?.isActive);
            return Promise.resolve(text);
          },
          writeText: () => Promise.resolve()
        }
      });
    }, EASY.replace(/\./g, '0'));
    const asked = () => page.evaluate(() => (window as unknown as { __asked: boolean[] }).__asked);
    await openApp(page);
    const dialog = await openMenu(page);
    expect(await asked()).toEqual([]);
    await dialog.getByRole('button', { name: /^Paste/ }).tap();
    await expect(dialog).toHaveCount(0);
    const io = page.getByRole('dialog', { name: 'Import a puzzle' });
    await expect(io).toBeVisible();
    // asked once, while the tap still counted; its text is in the box, and the board it gives is drawn
    await expect(io.locator('textarea')).toHaveValue(EASY.replace(/\./g, '0'));
    expect(await asked()).toEqual([true]);
    await expect(io.locator('svg.import-board')).toBeVisible();
    await expect(io.locator('textarea')).not.toBeFocused();
    await page.keyboard.press('Escape');
    await expect(io).toHaveCount(0);
    await page.locator('.menu-row button', { hasText: 'Import' }).tap();
    await expect(io).toBeVisible();
    await expect(io.locator('textarea')).not.toBeFocused();
    await expect(io.locator('textarea')).toHaveValue('');
    expect(await asked()).toEqual([true]);
    // (where the browser hands nothing over, and the dialog's own Paste: tests/e2e/importDialog.spec.ts)
  });

  test('Photo or file reads a picture from its tile: a printed puzzle lands on the board to check, and a picture of none says why under the tiles', async ({ page }) => {
    // a printed-looking puzzle, screenshotted as the "photo" (as tests/e2e/smoke.spec.ts draws it)
    const rows = Array.from({ length: 9 }, (_, r) => `<tr>${Array.from({ length: 9 }, (_, c) => `<td>${EASY[r * 9 + c] === '.' ? '' : EASY[r * 9 + c]}</td>`).join('')}</tr>`).join('');
    await page.setViewportSize({ width: 800, height: 800 });
    await page.setContent(`<html><body style="margin:0;background:#f4f1ea">
      <div id="shot" style="width:720px;height:720px;display:flex;align-items:center;justify-content:center;background:#f4f1ea">
        <table style="border-collapse:collapse;background:#fbfaf6">${rows}</table>
      </div>
      <div id="blank" style="width:300px;height:300px;background:#f4f1ea"></div>
      <style>
        td { width:52px; height:52px; text-align:center; vertical-align:middle; font: 36px Georgia, "Times New Roman", serif; color:#111; border:1px solid #333; }
        td:nth-child(3n) { border-right: 3px solid #111; } td:first-child { border-left: 3px solid #111; }
        tr:nth-child(3n) td { border-bottom: 3px solid #111; } tr:first-child td { border-top: 3px solid #111; }
      </style></body></html>`);
    const printed = await page.locator('#shot').screenshot({ type: 'png' });
    const blank = await page.locator('#blank').screenshot({ type: 'png' });
    await page.setViewportSize({ width: 390, height: 844 });
    await openApp(page);
    const dialog = await openMenu(page);
    const tile = dialog.getByRole('button', { name: /^Photo or file/ });
    // the tile is the file box's button: one box, opened by the tile
    await expect(dialog.locator('input[type=file]')).toHaveCount(1);
    const chooser = page.waitForEvent('filechooser');
    await tile.tap();
    await (await chooser).setFiles({ name: 'blank.png', mimeType: 'image/png', buffer: blank });
    // the refusal the Import dialog's tile gives too, under the tiles and in view
    const refusal = dialog.locator('.dialog-error');
    await expect(refusal).toHaveText('Only 0 digits could be read, and no grid was found. Printed puzzles only; fill the frame with the grid, in good light, and try again.', { timeout: 20_000 });
    await expect(refusal).toBeInViewport({ ratio: 1 });
    await expect(tile).toBeEnabled();
    await expect(tile).toContainText('Photo or file');
    // and a printed puzzle is read as there: its digits on the board, to check before playing
    await dialog.locator('input[type=file]').setInputFiles({ name: 'puzzle.png', mimeType: 'image/png', buffer: printed });
    await expect(page.locator('.scan-check')).toBeVisible({ timeout: 20_000 });
    await expect(dialog).toHaveCount(0);
    await expect(page.locator('.hint-panel').filter({ hasText: 'Custom puzzle' })).toContainText(`(${EASY.replace(/\./g, '').length} so far)`);
  });

  test('Camera opens the camera under the tiles, in view, with Snap and Cancel; a camera that cannot be opened says so', async ({ page }) => {
    await camera(page, true);
    await openApp(page);
    const dialog = await openMenu(page);
    const tile = dialog.getByRole('button', { name: /^Camera/ });
    await tile.tap();
    const view = dialog.locator('.scan-camera');
    await expect(view.locator('video')).toBeVisible();
    await expect(view.locator('video')).toBeInViewport();
    await expect(view.getByRole('button', { name: 'Snap', exact: true })).toBeInViewport({ ratio: 1 });
    // Snap and Cancel a finger's size each, as every control of the menu
    for (const name of ['Snap', 'Cancel']) {
      const b = await box(view.getByRole('button', { name, exact: true }));
      expect(b.height, name).toBeGreaterThanOrEqual(44);
      expect(b.width, name).toBeGreaterThanOrEqual(44);
    }
    // the pair is drawn by the dialog's hand: one row from edge to edge of the picture, the radius, the edge and the name's size of every control, Snap the filled one and Cancel the quiet one
    const pair = await view.evaluate((v) => {
      const video = v.querySelector('video')!.getBoundingClientRect();
      const [snap, cancel] = [...v.querySelectorAll('button')].map((b) => {
        const cs = getComputedStyle(b);
        const r = b.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, look: `${cs.borderRadius} ${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.fontSize}`, filled: cs.backgroundColor !== 'rgba(0, 0, 0, 0)' };
      });
      return { left: Math.round(snap.left - video.left), right: Math.round(video.right - cancel.right), row: Math.round(cancel.top - snap.top), between: Math.round(cancel.left - snap.right), under: Math.round(snap.top - video.bottom), looks: [snap.look, cancel.look], filled: [snap.filled, cancel.filled] };
    });
    expect(pair).toEqual({ left: 0, right: 0, row: 0, between: 8, under: 12, looks: ['12px 1px solid 15px', '12px 1px solid 15px'], filled: [true, false] });
    // what the scan reads is said over the picture, as in the Import dialog
    await expect(dialog.locator('.dialog-note')).toContainText('Printed puzzles: a newspaper, a book, a screen. Fill the frame with the grid');
    await expect(tile).toBeDisabled();
    expect(await overflow(dialog)).toEqual([]);
    await view.getByRole('button', { name: 'Cancel', exact: true }).tap();
    await expect(view).toHaveCount(0);
    await expect(tile).toBeEnabled();
  });

  test('a camera that cannot be opened says so under the tiles, in the words the Import dialog’s tile uses', async ({ page }) => {
    await camera(page, false);
    await openApp(page);
    const dialog = await openMenu(page);
    await dialog.getByRole('button', { name: /^Camera/ }).tap();
    const refusal = dialog.locator('.dialog-error');
    await expect(refusal).toHaveText('The camera could not be opened. Take a photo with the camera app and choose the file instead.');
    await expect(refusal).toBeInViewport({ ratio: 1 });
    await expect(dialog.locator('.scan-camera')).toHaveCount(0);
  });

  for (const [width, height, touch] of [
    [390, 844, true],
    [1280, 800, false]
  ] as const) {
    test(`${width} px without a camera: three tiles that sit well, the third ${touch ? 'across the row under the other two' : 'beside them, the three alike'}`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
      const page = await context.newPage();
      await page.addInitScript(() => Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: undefined }));
      await openApp(page);
      const dialog = await openMenu(page);
      await expect(dialog.getByRole('button', { name: /^Camera/ })).toHaveCount(0);
      const tiles = (await buttons(dialog)).filter((b) => b.name.startsWith('own-tile'));
      expect(tiles.map((t) => t.name.replace('own-tile ', '').slice(0, 5))).toEqual(['Type ', 'Paste', 'Photo']);
      const grid = await box(dialog.locator('.own-tiles'));
      if (touch) {
        expect(Math.abs(tiles[0].top - tiles[1].top)).toBeLessThanOrEqual(0.5);
        expect(Math.abs(tiles[0].width - tiles[1].width)).toBeLessThanOrEqual(0.5);
        expect(Math.abs(tiles[0].height - tiles[1].height)).toBeLessThanOrEqual(0.5);
        expect(tiles[2].top).toBeGreaterThan(tiles[0].top + tiles[0].height);
        expect(Math.abs(tiles[2].left - grid.x)).toBeLessThanOrEqual(0.5);
        expect(Math.abs(tiles[2].width - grid.width)).toBeLessThanOrEqual(0.5);
        expect(tiles[2].height).toBeGreaterThanOrEqual(44);
      } else {
        for (const t of tiles) {
          expect(Math.abs(t.top - tiles[0].top)).toBeLessThanOrEqual(0.5);
          expect(Math.abs(t.width - tiles[0].width)).toBeLessThanOrEqual(0.5);
          expect(Math.abs(t.height - tiles[0].height)).toBeLessThanOrEqual(0.5);
        }
        expect(Math.abs(tiles[2].left + tiles[2].width - (grid.x + grid.width))).toBeLessThanOrEqual(0.5);
      }
      expect(await overflow(dialog)).toEqual([]);
      await context.close();
    });
  }
});
