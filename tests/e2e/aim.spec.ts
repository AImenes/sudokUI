/**
 * "Aim for a rating", in the New game menu, in a real
 * browser on the production build (src/ui/AimForRating.tsx,
 * docs/new-game.md; the owner, December 2026: "a desired rating function
 * that lets you set a difficulty wish and rating", "an interactive way on
 * the speedometer ... a drag and drop function", "make sure impossible
 * combos are not allowed"). What the scale, the stretches, the clamp and
 * the search's matching are is tests/aim.test.ts and
 * tests/aimSearch.test.ts; here, how it is drawn and worked:
 *
 * - the level's chips, a radio group on a grid of equal columns that
 *   reach both edges of the part, and what a level does to the dial;
 * - the dial's figures, all one distance from the track, clear of its
 *   ticks and inside the ring the keyboard's focus draws;
 * - the needle dragged with a mouse and with a finger, a tap on the track,
 *   and a touch beside the track scrolling the dialog as anywhere else;
 * - the slider by the keyboard, the number field with − and +, and a
 *   typed number brought to the nearest end with a line saying why;
 * - on every main phone, a laptop, a 320 px phone and one zoomed to 200%,
 *   in three languages.
 *
 * The chart behind the ⓘ is tests/e2e/aimChart.spec.ts, the search
 * tests/e2e/aimSearch.spec.ts.
 */
import { test, expect } from '@playwright/test';
import { openApp, openAim, LOW, TOP, onDial, near, slider, field, rating, level, overflow, expectChipGrid, dialMarks, expectDialMarks } from './aimMenu';
import type { Locator, Page } from '@playwright/test';

test.use({ serviceWorkers: 'block' });

test.describe('the controls', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('are a radio group of levels, Any first, a slider and a number field with its steps, each named', async ({ page }) => {
    await openApp(page);
    const { dialog, aim } = await openAim(page);
    const headings = dialog.getByRole('heading', { level: 4 });
    const sections = ['Today', 'Pick a level', 'sudokUI puzzles', 'Aim for a rating', 'Your own puzzle'];
    await expect(headings).toHaveCount(sections.length);
    for (const [index, name] of sections.entries()) await expect(headings.nth(index)).toHaveAccessibleName(name);
    const group = aim.getByRole('radiogroup', { name: 'Level' });
    await expect(group.getByRole('radio')).toHaveCount(6);
    expect(await group.locator('label').allInnerTexts()).toEqual(['Any', 'Easy', 'Medium', 'Hard', 'Unfair', 'Extreme']);
    await expect(level(aim, 'Any')).toBeChecked();
    // every chip has its dot: a level's in the colour the list above gives the level, Any's in the neutral ink the dial lights the whole scale with
    const dots = await group.locator('label').evaluateAll((all) => all.map((l) => getComputedStyle(l.querySelector('.level-dot')!).backgroundColor));
    const rows = await dialog.locator('.level-rows > li > .level-row .level-dot').evaluateAll((all) => all.map((d) => getComputedStyle(d).backgroundColor));
    const whole = await aim.locator('.aim-lit').evaluate((p) => getComputedStyle(p).stroke);
    expect(dots).toEqual([whole, ...rows]);
    expect(new Set(dots).size).toBe(6);

    await expect(slider(aim)).toHaveAttribute('aria-valuetext', 'Any level, 500');
    await expect(slider(aim)).toHaveAttribute('min', '200');
    await expect(slider(aim)).toHaveAttribute('max', '4000');
    await expect(slider(aim)).toHaveAttribute('step', '10');
    await expect(field(aim)).toHaveValue('500');
    await expect(aim.getByRole('button', { name: '10 lower' })).toBeVisible();
    await expect(aim.getByRole('button', { name: '10 higher' })).toBeVisible();
    await expect(aim.locator('.aim-line')).toHaveText('Any level: an aim from 200 to 4000+');
    // the scale's figures: round ratings, from its start to the end that stands for all above it
    await expect(aim.locator('.aim-figure')).toHaveText(['200', '300', '500', '1000', '2000', '4000+']);
    // each clear of the ticks and one distance from the track, the two ends' under the ends of the track as mirror images
    const { ticks } = await expectDialMarks(aim);
    // the track's two ends are their own marks: a tick for every other round rating
    expect(ticks).toHaveLength(11);
    // the dial is a drawing for the eye: the slider says it all
    await expect(aim.locator('.aim-svg')).toHaveAttribute('aria-hidden', 'true');
  });

  test('a level lights its stretch on the dial in its colour, and holds the slider, the line and the needle to it', async ({ page }) => {
    await openApp(page);
    const { dialog, aim } = await openAim(page);
    const lit = () =>
      aim.locator('.aim-lit').evaluate((p) => {
        const path = p as SVGPathElement;
        const [a, b] = [path.getPointAtLength(0), path.getPointAtLength(path.getTotalLength())];
        return { stroke: getComputedStyle(p).stroke, from: [a.x, a.y], to: [b.x, b.y] };
      });
    /** the ends of the lit stretch as ratings, read back from the drawing */
    const ends = async () => {
      const l = await lit();
      return [l.from, l.to].map(([x, y]) => {
        const deg = 180 - (Math.atan2(146 - y, x - 150) * 180) / Math.PI;
        return Math.round((LOW * Math.pow(TOP / LOW, deg / 180)) / 10) * 10;
      });
    };
    // no level: the whole scale, in a neutral ink
    expect(await ends()).toEqual([200, 4000]);
    const neutral = (await lit()).stroke;

    await level(aim, 'Hard').check();
    await expect(slider(aim)).toHaveAttribute('min', '420');
    await expect(slider(aim)).toHaveAttribute('max', '1570');
    await expect(slider(aim)).toHaveAttribute('aria-valuetext', 'Hard, 500');
    await expect(aim.locator('.aim-line')).toHaveText('Hard: an aim from 420 to 1570');
    expect(await ends()).toEqual([420, 1570]);
    const hard = (await lit()).stroke;
    expect(hard).not.toBe(neutral);
    expect(hard).toBe(await dialog.locator('.level-row[data-level="Hard"] .level-dot').evaluate((d) => getComputedStyle(d).backgroundColor));
    // the lit stretch stands out from the track under it
    expect(hard).not.toBe(await aim.locator('.aim-track').evaluate((p) => getComputedStyle(p).stroke));

    // 500 is a Hard rating and an Easy one, the highest; no Extreme puzzle is rated so
    await level(aim, 'Easy').check();
    expect(await rating(aim)).toBe(500);
    expect(await ends()).toEqual([200, 500]);
    await level(aim, 'Extreme').check();
    expect(await rating(aim)).toBe(1800);
    await expect(field(aim)).toHaveValue('1800');
    await expect(aim.locator('.aim-line')).toHaveText('Extreme: an aim from 1800 to 4000+');
    expect(await ends()).toEqual([1800, 4000]);
    // moved once, the rating stays where the next level allows it
    await level(aim, 'Unfair').check();
    expect(await rating(aim)).toBe(1800);
    // Unfair's stretch opens where a minute's search still finds its puzzles, not at its rarest
    await expect(slider(aim)).toHaveAttribute('min', '700');
    await expect(aim.locator('.aim-line')).toHaveText('Unfair: an aim from 700 to 1800');
    expect(await ends()).toEqual([700, 1800]);
    await level(aim, 'Medium').check();
    expect(await rating(aim)).toBe(890);
    await level(aim, 'Any').check();
    expect(await rating(aim)).toBe(890);
    await expect(slider(aim)).toHaveAttribute('aria-valuetext', 'Any level, 890');

    // the group is one stop for the keyboard, and its arrows choose
    await level(aim, 'Any').focus();
    await page.keyboard.press('ArrowRight');
    await expect(level(aim, 'Easy')).toBeChecked();
    expect(await rating(aim)).toBe(500);
    await page.keyboard.press('ArrowLeft');
    await expect(level(aim, 'Any')).toBeChecked();
    // the chosen chip is marked by more than a colour: a heavier edge
    const edges = await aim.locator('.aim-chip-face').evaluateAll((all) => all.map((f) => getComputedStyle(f).boxShadow));
    expect(edges[0]).not.toBe('none');
    expect(edges.slice(1).every((e) => e === 'none')).toBe(true);
  });
});

test.describe('the needle', () => {
  test.describe('with a mouse', () => {
    test.use({ viewport: { width: 1280, height: 800 } });

    test('is dragged along the track, and a click on the track moves it there', async ({ page }) => {
      await openApp(page);
      const { aim } = await openAim(page);
      const from = await onDial(aim, 500);
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await expect(aim.locator('.aim-dial')).toHaveClass(/dragging/);
      for (const to of [600, 800, 1000, 1400, 2000]) {
        const p = await onDial(aim, to);
        await page.mouse.move(p.x, p.y, { steps: 4 });
        expect(Math.abs((await rating(aim)) - to), `dragged to ${to}`).toBeLessThanOrEqual(near(to));
      }
      await page.mouse.up();
      await expect(aim.locator('.aim-dial')).not.toHaveClass(/dragging/);
      const at = await rating(aim);
      expect(Math.abs(at - 2000)).toBeLessThanOrEqual(near(2000));
      expect(at % 10).toBe(0);
      await expect(field(aim)).toHaveValue(String(at));
      await expect(slider(aim)).toHaveAttribute('aria-valuetext', `Any level, ${at}`);
      // the needle's knob stands where the pointer let go
      const knob = await aim.locator('.aim-knob').boundingBox();
      const rest = await onDial(aim, at);
      expect(Math.abs(knob!.x + knob!.width / 2 - rest.x)).toBeLessThanOrEqual(2);
      expect(Math.abs(knob!.y + knob!.height / 2 - rest.y)).toBeLessThanOrEqual(2);
      // moved away from the dial, nothing follows the pointer
      await page.mouse.move(from.x, from.y);
      expect(await rating(aim)).toBe(at);

      // a click on the track
      const click = await onDial(aim, 300);
      await page.mouse.click(click.x, click.y);
      expect(Math.abs((await rating(aim)) - 300)).toBeLessThanOrEqual(near(300));
      // and the keys carry on from there
      await expect(slider(aim)).toBeFocused();
      const before = await rating(aim);
      await page.keyboard.press('ArrowRight');
      expect(await rating(aim)).toBe(before + 10);
    });

    test('stays inside the stretch of the level chosen, however far the pointer goes', async ({ page }) => {
      await openApp(page);
      const { aim } = await openAim(page);
      await level(aim, 'Hard').check();
      const from = await onDial(aim, 500);
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      const far = await onDial(aim, 3000);
      await page.mouse.move(far.x, far.y, { steps: 6 });
      expect(await rating(aim)).toBe(1570);
      const low = await onDial(aim, 200);
      await page.mouse.move(low.x, low.y, { steps: 6 });
      expect(await rating(aim)).toBe(420);
      // off the dial altogether, under the hub's line: the nearer end
      await page.mouse.move(far.x + 60, far.y + 200, { steps: 3 });
      expect(await rating(aim)).toBe(1570);
      const mid = await onDial(aim, 900);
      await page.mouse.move(mid.x, mid.y, { steps: 6 });
      expect(Math.abs((await rating(aim)) - 900)).toBeLessThanOrEqual(near(900));
      await page.mouse.up();
      await expect(slider(aim)).toHaveAttribute('aria-valuetext', new RegExp('^Hard, \\d+$'));
    });
  });

  test.describe('with a finger', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    /** a finger put down, moved through these points and lifted */
    async function swipe(page: Page, points: { x: number; y: number }[]) {
      const cdp = await page.context().newCDPSession(page);
      const at = (p: { x: number; y: number }) => [{ x: Math.round(p.x), y: Math.round(p.y) }];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(points[0]) });
      // a frame and more between its moves, as a finger gives: the browser hands on one move a frame
      for (const p of points.slice(1)) {
        await page.waitForTimeout(40);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(p) });
      }
      await page.waitForTimeout(40);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await cdp.detach();
    }

    test('is dragged along the track without the dialog scrolling, and a tap on the track moves it there', async ({ page }) => {
      await openApp(page);
      const { dialog, aim } = await openAim(page);
      const top = await dialog.evaluate((d) => d.scrollTop);
      const path = [];
      for (const r of [500, 560, 640, 760, 900, 1100, 1300]) path.push(await onDial(aim, r));
      await swipe(page, path);
      expect(Math.abs((await rating(aim)) - 1300)).toBeLessThanOrEqual(near(1300) + 10);
      expect(await dialog.evaluate((d) => d.scrollTop)).toBe(top);
      // straight up from the track, as a scroll would go: still the needle's, and nothing scrolls
      const start = await onDial(aim, 600);
      await swipe(page, [start, { x: start.x, y: start.y - 30 }, { x: start.x, y: start.y - 70 }, { x: start.x, y: start.y - 110 }]);
      expect(await dialog.evaluate((d) => d.scrollTop)).toBe(top);
      expect(await rating(aim)).not.toBe(1300);

      const tap = await onDial(aim, 2000);
      await page.touchscreen.tap(tap.x, tap.y);
      expect(Math.abs((await rating(aim)) - 2000)).toBeLessThanOrEqual(near(2000) + 10);
      await expect(field(aim)).toHaveValue(String(await rating(aim)));
    });

    test('a touch beside the track is the dialog’s: it scrolls, and the needle stays', async ({ page }) => {
      await openApp(page);
      const { dialog, aim } = await openAim(page);
      // room to scroll either way
      await dialog.evaluate((d) => d.scrollBy(0, -60));
      const top = await dialog.evaluate((d) => d.scrollTop);
      const was = await rating(aim);
      // inside the ring, between the hub and the track
      const inside = await onDial(aim, 850, 40);
      await swipe(page, [inside, { x: inside.x, y: inside.y - 20 }, { x: inside.x, y: inside.y - 50 }, { x: inside.x, y: inside.y - 80 }]);
      await expect.poll(() => dialog.evaluate((d) => d.scrollTop)).toBeGreaterThan(top + 30);
      expect(await rating(aim)).toBe(was);
      // what takes hold of a finger is the ring alone, and it alone refuses the browser's gestures
      const grip = await aim.locator('.aim-grip').evaluate((g) => ({ touch: getComputedStyle(g).touchAction, clip: getComputedStyle(g).clipPath.slice(0, 8) }));
      expect(grip).toEqual({ touch: 'none', clip: 'polygon(' });
      const hit = async (p: { x: number; y: number }) => page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.getAttribute('class') ?? '', p);
      expect(await hit(await onDial(aim, 850))).toBe('aim-grip');
      expect(await hit(await onDial(aim, 850, 40))).not.toBe('aim-grip');
      // a finger's width of ring: 44 px or more across
      const ring = await aim.locator('.aim-svg').evaluate((s) => (52 * s.getBoundingClientRect().width) / 300);
      expect(ring).toBeGreaterThanOrEqual(44);
    });
  });
});

test.describe('by the keyboard', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('the slider: arrows by ten, PageUp and PageDown by a hundred, Home and End, never past the level’s stretch', async ({ page }) => {
    await openApp(page);
    const { aim } = await openAim(page);
    await slider(aim).focus();
    const press = async (key: string, to: number) => {
      await page.keyboard.press(key);
      expect(await rating(aim), key).toBe(to);
    };
    await press('ArrowRight', 510);
    await press('ArrowUp', 520);
    await press('ArrowLeft', 510);
    await press('ArrowDown', 500);
    await press('PageUp', 600);
    await press('PageUp', 700);
    await press('PageDown', 600);
    await expect(field(aim)).toHaveValue('600');
    await press('End', 4000);
    await expect(slider(aim)).toHaveAttribute('aria-valuetext', 'Any level, 4000 or above');
    // the scale's end: the number with its + beside it
    await expect(field(aim)).toHaveValue('4000');
    await expect(aim.locator('.aim-plus')).toHaveText('+');
    await press('ArrowRight', 4000);
    await press('PageUp', 4000);
    await press('ArrowLeft', 3990);
    await expect(aim.locator('.aim-plus')).toHaveCount(0);
    await press('Home', 200);
    await press('ArrowLeft', 200);
    await press('PageDown', 200);

    await level(aim, 'Hard').check();
    await slider(aim).focus();
    expect(await rating(aim)).toBe(420);
    await press('End', 1570);
    await expect(slider(aim)).toHaveAttribute('aria-valuetext', 'Hard, 1570');
    await press('ArrowRight', 1570);
    await press('PageDown', 1470);
    await press('PageUp', 1570);
    await press('Home', 420);
    await press('PageDown', 420);
    await press('PageUp', 520);
    // the focus shows on the dial: a ring around the drawing, and every figure of the scale inside it, none cut through
    const marks = await dialMarks(aim);
    expect(marks.ring.style).toBe('solid');
    expect(marks.ring.offset).toBeGreaterThanOrEqual(0);
    await expect(aim.locator('.aim-figure')).toHaveCount(6);
    const boxes = await aim.locator('.aim-figure').evaluateAll((all) => all.map((f) => f.getBoundingClientRect()).map((r) => ({ left: r.left, top: r.top, right: r.right, bottom: r.bottom })));
    for (const b of boxes) {
      expect(b.left).toBeGreaterThanOrEqual(marks.box.left);
      expect(b.right).toBeLessThanOrEqual(marks.box.right);
      expect(b.top).toBeGreaterThanOrEqual(marks.box.top);
      expect(b.bottom).toBeLessThanOrEqual(marks.box.bottom + 0.5);
    }
  });

  test('Tab goes through the part in the screen’s order: the level, the slider, lower, the number, higher', async ({ page }) => {
    await openApp(page);
    const { aim } = await openAim(page);
    // the radio group is one stop, at the level chosen
    await level(aim, 'Hard').check();
    await level(aim, 'Hard').focus();
    const seen: string[] = [];
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('Tab');
      seen.push(await page.evaluate(() => `${document.activeElement!.getAttribute('role') ?? document.activeElement!.getAttribute('type') ?? document.activeElement!.tagName}: ${document.activeElement!.getAttribute('aria-label') ?? (document.activeElement!.textContent ?? '').trim()}`));
    }
    expect(seen).toEqual(['range: Rating to aim for', 'BUTTON: 10 lower', 'text: Rating', 'BUTTON: 10 higher']);
  });

  test('the number field: a typed number is taken on Enter and on leaving, in tens; one outside the level is brought to the nearest end, with a line saying what the level allows', async ({ page }) => {
    await openApp(page);
    const { aim } = await openAim(page);
    await level(aim, 'Hard').check();
    const line = aim.locator('.aim-line');
    await field(aim).fill('1900');
    // nothing moves while it is typed
    expect(await rating(aim)).toBe(500);
    await field(aim).press('Enter');
    expect(await rating(aim)).toBe(1570);
    await expect(field(aim)).toHaveValue('1570');
    await expect(line).toHaveText('1900 is outside Hard: an aim there runs from 420 to 1570');
    await expect(line).toHaveAttribute('role', 'status');
    await expect(line).toHaveClass(/brought/);
    // the needle comes to the end of the lit stretch
    const end = await onDial(aim, 1570);
    await expect
      .poll(async () => {
        const knob = (await aim.locator('.aim-knob').boundingBox())!;
        return Math.hypot(knob.x + knob.width / 2 - end.x, knob.y + knob.height / 2 - end.y);
      })
      .toBeLessThanOrEqual(2);

    await field(aim).fill('100');
    await aim.getByRole('button', { name: '10 higher' }).focus();
    expect(await rating(aim)).toBe(420);
    await expect(line).toHaveText('100 is outside Hard: an aim there runs from 420 to 1570');
    // a number the level allows: taken in tens, and the line is the level's own again
    await field(aim).fill('703');
    await field(aim).press('Enter');
    expect(await rating(aim)).toBe(700);
    await expect(field(aim)).toHaveValue('700');
    await expect(line).toHaveText('Hard: an aim from 420 to 1570');
    await expect(line).not.toHaveClass(/brought/);
    // letters are not taken, and nothing typed changes nothing
    await field(aim).fill('8x5y0');
    await expect(field(aim)).toHaveValue('850');
    await field(aim).press('Enter');
    expect(await rating(aim)).toBe(850);
    await field(aim).fill('');
    await field(aim).press('Enter');
    expect(await rating(aim)).toBe(850);
    await expect(field(aim)).toHaveValue('850');
    // the arrows step it as they step the slider
    await field(aim).press('ArrowUp');
    expect(await rating(aim)).toBe(860);
    await field(aim).press('ArrowDown');
    await field(aim).press('ArrowDown');
    expect(await rating(aim)).toBe(840);

    // with no level the scale's end takes every number above it, without a word
    await level(aim, 'Any').check();
    await field(aim).fill('9000');
    await field(aim).press('Enter');
    expect(await rating(aim)).toBe(4000);
    await aim.getByRole('button', { name: '10 higher' }).focus();
    await expect(field(aim)).toHaveValue('4000');
    await expect(aim.locator('.aim-plus')).toBeVisible();
    await expect(line).toHaveText('Any level: an aim from 200 to 4000+');
    // under the scale's start, where one puzzle in thousands is rated: brought to it, and the line says so
    for (const typed of ['50', '180', '190']) {
      await field(aim).fill(typed);
      await field(aim).press('Enter');
      expect(await rating(aim)).toBe(200);
      await expect(line).toHaveText(`${typed} is off the scale: it runs from 200 to 4000+`);
      await field(aim).fill('300');
      await field(aim).press('Enter');
    }
    // and under what a level's search reaches: Unfair's rare easy puzzles are not asked for
    await level(aim, 'Unfair').check();
    await field(aim).fill('610');
    await field(aim).press('Enter');
    expect(await rating(aim)).toBe(700);
    await expect(line).toHaveText('610 is outside Unfair: an aim there runs from 700 to 1800');
  });

  test('− and + step by ten and stop at the ends of the stretch', async ({ page }) => {
    await openApp(page);
    const { aim } = await openAim(page);
    await level(aim, 'Easy').check();
    const lower = aim.getByRole('button', { name: '10 lower' });
    const higher = aim.getByRole('button', { name: '10 higher' });
    expect(await rating(aim)).toBe(500);
    await expect(higher).toHaveAttribute('aria-disabled', 'true');
    await expect(lower).not.toHaveAttribute('aria-disabled', 'true');
    // (pressed all the same, as a finger may: nothing moves)
    await higher.click({ force: true });
    expect(await rating(aim)).toBe(500);
    await lower.click();
    await lower.click();
    expect(await rating(aim)).toBe(480);
    await expect(field(aim)).toHaveValue('480');
    await higher.click();
    expect(await rating(aim)).toBe(490);
    await slider(aim).focus();
    await page.keyboard.press('Home');
    await expect(lower).toHaveAttribute('aria-disabled', 'true');
    await lower.click({ force: true });
    expect(await rating(aim)).toBe(200);
    // an end's button keeps the focus it had: it is not switched off under the finger
    await lower.focus();
    await expect(lower).toBeFocused();
  });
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
        test(`${lang}: nothing past the dialog’s edge, a finger’s room on every control, the dial whole and wide`, async ({ page }) => {
          await openApp(page, { lang });
          const { dialog, aim } = await openAim(page, lang);
          expect(await overflow(dialog)).toEqual([]);
          const sizes = await aim.evaluate((part) =>
            [...part.querySelectorAll<HTMLElement>('.aim-chip-face, .aim-step, .aim-field')].map((el) => {
              const r = el.getBoundingClientRect();
              return { what: `${el.className.split(' ')[0]} ${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 16)}`, width: r.width, height: r.height };
            })
          );
          // six chips, lower, the number, higher
          expect(sizes.map((s) => s.what.split(' ')[0])).toEqual([...Array(6).fill('aim-chip-face'), 'aim-step', 'aim-field', 'aim-step']);
          for (const s of sizes) {
            expect(s.height, `${s.what}: height`).toBeGreaterThanOrEqual(44);
            expect(s.width, `${s.what}: width`).toBeGreaterThanOrEqual(44);
          }
          // the dial: as wide as the part lets it be, its figures inside the dialog, the number under it, across the part
          const dial = (await aim.locator('.aim-dial').boundingBox())!;
          expect(dial.width).toBeGreaterThanOrEqual(280);
          const side = (await aim.locator('.aim-side').boundingBox())!;
          expect(side.y).toBeGreaterThanOrEqual(dial.y + dial.height - 0.5);
          expect(side.width).toBeGreaterThanOrEqual(dial.width - 1);
          // the scale's figures never touch each other
          const figures = await aim.locator('.aim-figure').evaluateAll((all) => all.map((f) => f.getBoundingClientRect()).map((r) => [r.left, r.top, r.right, r.bottom]));
          for (let i = 0; i < figures.length; i++) {
            for (let j = i + 1; j < figures.length; j++) {
              const [a, b] = [figures[i], figures[j]];
              expect(a[2] <= b[0] || b[2] <= a[0] || a[3] <= b[1] || b[3] <= a[1], `figures ${i} and ${j}`).toBe(true);
            }
          }
          // no tick strikes through a figure, all one distance from the track, the two ends' under its ends, inside the drawing
          await expectDialMarks(aim);
          // and clear of the number and its buttons, with room between
          const stepper = (await aim.locator('.aim-stepper').boundingBox())!;
          expect(Math.max(...figures.map((f) => f[3]))).toBeLessThanOrEqual(stepper.y - 4);
          // the chips on their grid: three equal columns where the longest name fits one, two where it does not, every row
          // from the part's left edge to its right, the dot and the name alike in every chip
          const grid = await expectChipGrid(aim);
          expect([2, 3]).toContain(grid.columns);
          // English and Spanish have their three columns on every main phone from 375 px, whatever the typeface
          if (lang !== 'nb' && width >= 375) expect(grid.columns).toBe(3);
          // the part's edges are the menu's: where the cards and the list start and end
          const find = (await aim.locator('.aim-find').boundingBox())!;
          expect(Math.abs(grid.left - find.x)).toBeLessThanOrEqual(0.5);
          expect(Math.abs(grid.right - (find.x + find.width))).toBeLessThanOrEqual(0.5);
          const list = (await dialog.locator('.level-rows').boundingBox())!;
          expect(Math.abs(grid.left - list.x)).toBeLessThanOrEqual(0.5);
          expect(Math.abs(grid.right - (list.x + list.width))).toBeLessThanOrEqual(0.5);
        });
      }
    });
  }

  test.describe('1280x800', () => {
    test.use({ viewport: { width: 1280, height: 800 } });

    for (const lang of ['en', 'nb', 'es'] as const) {
      test(`${lang}: a laptop: the number and the line beside the dial, nothing past the dialog’s edge`, async ({ page }) => {
        await openApp(page, { lang });
        const { dialog, aim } = await openAim(page, lang);
        expect(await overflow(dialog)).toEqual([]);
        const dial = (await aim.locator('.aim-dial').boundingBox())!;
        const side = (await aim.locator('.aim-side').boundingBox())!;
        expect(dial.width).toBeGreaterThanOrEqual(299);
        expect(side.x).toBeGreaterThanOrEqual(dial.x + dial.width);
        expect(side.y + side.height / 2).toBeGreaterThan(dial.y);
        expect(side.y + side.height / 2).toBeLessThan(dial.y + dial.height);
        // the chips: one row where the six fit side by side, else two rows of three equal columns; from edge to edge either way
        const grid = await expectChipGrid(aim);
        expect([3, 6]).toContain(grid.columns);
        const find = (await aim.locator('.aim-find').boundingBox())!;
        const list = (await dialog.locator('.level-rows').boundingBox())!;
        expect(Math.abs(grid.left - list.x)).toBeLessThanOrEqual(0.5);
        expect(Math.abs(grid.right - (list.x + list.width))).toBeLessThanOrEqual(0.5);
        expect(find.x + find.width).toBeLessThanOrEqual(grid.right + 0.5);
        await expectDialMarks(aim);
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
        test(`${lang}: no sideways scroll, nothing past the dialog’s edge, the dial’s figures readable`, async ({ page }) => {
          await openApp(page, { lang });
          const { dialog, aim } = await openAim(page, lang);
          await level(aim, lang === 'en' ? 'Hard' : lang === 'nb' ? 'Vanskelig' : 'Difícil').check();
          // a typed number brought in: the part's longest line
          await aim.locator('.aim-field').fill('1900');
          await aim.locator('.aim-field').press('Enter');
          await expect(aim.locator('.aim-line')).toHaveClass(/brought/);
          expect(await overflow(dialog)).toEqual([]);
          // the dial's own figures at a size to read: all six, or three of them larger, the two ends and 1000
          const figures = await aim.locator('.aim-figure').evaluateAll((all) => all.map((f) => f.getBoundingClientRect()).filter((r) => r.width > 0).map((r) => r.height));
          expect(figures).toHaveLength(width >= 320 ? 6 : 3);
          expect(Math.min(...figures)).toBeGreaterThanOrEqual(width >= 320 ? 9 : 7);
          // clear of the ticks and of each other, inside the drawing, the two ends' as mirror images
          const { figures: drawn } = await expectDialMarks(aim);
          for (let i = 0; i < drawn.length; i++) {
            for (let j = i + 1; j < drawn.length; j++) {
              const [a, b] = [drawn[i], drawn[j]];
              expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top, `${a.text} and ${b.text}`).toBe(true);
            }
          }
          // the number is whole in its field, all four digits of it: beside its buttons, or on a row of its own over them where it is zoomed
          const number = await aim.locator('.aim-field').evaluate((f: HTMLInputElement) => ({ value: f.value, wanted: f.scrollWidth, has: f.clientWidth }));
          expect(number.value).toHaveLength(4);
          expect(number.wanted).toBeLessThanOrEqual(number.has);
          const [lower, field, higher] = await Promise.all(['.aim-step >> nth=0', '.aim-field', '.aim-step >> nth=1'].map(async (sel) => (await aim.locator(sel).boundingBox())!));
          if (width >= 280) {
            expect(lower.x + lower.width).toBeLessThanOrEqual(field.x);
            expect(field.x + field.width).toBeLessThanOrEqual(higher.x);
          } else {
            expect(field.y + field.height).toBeLessThanOrEqual(lower.y);
            expect(Math.abs(lower.y - higher.y)).toBeLessThanOrEqual(0.5);
            expect(lower.x + lower.width).toBeLessThanOrEqual(higher.x);
          }
          for (const b of [lower, higher]) {
            expect(b.width).toBeGreaterThanOrEqual(44);
            expect(b.height).toBeGreaterThanOrEqual(44);
          }
          // the chips hold to their grid here too: two or three columns, and one under the other where a phone is zoomed this far
          const grid = await expectChipGrid(aim);
          expect(width >= 280 ? [2, 3] : [1, 2]).toContain(grid.columns);
          await dialog.evaluate((d) => d.scrollTo(0, d.scrollHeight));
          expect(await dialog.evaluate((d) => d.scrollLeft)).toBe(0);
        });
      }
    });
  }
});
