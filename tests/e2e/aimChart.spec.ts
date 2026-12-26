/**
 * The chart behind the ⓘ of "Aim for a rating" in a real browser on the
 * production build (src/ui/AimChart.tsx, docs/new-game.md; the owner,
 * December 2026: "Maybe have an (i) button [on] the aim where you can see
 * the normal curve over which the difficulty label matches with rating"):
 * it opens in place, under the part's controls, so nothing above it
 * moves, and is brought into view; a row a level on the dial's own scale,
 * each row's curve, median and allowed stretch where the measurement puts
 * them, the aim one line through all; closed by its own button, the view
 * and the focus go back to the ⓘ; the same figures as sentences for a
 * screen reader; every look; every main phone, a laptop, a 320 px phone
 * and one zoomed to 200%, in three languages.
 */
import { test, expect, Locator } from '@playwright/test';
import { openApp, openAim, placeOf, slider, level, overflow } from './aimMenu';

test.use({ serviceWorkers: 'block' });

test.describe('the chart behind the ⓘ', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  /** the chart's rows as they are drawn: where the stretch, the median and the aim's line stand along each plot, as shares of its width */
  const drawn = (aim: Locator) =>
    aim.locator('.aim-chart').evaluate((chart) => {
      const line = chart.querySelector('.spread-aim')!.getBoundingClientRect();
      return [...chart.querySelectorAll<HTMLElement>('.spread-row')].map((row) => {
        const plot = row.querySelector('.spread-plot')!.getBoundingClientRect();
        const at = (x: number) => (x - plot.left) / plot.width;
        const stretch = row.querySelector('.spread-stretch')!.getBoundingClientRect();
        const median = row.querySelector('.spread-median')!.getBoundingClientRect();
        const curve = row.querySelector<SVGPathElement>('.spread-line')!;
        return {
          level: row.dataset.level,
          name: row.querySelector('.spread-name')!.textContent,
          nums: row.querySelector('.spread-nums')!.textContent,
          stretch: [at(stretch.left), at(stretch.right)],
          median: at(median.left + median.width / 2),
          aim: at(line.left + line.width / 2),
          crossed: line.top <= plot.top && line.bottom >= plot.bottom,
          curve: { length: curve.getTotalLength(), stroke: getComputedStyle(curve).stroke, fill: getComputedStyle(row.querySelector('.spread-area')!).fill },
          dot: getComputedStyle(row.querySelector('.level-dot')!).backgroundColor
        };
      });
    });

  test('opens in place: a row a level on the dial’s scale, its curve, its median, its stretch, and the aim as one line through all', async ({ page }) => {
    await openApp(page);
    const { dialog, aim } = await openAim(page);
    const info = aim.getByRole('button', { name: 'Where each level’s ratings lie' });
    await expect(info).toHaveAttribute('aria-expanded', 'false');
    await expect(aim.locator('.aim-chart')).toHaveCount(0);
    await info.click();
    await expect(info).toHaveAttribute('aria-expanded', 'true');
    const chart = aim.getByRole('figure', { name: 'Where each level’s ratings lie' });
    await expect(chart).toBeVisible();
    expect(await info.getAttribute('aria-controls')).toBe(await chart.getAttribute('id'));
    // in the part itself, under its controls, the last of it: no second dialog, and nothing over it to push down
    await expect(page.getByRole('dialog')).toHaveCount(1);
    expect(await chart.evaluate((c) => c.parentElement === c.closest('section') && c.previousElementSibling!.classList.contains('aim-set') && c.nextElementSibling === null)).toBe(true);

    const rows = await drawn(aim);
    expect(rows.map((r) => r.name)).toEqual(['Easy', 'Medium', 'Hard', 'Unfair', 'Extreme']);
    // the figures of the measurement, as the data file has them
    expect(rows.map((r) => r.nums)).toEqual(['median 320 · 200 to 500', 'median 480 · 300 to 890', 'median 832 · 420 to 1570', 'median 1360 · 700 to 1800', 'median 2578 · 1800 to 4000+']);
    const stretches = [[200, 500], [300, 890], [420, 1570], [700, 1800], [1800, 4000]];
    const medians = [320, 480, 832, 1360, 2578];
    rows.forEach((r, i) => {
      expect(Math.abs(r.stretch[0] - placeOf(stretches[i][0])), `${r.name}: the stretch starts`).toBeLessThan(0.005);
      expect(Math.abs(r.stretch[1] - placeOf(stretches[i][1])), `${r.name}: the stretch ends`).toBeLessThan(0.005);
      expect(Math.abs(r.median - placeOf(medians[i])), `${r.name}: the median`).toBeLessThan(0.005);
      // the aim, 500 now, is one line through every row
      expect(Math.abs(r.aim - placeOf(500)), `${r.name}: the aim`).toBeLessThan(0.005);
      expect(r.crossed, `${r.name}: crossed by the aim's line`).toBe(true);
      // a curve is drawn, in the level's colour, which is its dot's and no other row's
      expect(r.curve.length).toBeGreaterThan(40);
      expect(r.curve.stroke).toBe(r.dot);
      expect(r.curve.fill).toBe(r.dot);
    });
    expect(new Set(rows.map((r) => r.dot)).size).toBe(5);
    await expect(chart.locator('.spread-aim b')).toHaveText('500');
    await expect(chart.locator('.spread-axis span')).toHaveText(['200', '300', '500', '1000', '2000', '4000+']);
    await expect(chart.locator('.spread-key span')).toHaveText(['median', 'what the dial lights', 'your aim']);

    // the line follows the aim, and the level chosen is marked
    await level(aim, 'Unfair').check();
    await slider(aim).focus();
    await page.keyboard.press('End');
    const moved = await drawn(aim);
    for (const r of moved) expect(Math.abs(r.aim - placeOf(1800))).toBeLessThan(0.005);
    await expect(chart.locator('.spread-aim b')).toHaveText('1800');
    await expect(chart.locator('.spread-row.chosen')).toHaveAttribute('data-level', 'Unfair');
    await level(aim, 'Any').check();
    await slider(aim).focus();
    await page.keyboard.press('End');
    await expect(chart.locator('.spread-aim b')).toHaveText('4000+');
    await expect(chart.locator('.spread-row.chosen')).toHaveCount(0);

    // its sentences: why the levels overlap, what the dial lights, how near the aim a puzzle found is, where the figures come from
    await expect(chart.locator('p.new-note')).toHaveText([
      'HoDoKu sets the level from the hardest technique it uses and the total score. A puzzle rated Hard can score less than one rated Medium.',
      'With a level chosen, the dial lights where that level’s puzzles are rated, short of the rare ends a search seldom reaches: the aim stays inside it',
      '"Find a puzzle" takes a puzzle rated within 10 of the aim; above 500, within 2% of it',
      'Measured on 100,000 puzzles from sudokUI’s own generator'
    ]);
    // the ⓘ is the part's first stop for the keyboard, before the level; the chart's own button to close it by is the part's last
    await info.focus();
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement!.getAttribute('type'))).toBe('radio');
    const close = chart.getByRole('button', { name: 'Close the chart' });
    await aim.getByRole('button', { name: 'Find a puzzle' }).focus();
    await page.keyboard.press('Tab');
    await expect(close).toBeFocused();
    // and it closes where it opened: by the ⓘ
    await info.click();
    await expect(info).toHaveAttribute('aria-expanded', 'false');
    await expect(aim.locator('.aim-chart')).toHaveCount(0);
    await expect(dialog).toBeVisible();
    // or by its own button, and the focus goes back to the ⓘ that opened it
    await info.click();
    await close.click();
    await expect(aim.locator('.aim-chart')).toHaveCount(0);
    await expect(info).toHaveAttribute('aria-expanded', 'false');
    await expect(info).toBeFocused();
    await expect(dialog).toBeVisible();
  });

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 393, height: 852 }, hasTouch: true, isMobile: true });

    /** where the part's controls stand in the menu, whatever it is scrolled to, and what of it is in view */
    const places = (page: import('@playwright/test').Page) =>
      page.locator('.modal.new-dialog').evaluate((d) => {
        const view = d.getBoundingClientRect();
        const bottom = Math.min(view.bottom, innerHeight);
        const at = (sel: string) => {
          const el = d.querySelector(sel);
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { top: Math.round((r.top - view.top + d.scrollTop) * 2) / 2, height: Math.round(r.height * 2) / 2, seenTop: r.top - view.top, seenBottom: bottom - r.bottom };
        };
        return { scroll: d.scrollTop, room: bottom - view.top, info: at('.aim-info'), chips: at('.aim-levels'), dial: at('.aim-dial'), stepper: at('.aim-stepper'), line: at('.aim-line'), find: at('.aim-find'), chart: at('.aim-chart'), own: at('.own-tiles') };
      });
    /** every call of scrollIntoView on the page, with how it was asked to move */
    const watchScrolls = (page: import('@playwright/test').Page) =>
      page.addInitScript(() => {
        const asked: string[] = [];
        (window as unknown as { __asked: string[] }).__asked = asked;
        const real = Element.prototype.scrollIntoView;
        Element.prototype.scrollIntoView = function (this: Element, arg?: boolean | ScrollIntoViewOptions) {
          const o = typeof arg === 'object' ? arg : {};
          asked.push(`${(this.getAttribute('class') ?? '').split(' ')[0]} ${o.block ?? ''} ${o.behavior ?? ''}`.trim());
          return real.call(this, arg);
        };
      });
    const asked = (page: import('@playwright/test').Page) => page.evaluate(() => (window as unknown as { __asked: string[] }).__asked.filter((a) => a.startsWith('aim-')));

    test('it opens under the controls, so nothing above it moves, and is brought into view, only as far as that takes; its own button closes it and gives the view and the focus back to the ⓘ', async ({ page }) => {
      await watchScrolls(page);
      await openApp(page);
      const { aim } = await openAim(page);
      const info = aim.locator('.aim-info');
      await info.scrollIntoViewIfNeeded();
      const before = await places(page);
      expect(before.chart).toBeNull();
      await info.tap();
      const chart = aim.locator('.aim-chart');
      await expect(chart).toBeVisible();
      // gliding there, as the player has not asked for less motion
      expect(await asked(page)).toEqual(['aim-chart nearest smooth']);
      await expect.poll(async () => (await places(page)).chart!.seenTop).toBeLessThan(before.room - 200);
      await expect.poll(async () => {
        const a = (await places(page)).scroll;
        await page.waitForTimeout(120);
        return (await places(page)).scroll === a;
      }).toBe(true);
      const open = await places(page);
      // nothing of the part's controls has moved in the menu: the chart came under them
      for (const part of ['info', 'chips', 'dial', 'stepper', 'line', 'find'] as const) expect(open[part]!.top, part).toBe(before[part]!.top);
      expect(open.chart!.top).toBeGreaterThanOrEqual(open.find!.top + open.find!.height + 8);
      expect(open.own!.top).toBeGreaterThan(before.own!.top + open.chart!.height);
      // in view from its top; and the menu has scrolled no further than that takes: the chart whole with a little room under it, or, higher than the screen, its top at the top
      expect(open.chart!.seenTop).toBeGreaterThanOrEqual(0);
      expect(open.scroll).toBeGreaterThan(before.scroll);
      if (open.chart!.height + 24 <= open.room) {
        expect(open.chart!.seenBottom).toBeGreaterThanOrEqual(0);
        expect(open.chart!.seenBottom).toBeLessThanOrEqual(13);
      } else expect(open.chart!.seenTop).toBeLessThanOrEqual(13);
      // its own button, a finger's size, closes it: the focus is the ⓘ's again, and the ⓘ is in view
      const close = chart.getByRole('button', { name: 'Close the chart' });
      const size = (await close.boundingBox())!;
      expect(size.width).toBeGreaterThanOrEqual(44);
      expect(size.height).toBeGreaterThanOrEqual(44);
      await close.tap();
      await expect(chart).toHaveCount(0);
      await expect(info).toBeFocused();
      await expect(info).toBeInViewport({ ratio: 1 });
      expect(await asked(page)).toEqual(['aim-chart nearest smooth', 'aim-info nearest smooth']);
      const closed = await places(page);
      for (const part of ['info', 'chips', 'dial', 'stepper', 'line', 'find', 'own'] as const) expect(closed[part]!.top, part).toBe(before[part]!.top);
      // closed by the ⓘ itself, which is in view and has the focus, nothing is moved
      await info.tap();
      await expect(chart).toBeVisible();
      await info.scrollIntoViewIfNeeded();
      await info.tap();
      await expect(chart).toHaveCount(0);
      expect(await asked(page)).toEqual(['aim-chart nearest smooth', 'aim-info nearest smooth', 'aim-chart nearest smooth']);
    });

    test('where the player asked for less motion, it is in view at once: nothing glides', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await watchScrolls(page);
      await openApp(page);
      const { aim } = await openAim(page);
      const info = aim.locator('.aim-info');
      await info.scrollIntoViewIfNeeded();
      const before = await places(page);
      await info.tap();
      await expect(aim.locator('.aim-chart')).toBeVisible();
      const at = await places(page);
      expect(at.scroll).toBeGreaterThan(before.scroll);
      expect(await asked(page)).toEqual(['aim-chart nearest auto']);
      await page.waitForTimeout(300);
      expect((await places(page)).scroll).toBe(at.scroll);
      await aim.getByRole('button', { name: 'Close the chart' }).tap();
      await expect(info).toBeFocused();
      expect(await asked(page)).toEqual(['aim-chart nearest auto', 'aim-info nearest auto']);
    });

    test('on a tall phone the chart stays inside the real scrolling menu', async ({ page }) => {
      await page.setViewportSize({ width: 393, height: 1800 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await openApp(page);
      const { aim } = await openAim(page);
      await aim.locator('.aim-info').tap();
      await expect(aim.locator('.aim-chart')).toBeInViewport({ ratio: 1 });
      const open = await places(page);
      expect(open.chart!.seenTop).toBeGreaterThanOrEqual(0);
      expect(open.chart!.seenBottom).toBeGreaterThanOrEqual(0);
    });

    test('a chart that is in view where it opens moves nothing', async ({ page }) => {
      // Give the whole menu room, including the extra HoDoKu label. Removing
      // max-height can put both ends of a centred menu outside the viewport.
      await page.setViewportSize({ width: 393, height: 3000 });
      await openApp(page);
      const { aim } = await openAim(page);
      const before = await places(page);
      await aim.locator('.aim-info').tap();
      await expect(aim.locator('.aim-chart')).toBeVisible();
      await page.waitForTimeout(400);
      const open = await places(page);
      expect(open.scroll).toBe(before.scroll);
      expect(open.chart!.seenBottom).toBeGreaterThanOrEqual(0);
    });
  });

  test('for a screen reader the same figures are a sentence a level, and the drawing is not read', async ({ page }) => {
    await openApp(page);
    const { aim } = await openAim(page);
    await aim.getByRole('button', { name: 'Where each level’s ratings lie' }).click();
    const chart = aim.getByRole('figure');
    await expect(chart.locator('.spread')).toHaveAttribute('aria-hidden', 'true');
    await expect(chart.getByRole('listitem')).toHaveText([
      'Easy: most puzzles are rated 222 to 408, half of them under 320. The aim can be set from 200 to 500',
      'Medium: most puzzles are rated 370 to 662, half of them under 480. The aim can be set from 300 to 890',
      'Hard: most puzzles are rated 576 to 1246, half of them under 832. The aim can be set from 420 to 1570',
      'Unfair: most puzzles are rated 920 to 1710, half of them under 1360. The aim can be set from 700 to 1800',
      'Extreme: most puzzles are rated 1912 to 4882, half of them under 2578. The aim can be set from 1800 to 4000 or above'
    ]);
    // nothing of the drawing is in the tree a screen reader walks
    await expect(chart.getByText('what the dial lights')).toHaveCount(1);
    expect(await chart.locator('.spread').evaluate((s) => s.querySelectorAll('button, a, input, [tabindex]').length)).toBe(0);
  });

  for (const theme of ['dark', 'light', 'rose', 'forest', 'christmas']) {
    test(`in the ${theme} look: every name and figure at 4.5:1 on the chart’s ground, every curve and bar apart from it`, async ({ page }) => {
      await openApp(page, { settings: { theme } });
      const { aim } = await openAim(page);
      await aim.getByRole('button', { name: 'Where each level’s ratings lie' }).click();
      const seen = await aim.locator('.aim-chart').evaluate((chart) => {
        const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
        const lum = (c: string) => {
          const [r, g, b] = rgb(c).map((v) => {
            const s = v / 255;
            return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const ratio = (a: string, b: string) => {
          const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
          return (hi + 0.05) / (lo + 0.05);
        };
        const ground = getComputedStyle(chart).backgroundColor;
        const text = [...chart.querySelectorAll<HTMLElement>('.aim-chart-title, .spread-name, .spread-nums, .spread-axis span, .spread-key span, p.new-note')].map((el) => ({
          what: `${el.className} ${el.textContent!.slice(0, 16)}`,
          ratio: ratio(getComputedStyle(el).color, ground)
        }));
        const flag = chart.querySelector<HTMLElement>('.spread-aim b')!;
        const marks = [...chart.querySelectorAll<HTMLElement>('.spread-row')].map((row) => ({
          level: row.dataset.level,
          curve: ratio(getComputedStyle(row.querySelector('.spread-line')!).stroke, ground),
          bar: ratio(getComputedStyle(row.querySelector('.spread-stretch')!).backgroundColor, ground),
          median: ratio(getComputedStyle(row.querySelector('.spread-median')!).backgroundColor, ground)
        }));
        return {
          text,
          marks,
          flag: ratio(getComputedStyle(flag).color, getComputedStyle(flag).backgroundColor),
          line: ratio(getComputedStyle(chart.querySelector('.spread-aim')!).backgroundColor, ground)
        };
      });
      for (const t of seen.text) expect(t.ratio, t.what).toBeGreaterThanOrEqual(4.5);
      for (const m of seen.marks) {
        expect(m.curve, `${m.level}: the curve`).toBeGreaterThanOrEqual(1.7);
        expect(m.bar, `${m.level}: the bar`).toBeGreaterThanOrEqual(1.7);
        expect(m.median, `${m.level}: the median`).toBeGreaterThanOrEqual(4.5);
      }
      expect(seen.flag).toBeGreaterThanOrEqual(4.5);
      expect(seen.line).toBeGreaterThanOrEqual(3);
      // and the dial under it: its figures and its needle on the dialog's ground
      const dial = await aim.locator('.aim-dial').evaluate((d) => {
        const ground = getComputedStyle(d.closest('.modal')!).backgroundColor;
        return { ground, figure: getComputedStyle(d.querySelector('.aim-figure')!).fill, needle: getComputedStyle(d.querySelector('.aim-needle')!).stroke };
      });
      expect(dial.figure).not.toBe(dial.ground);
      expect(dial.needle).not.toBe(dial.ground);
    });
  }
});

test.describe('on the main phones', () => {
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
        test(`${lang}: the ⓘ a finger’s size, the chart inside the dialog, a row’s name and figures apart, the axis’ figures apart`, async ({ page }) => {
          await openApp(page, { lang });
          const { dialog, aim } = await openAim(page, lang);
          const info = (await aim.locator('.aim-info').boundingBox())!;
          expect(info.width).toBeGreaterThanOrEqual(44);
          expect(info.height).toBeGreaterThanOrEqual(44);
          // the chart: a row's name and its figures side by side, never over each other, the plot the chart's whole width
          await aim.locator('.aim-info').tap();
          await expect(aim.locator('.aim-chart')).toBeVisible();
          expect(await overflow(dialog)).toEqual([]);
          // under the part's controls, from the menu's left edge to its right, and brought into view; its own button a finger's size
          const [chart, find, close] = await Promise.all(['.aim-chart', '.aim-find', '.aim-chart-close'].map(async (sel) => (await aim.locator(sel).boundingBox())!));
          expect(chart.y).toBeGreaterThanOrEqual(find.y + find.height + 8);
          expect(Math.abs(chart.x - find.x)).toBeLessThanOrEqual(0.5);
          expect(Math.abs(chart.x + chart.width - (find.x + find.width))).toBeLessThanOrEqual(0.5);
          expect(close.width).toBeGreaterThanOrEqual(44);
          expect(close.height).toBeGreaterThanOrEqual(44);
          await expect(aim.locator('.aim-chart-title')).toBeInViewport({ ratio: 1 });
          // its title's last line is no single word left over, and stands clear of the button
          const title = (await aim.locator('.aim-chart-title').boundingBox())!;
          expect(title.x + title.width).toBeLessThanOrEqual(close.x + 0.5);
          const heads = await aim.locator('.spread-head').evaluateAll((all) =>
            all.map((h) => {
              const [name, nums] = [h.querySelector('.spread-name')!.getBoundingClientRect(), h.querySelector('.spread-nums')!.getBoundingClientRect()];
              return { apart: name.right <= nums.left + 0.5 || name.bottom <= nums.top + 0.5, size: parseFloat(getComputedStyle(h.querySelector('.spread-nums')!).fontSize) };
            })
          );
          expect(heads).toHaveLength(5);
          for (const h of heads) {
            expect(h.apart).toBe(true);
            expect(h.size).toBeGreaterThanOrEqual(11);
          }
          const plot = (await aim.locator('.spread-plot').first().boundingBox())!;
          expect(plot.width).toBeGreaterThanOrEqual(width - 32 - 32 - 32);
          // the axis' figures do not run into each other
          const axis = await aim.locator('.spread-axis span').evaluateAll((all) => all.map((s) => s.getBoundingClientRect()).map((r) => [r.left, r.right]));
          for (let i = 1; i < axis.length; i++) expect(axis[i][0], `axis figure ${i}`).toBeGreaterThanOrEqual(axis[i - 1][1] + 2);
        });
      }
    });
  }

  test.describe('1280x800', () => {
    test.use({ viewport: { width: 1280, height: 800 } });

    for (const lang of ['en', 'nb', 'es'] as const) {
      test(`${lang}: a laptop: nothing past the dialog’s edge`, async ({ page }) => {
        await openApp(page, { lang });
        const { dialog, aim } = await openAim(page, lang);
        await aim.locator('.aim-info').click();
        await expect(aim.locator('.aim-chart')).toBeVisible();
        expect(await overflow(dialog)).toEqual([]);
      });
    }
  });
});

test.describe('on a narrow and a zoomed phone', () => {
  for (const [width, height, what] of [
    [320, 568, 'a 320 px phone'],
    [160, 284, 'a 320 px phone zoomed to 200%']
  ] as const) {
    test.describe(what, () => {
      test.use({ viewport: { width, height }, hasTouch: true, isMobile: true });

      for (const lang of ['en', 'nb', 'es'] as const) {
        test(`${lang}: no sideways scroll, nothing past the dialog’s edge, the chart readable`, async ({ page }) => {
          await openApp(page, { lang });
          const { dialog, aim } = await openAim(page, lang);
          await aim.locator('.aim-info').tap();
          await expect(aim.locator('.aim-chart')).toBeVisible();
          expect(await overflow(dialog)).toEqual([]);
          // the chart's words at a size to read, its rows' names whole
          const sizes = await aim.locator('.aim-chart').evaluate((c) => [...c.querySelectorAll<HTMLElement>('.spread-name, .spread-nums, .spread-axis span, .spread-key span, p.new-note')].map((el) => parseFloat(getComputedStyle(el).fontSize)));
          expect(Math.min(...sizes)).toBeGreaterThanOrEqual(10.5);
          // the axis' figures, four of the six here (300 has no room beside 200, nor 2000 beside 4000+) or the two ends a zoomed phone has room for, none run into the next
          const axis = await aim.locator('.spread-axis span').evaluateAll((all) => all.map((s) => s.getBoundingClientRect()).filter((r) => r.width > 0).map((r) => [r.left, r.right]));
          expect(axis).toHaveLength(width >= 320 ? 4 : 2);
          // the first stands at the plot's left edge and the last at its right, inside the chart
          const plot = (await aim.locator('.spread-plot').first().boundingBox())!;
          expect(Math.abs(axis[0][0] - plot.x)).toBeLessThanOrEqual(0.5);
          expect(Math.abs(axis[axis.length - 1][1] - (plot.x + plot.width))).toBeLessThanOrEqual(0.5);
          for (let i = 1; i < axis.length; i++) expect(axis[i][0], `axis figure ${i}`).toBeGreaterThanOrEqual(axis[i - 1][1] + 2);
          await dialog.evaluate((d) => d.scrollTo(0, d.scrollHeight));
          expect(await dialog.evaluate((d) => d.scrollLeft)).toBe(0);
        });
      }
    });
  }
});
