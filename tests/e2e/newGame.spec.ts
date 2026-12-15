/**
 * The New game menu in a real browser on the production build
 * (src/ui/Dialogs.tsx, NewGameDialog; the owner, December 2026: "Can this
 * get a natural facelift that is easier to read?", and "Make sure things
 * are beautiful on all main phones"). What its parts hold is
 * tests/newGameMenu.test.ts; here, how it is drawn and pressed:
 *
 * - Today through the season, on the days it turns: the daily and the
 *   calendar side by side from 1 November to 31 December, the daily alone
 *   across the row before and after, a button with its drawing at both
 *   widths;
 * - on every main phone and a laptop: nothing past the dialog's edge, no
 *   sideways scroll, a finger's room on every control, and the first view
 *   showing Today and the start of the levels; the same on a 320 px phone
 *   and on one zoomed to 200% (160 px), in each language;
 * - the words over the two drawings at 4.5:1 or better, in every look and
 *   for every drawing of the round;
 * - the keyboard's order from top to bottom, the parts as headings;
 * - Surprise me's game keeping its level secret by a mark of its own, a
 *   reload keeping it, Settings showing the switch on and revealing it;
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
    test(`${date}: ${offer ? `the daily and the calendar side by side, the calendar ${offer === 'soon' ? 'with its first door locked' : 'open'}` : 'the daily alone, across the whole row'}`, async ({ page }) => {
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
      if (!offer) {
        await expect(advent).toHaveCount(0);
        await expect(today.getByRole('button')).toHaveCount(1);
        // the whole row is the daily's, as wide as the list of levels under it
        expect(Math.abs(d.x - row.x)).toBeLessThanOrEqual(0.5);
        expect(Math.abs(d.width - row.width)).toBeLessThanOrEqual(0.5);
        const levels = await box(dialog.locator('.level-rows'));
        expect(Math.abs(d.width - levels.width)).toBeLessThanOrEqual(0.5);
        // a wide button: its words at the left, the calendar whole at the right, clear of them
        const words = await box(daily.locator('.today-text'));
        const art = await box(daily.locator('.daily-art'));
        expect(words.x + words.width).toBeLessThanOrEqual(art.x);
        expect(art.x + art.width).toBeLessThanOrEqual(d.x + d.width);
        expect(art.y).toBeGreaterThanOrEqual(d.y - 0.5);
        expect(art.y + art.height).toBeLessThanOrEqual(d.y + d.height + 0.5);
        return;
      }
      await expect(today.getByRole('button')).toHaveCount(2);
      const a = await box(advent);
      // side by side: one row, the same size, the daily first
      expect(Math.abs(a.y - d.y)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(a.height - d.height)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(a.width - d.width)).toBeLessThanOrEqual(0.5);
      expect(d.x + d.width).toBeLessThan(a.x);
      expect(Math.abs(a.x + a.width - (row.x + row.width))).toBeLessThanOrEqual(0.5);
      await expect(advent.locator('.advent-door-art')).toHaveAttribute('data-door', door!);
      await expect(advent).toContainText(
        offer === 'soon' ? 'Its doors open from 1 December: a door a day until Christmas Eve' : 'A door a day, 1 to 24 December: each a little harder, the same for everyone'
      );
      // the door stands in the button, its figures under the words
      const doorBox = await box(advent.locator('.advent-door-art'));
      const words = await box(advent.locator('.today-text'));
      expect(doorBox.x + doorBox.width).toBeLessThanOrEqual(a.x + a.width);
      expect(doorBox.y + doorBox.height * 0.45).toBeGreaterThanOrEqual(words.y + words.height);
      // and it still opens the calendar, its doors locked in November
      await advent.click();
      const calendar = page.getByRole('dialog', { name: 'Advent calendar' });
      await expect(calendar).toBeVisible();
      await expect(calendar.locator('.advent-door')).toHaveCount(24);
      await expect(calendar.locator('.advent-door.locked')).toHaveCount(offer === 'soon' ? 24 : date === '2026-12-01' ? 23 : 0);
    });
  }

  test('alone, the daily is a button with its drawing on a laptop too', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await openApp(page, { date: '2027-02-03' });
    const dialog = await openMenu(page);
    const daily = dialog.getByRole('button', { name: /^Daily puzzle/ });
    const d = await box(daily);
    const row = await box(dialog.locator('.today-cards'));
    expect(Math.abs(d.width - row.width)).toBeLessThanOrEqual(0.5);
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
          // close, the two large buttons, Surprise me, seven levels, the aim's ⓘ, lower, higher and Find a puzzle, four tiles
          expect(all.map((b) => b.name.split(' ')[0])).toEqual([
            'close-btn',
            'today-card',
            'today-card',
            'surprise-btn',
            ...Array(7).fill('level-row'),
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
          // Today's two buttons side by side, each a large one
          const [, daily, advent] = all;
          expect(Math.abs(daily.top - advent.top)).toBeLessThanOrEqual(0.5);
          expect(daily.width).toBeGreaterThanOrEqual(140);
          expect(daily.height).toBeGreaterThanOrEqual(120);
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
          // a level's line of description holds two lines at the most on a phone
          const lines = await dialog.locator('.level-line').evaluateAll((all) => all.map((l) => [l.textContent, Math.round(l.getBoundingClientRect().height / parseFloat(getComputedStyle(l).lineHeight))] as const));
          expect(lines).toHaveLength(7);
          expect(lines.filter(([, n]) => n > 2)).toEqual([]);
        });
      }
    });
  }

  test.describe('1280x800', () => {
    test.use({ viewport: { width: 1280, height: 800 } });

    test('a laptop: nothing past the dialog’s edge, the two large buttons side by side, the tiles four across', async ({ page }) => {
      await openApp(page);
      const dialog = await openMenu(page);
      expect(await overflow(dialog)).toEqual([]);
      const all = await buttons(dialog);
      const [, daily, advent] = all;
      expect(Math.abs(daily.top - advent.top)).toBeLessThanOrEqual(0.5);
      expect(Math.abs(daily.width - advent.width)).toBeLessThanOrEqual(0.5);
      const tiles = all.slice(-4);
      for (const t of tiles) {
        expect(Math.abs(t.top - tiles[0].top)).toBeLessThanOrEqual(0.5);
        expect(Math.abs(t.width - tiles[0].width)).toBeLessThanOrEqual(0.5);
        expect(Math.abs(t.height - tiles[0].height)).toBeLessThanOrEqual(0.5);
      }
      // a level's row: the dot, the name and the range on one line, the line of description under the name
      const row = await dialog.locator('.level-row[data-level="Hard"]').evaluate((r) => {
        const b = (sel: string) => r.querySelector(sel)!.getBoundingClientRect();
        return { dot: b('.level-dot'), name: b('.level-name'), range: b('.level-range'), line: b('.level-line'), row: r.getBoundingClientRect() };
      });
      expect(row.dot.right).toBeLessThanOrEqual(row.name.left);
      expect(row.name.right).toBeLessThanOrEqual(row.range.left);
      expect(Math.abs(row.range.right - (row.row.right - 14))).toBeLessThanOrEqual(1);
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
          expect(all).toHaveLength(19);
          for (const b of all) {
            expect(b.height, `${b.name}: height`).toBeGreaterThanOrEqual(44);
            expect(b.width, `${b.name}: width`).toBeGreaterThanOrEqual(44);
          }
          // the two large buttons one under the other here, each across the row
          const [, daily, advent] = all;
          expect(advent.top).toBeGreaterThanOrEqual(daily.top + daily.height);
          expect(Math.abs(daily.width - advent.width)).toBeLessThanOrEqual(0.5);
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

test.describe('by the keyboard and a screen reader', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('the parts are headings and named regions, and Tab goes through every control from top to bottom', async ({ page }) => {
    await openApp(page);
    const dialog = await openMenu(page);
    await expect(dialog.getByRole('heading', { level: 4 })).toHaveText(['Today', 'Pick a level', 'Aim for a rating', 'Your own puzzle']);
    for (const name of ['Today', 'Pick a level', 'Aim for a rating', 'Your own puzzle']) await expect(dialog.getByRole('region', { name, exact: true })).toBeVisible();
    // the levels are a list, the two ranges of sudokUI's own a list inside their level
    const levels = dialog.getByRole('region', { name: 'Pick a level' }).getByRole('list').first();
    await expect(levels.locator(':scope > li')).toHaveCount(5);
    await expect(levels.locator(':scope > li').nth(0).getByRole('list').getByRole('button')).toHaveText(/^Beginner\s*sudokUI/);
    await expect(levels.locator(':scope > li').nth(4).getByRole('list').getByRole('button')).toHaveText(/^Nightmare\s*sudokUI/);
    // Surprise me is told with its line
    await expect(dialog.getByRole('button', { name: 'Surprise me' })).toHaveAccessibleDescription(
      'Surprise me: any level, kept secret. Switch off "Hide difficulty while playing" in Settings to see it'
    );
    // every stop of the Tab key: the buttons, and the aim's level (a radio group is one stop, at the level chosen), slider and number
    const order = await stops(dialog);
    expect(order.map((b) => b.name.split(' ')[0]).filter((n) => !/^(close-btn|today-card|surprise-btn|level-row|own-tile)$/.test(n))).toEqual(['aim-info', '', 'aim-range', 'aim-step', 'aim-field', 'aim-step', 'aim-find']);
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
    // the number is the rating's explanation, as it was
    await page.locator('.topbar .score-btn').tap();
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

  test('Paste opens the Import dialog with its text box focused; the menu row’s Import opens it as before', async ({ page }) => {
    await openApp(page);
    const dialog = await openMenu(page);
    await dialog.getByRole('button', { name: /^Paste/ }).tap();
    await expect(dialog).toHaveCount(0);
    const io = page.getByRole('dialog', { name: 'Import a puzzle' });
    await expect(io).toBeVisible();
    await expect(io.locator('textarea')).toBeFocused();
    // ready for the paste: what is typed lands in the box, and Load opens it
    await page.keyboard.insertText(EASY.replace(/\./g, '0'));
    await expect(io.locator('textarea')).toHaveValue(EASY.replace(/\./g, '0'));
    await page.keyboard.press('Escape');
    await expect(io).toHaveCount(0);
    await page.locator('.menu-row button', { hasText: 'Import' }).tap();
    await expect(io).toBeVisible();
    await expect(io.locator('textarea')).not.toBeFocused();
    await expect(io.locator('textarea')).toHaveValue('');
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
    // the same refusal as the Import dialog's button gives, under the tiles and in view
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
    // what the scan reads is said over the picture, as the Import dialog says it
    await expect(dialog.locator('.dialog-note')).toContainText('Printed puzzles: a newspaper, a book, a screen. Fill the frame with the grid');
    await expect(tile).toBeDisabled();
    expect(await overflow(dialog)).toEqual([]);
    await view.getByRole('button', { name: 'Cancel', exact: true }).tap();
    await expect(view).toHaveCount(0);
    await expect(tile).toBeEnabled();
  });

  test('a camera that cannot be opened says so under the tiles, in the words the Import dialog uses', async ({ page }) => {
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
