/**
 * "Corner marks keep their place" in a real browser, on the production
 * build (src/content/pencilLayout.ts, docs/pencil-marks.md): turned on in
 * Settings, a cell with centre marks keeps each corner mark at its digit's
 * own spot as other corner marks come and go, and its centre line where it
 * was; nothing in the cell comes near anything else, the frames of a lit
 * digit included, in the fonts the browser has, and on the smallest board
 * a clean pixel parts any two; off again, the cell is drawn as it was
 * before.
 */
import { test, expect, Page } from '@playwright/test';
import { PNG } from 'pngjs';
import { encodePosition } from '../../src/state/positionCode';
import type { CellState } from '../../src/state/gameStore';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
/** an empty cell of EASY, r1c1 */
const CELL = 0;

async function open(page: Page, hash = `#p=${EASY}`) {
  await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
  await page.goto(`/${hash}`);
  await expect(page.locator('svg.board')).toBeVisible();
}

/** the middle of a cell, on the page */
const cellAt = async (page: Page, cell: number) => {
  const box = (await page.locator('svg.board').boundingBox())!;
  const u = box.width / 908;
  return { x: box.x + (4 + (cell % 9) * 100 + 50) * u, y: box.y + (4 + Math.floor(cell / 9) * 100 + 50) * u };
};
/** the cell selected, alone (a tap on the lone selected cell would take it off) */
const select = async (page: Page, cell: number) => {
  const where = `Row ${Math.floor(cell / 9) + 1}, column ${(cell % 9) + 1}:`;
  const status = page.locator('#board-status');
  if ((await status.textContent())?.startsWith(where)) return;
  const c = await cellAt(page, cell);
  await page.mouse.click(c.x, c.y);
  await expect(status).toContainText(where);
};

/** the marks a cell draws: each text, where it stands in the cell's own units, and its size */
const marksIn = (page: Page, cell: number) =>
  page.locator('svg.board').evaluate((svg, cell) => {
    const x0 = 4 + (cell % 9) * 100;
    const y0 = 4 + Math.floor(cell / 9) * 100;
    return [...svg.querySelectorAll('text')]
      .filter((t) => !t.closest('mask') && Number(t.getAttribute('font-size')) < 50)
      .map((t) => ({ text: t.textContent!, x: Number(t.getAttribute('x')) - x0, y: Number(t.getAttribute('y')) - y0, size: Number(t.getAttribute('font-size')) }))
      .filter((t) => t.x >= 0 && t.x < 100 && t.y >= 0 && t.y < 100)
      .map((t) => ({ ...t, x: Math.round(t.x * 100) / 100, y: Math.round(t.y * 100) / 100 }));
  }, cell);
const spotOf = (marks: { text: string; x: number; y: number }[], text: string) => {
  const m = marks.find((t) => t.text === text);
  return m && [m.x, m.y];
};

/**
 * How far apart the closest two things a cell draws are, in the board's
 * units: each digit's ink, as the browser's font draws it (measured on a
 * canvas in the same font, at 200 px, and scaled to the digit's size), and
 * each frame round a lit digit, its stroke and all; a frame and its own
 * digit aside, and the digits of one centre line beside each other and
 * beside its frame, which are the line's own design. Negative: two overlap
 */
const closest = (page: Page, cell: number) =>
  page.locator('svg.board').evaluate((svg, cell) => {
    const x0 = 4 + (cell % 9) * 100;
    const y0 = 4 + Math.floor(cell / 9) * 100;
    const inCell = (x: number, y: number) => x >= x0 && x < x0 + 100 && y >= y0 && y < y0 + 100;
    const ctx = document.createElement('canvas').getContext('2d')!;
    type Box = { x0: number; y0: number; x1: number; y1: number; text: number; frame: boolean };
    const boxes: Box[] = [];
    const texts = [...svg.querySelectorAll('text')].filter((t) => !t.closest('mask') && Number(t.getAttribute('font-size')) < 50 && inCell(Number(t.getAttribute('x')), Number(t.getAttribute('y'))));
    texts.forEach((t, ti) => {
      const size = Number(t.getAttribute('font-size'));
      const base = Number(t.getAttribute('y'));
      const spans = [...t.querySelectorAll('tspan')];
      [...t.textContent!].forEach((ch, i) => {
        const el = spans[i] ?? t;
        ctx.font = `${el.getAttribute('font-weight') ?? t.getAttribute('font-weight') ?? 400} 200px ${getComputedStyle(t).fontFamily}`;
        const m = ctx.measureText(ch);
        const k = size / 200;
        const x = t.getExtentOfChar(i).x;
        boxes.push({ x0: x - m.actualBoundingBoxLeft * k, x1: x + m.actualBoundingBoxRight * k, y0: base - m.actualBoundingBoxAscent * k, y1: base + m.actualBoundingBoxDescent * k, text: ti, frame: false });
      });
    });
    for (const r of svg.querySelectorAll('rect')) {
      if (r.closest('mask') || r.getAttribute('fill') !== 'none' || r.getAttribute('stroke') !== 'var(--accent)') continue;
      const b = r.getBBox();
      if (!inCell(b.x + b.width / 2, b.y + b.height / 2)) continue;
      const half = Number(r.getAttribute('stroke-width')) / 2;
      // the frame's own text: the one whose lit digit it holds
      const owner = boxes.find((o) => !o.frame && o.x0 >= b.x && o.x1 <= b.x + b.width && o.y0 >= b.y && o.y1 <= b.y + b.height);
      boxes.push({ x0: b.x - half, y0: b.y - half, x1: b.x + b.width + half, y1: b.y + b.height + half, text: owner ? owner.text : -1, frame: true });
    }
    let least = Infinity;
    for (let i = 0; i < boxes.length; i++)
      for (let j = i + 1; j < boxes.length; j++) {
        const [a, b] = [boxes[i], boxes[j]];
        if (a.text === b.text) continue;
        least = Math.min(least, Math.max(a.x0 - b.x1, b.x0 - a.x1, a.y0 - b.y1, b.y0 - a.y1));
      }
    return { least, boxes: boxes.length, frames: boxes.filter((b) => b.frame).length };
  }, cell);

async function settingSwitch(page: Page) {
  await page.getByRole('button', { name: 'Settings' }).click();
  const dialog = page.getByRole('dialog', { name: 'Settings' });
  return dialog.getByRole('switch', { name: 'Corner marks keep their place' });
}

test.describe('Corner marks keep their place', () => {
  test('on, the corner marks of a cell with centre marks stay put as others come and go, and off the cell is drawn as before', async ({ page }) => {
    await open(page);
    const status = page.locator('#board-status');
    await select(page, CELL);
    // centre marks 3 and 6, then corner marks 2 and 7
    await page.keyboard.press('Control+Digit3');
    await page.keyboard.press('Control+Digit6');
    await page.keyboard.press('Shift+Digit2');
    await page.keyboard.press('Shift+Digit7');
    await expect(status).toContainText('Row 1, column 1: empty, corner marks 2 7, centre marks 3 6.');
    // off, the default: round the edge in order, so a 1 put in moves the 2 and the 7 on
    const before = await marksIn(page, CELL);
    await page.keyboard.press('Shift+Digit1');
    const moved = await marksIn(page, CELL);
    expect(spotOf(moved, '2')).not.toEqual(spotOf(before, '2'));
    expect(spotOf(moved, '7')).not.toEqual(spotOf(before, '7'));
    await page.keyboard.press('Shift+Digit1');
    await expect.poll(() => marksIn(page, CELL)).toEqual(before);

    // on in Settings, with the frame round a lit digit's mark beside it
    const toggle = await settingSwitch(page);
    await expect(toggle).toHaveAttribute('aria-checked', 'false');
    await expect(page.getByRole('dialog', { name: 'Settings' }).getByText('In a cell that also has centre marks, each corner mark stays at its digit’s own spot, a little smaller')).toBeVisible();
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Settings' })).toHaveCount(0);

    const kept = await marksIn(page, CELL);
    expect(kept.map((t) => t.text)).toEqual(['2', '7', '36']);
    const [two, seven, line] = [spotOf(kept, '2'), spotOf(kept, '7'), spotOf(kept, '36')];
    // 2 in the top row's middle, 7 at the bottom left, the line between
    expect(two![0]).toBe(50);
    expect(seven![0]).toBe(22);
    expect(two![1]).toBeLessThan(line![1]);
    expect(line![1]).toBeLessThan(seven![1]);

    // corner marks come and go, each in its own spot: the others never move, nor does the line
    await select(page, CELL);
    const steps: [string, string][] = [
      ['Shift+Digit1', '1'],
      ['Shift+Digit5', '5'],
      ['Shift+Digit9', '9'],
      ['Shift+Digit4', '4'],
      ['Shift+Digit6', '6'],
      ['Shift+Digit1', '-1'],
      ['Shift+Digit5', '-5'],
      ['Shift+Digit2', '-2']
    ];
    const spots = new Map<string, number[]>([
      ['2', two!],
      ['7', seven!]
    ]);
    for (const [key, what] of steps) {
      await page.keyboard.press(key);
      const now = await marksIn(page, CELL);
      if (what.startsWith('-')) {
        expect(spotOf(now, what.slice(1)), `after taking out ${what.slice(1)}`).toBeUndefined();
        spots.delete(what.slice(1));
      } else spots.set(what, spotOf(now, what)!);
      for (const [d, at] of spots) expect(spotOf(now, d), `${d} after ${what}`).toEqual(at);
      expect(spotOf(now, '36'), `the line after ${what}`).toEqual(line);
    }
    // the 5 sits between 4 and 6, directly above the line
    await page.keyboard.press('Shift+Digit5');
    const row = await marksIn(page, CELL);
    expect([spotOf(row, '4')![1], spotOf(row, '6')![1]]).toEqual([spotOf(row, '5')![1], spotOf(row, '5')![1]]);
    expect(spotOf(row, '5')![0]).toBe(50);
    expect(spotOf(row, '5')![1]).toBeLessThan(line![1]);

    // a centre mark comes and goes: the corner marks stay where they are
    const corners = (await marksIn(page, CELL)).filter((t) => t.text.length === 1);
    await page.keyboard.press('Control+Digit8');
    expect((await marksIn(page, CELL)).filter((t) => t.text.length === 1)).toEqual(corners);
    await page.keyboard.press('Control+Digit8');

    // kept on the device, with the other settings
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-settings-v1')!).state.keepCorners)).toBe(true);

    // off again: the cell's marks back round the edge, as before the setting
    await select(page, CELL);
    for (const key of ['Shift+Digit4', 'Shift+Digit5', 'Shift+Digit6', 'Shift+Digit9', 'Shift+Digit2']) await page.keyboard.press(key);
    await expect(status).toContainText('Row 1, column 1: empty, corner marks 2 7, centre marks 3 6.');
    const toggleAgain = await settingSwitch(page);
    await toggleAgain.click();
    await expect(toggleAgain).toHaveAttribute('aria-checked', 'false');
    await page.keyboard.press('Escape');
    await expect.poll(() => marksIn(page, CELL)).toEqual(before);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-settings-v1')!).state.keepCorners)).toBe(false);
  });

  test('nothing in a full cell touches anything else, a lit digit’s frames included, and the frames sit on that digit', async ({ page }) => {
    // r1c1 with all nine corner marks and all nine centre marks, r1c2 with all nine corner marks and a line of four
    const cells: CellState[] = [...EASY].map((c) => ({ given: c !== '.', value: c === '.' ? 0 : Number(c), corner: 0, center: 0, excluded: 0, colors: [] }));
    cells[0] = { ...cells[0], corner: 0x1ff, center: 0x1ff };
    cells[1] = { ...cells[1], corner: 0x1ff, center: 0b011110000 };
    await page.addInitScript(() =>
      localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { keepCorners: true, frameHighlights: true }, version: 2 }))
    );
    await open(page, `#s=${encodePosition(cells, false)}`);
    for (const lit of [0, 5, 6, 8]) {
      if (lit) await select(page, [...EASY].indexOf(String(lit)));
      else await page.keyboard.press('Escape');
      for (const cell of [0, 1]) {
        // a frame round the corner mark, and one round the digit in the line when it holds it
        const inLine = cell === 0 || [5, 6, 7, 8].includes(lit);
        await expect.poll(async () => (await closest(page, cell)).frames, `lit ${lit} in cell ${cell}`).toBe(lit ? (inLine ? 2 : 1) : 0);
        const { least, boxes } = await closest(page, cell);
        expect(boxes).toBeGreaterThanOrEqual(cell === 0 ? 18 : 13);
        // in the board's units (a cell is 100): 4.35 at the least in Inter and DejaVu Sans (docs/pencil-marks.md)
        expect(least, `lit ${lit} in cell ${cell}`).toBeGreaterThanOrEqual(4);
      }
    }
  });
});

/**
 * The smallest board the app draws: a 320 px phone at one device pixel to
 * the CSS pixel, where a board unit is a third of a pixel. Each digit and
 * each frame a kept cell draws is drawn alone and screenshotted, and its
 * ink (every pixel it changes) compared with every other's: at least one
 * clean pixel between any two, a frame and its own digit, and the line's
 * frame and its own line, aside
 */
test.describe('Corner marks keep their place on the smallest board', () => {
  test.use({ viewport: { width: 320, height: 640 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });

  test('leaves a clean pixel between any two marks or frames of a kept cell, every digit lit in turn', async ({ page }) => {
    test.setTimeout(120_000);
    // row 5's empty cells, r5c2 to r5c8, each with all nine corner marks and a centre line that brings
    // a lit digit's two frames, or a frame and a digit, as close as they come (tests/keepCorners.test.ts)
    const CELLS = [37, 38, 39, 40, 41, 42, 43];
    const LINES = [[5], [8], [1, 2, 3, 4, 5, 6, 7, 8, 9], [7, 8], [3, 4], [4, 5, 6], [1, 2]];
    const cells: CellState[] = [...EASY].map((c) => ({ given: c !== '.', value: c === '.' ? 0 : Number(c), corner: 0, center: 0, excluded: 0, colors: [] }));
    CELLS.forEach((cell, k) => (cells[cell] = { ...cells[cell], corner: 0x1ff, center: LINES[k].reduce((m, d) => m | (1 << (d - 1)), 0) }));
    await page.addInitScript(() =>
      localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { keepCorners: true, frameHighlights: true }, version: 2 }))
    );
    await open(page, `#s=${encodePosition(cells, false)}`);
    await page.evaluate(() => document.fonts.ready);
    const board = (await page.locator('svg.board').boundingBox())!;
    const u = board.width / 908;
    // a board unit is a third of a pixel or less here
    expect(u).toBeLessThan(0.36);
    const clip = { x: board.x + (4 + 1 * 100) * u, y: board.y + (4 + 4 * 100) * u, width: 7 * 100 * u, height: 100 * u };

    for (let lit = 1; lit <= 9; lit++) {
      await select(page, [...EASY].indexOf(String(lit)));
      // a frame round the corner mark in every cell, and round the line's digit where the line holds it
      const want = CELLS.length + LINES.filter((l) => l.includes(lit)).length;
      await expect
        .poll(() => page.locator('svg.board rect[fill="none"][stroke="var(--accent)"]').count(), `frames with ${lit} lit`)
        .toBeGreaterThanOrEqual(want);
      // every mark and frame of the cells, numbered within its cell: k-th of each cell drawn together
      const kinds = await page.locator('svg.board').evaluate((svg, CELLS) => {
        const out: string[][] = CELLS.map(() => []);
        const cellOf = (x: number, y: number) => CELLS.indexOf(Math.floor((y - 4) / 100) * 9 + Math.floor((x - 4) / 100));
        for (const el of svg.querySelectorAll('[data-k]')) el.removeAttribute('data-k');
        for (const t of svg.querySelectorAll('text')) {
          if (t.closest('mask') || Number(t.getAttribute('font-size')) >= 50) continue;
          const c = cellOf(Number(t.getAttribute('x')), Number(t.getAttribute('y')));
          if (c < 0) continue;
          t.setAttribute('data-k', String(out[c].length));
          out[c].push(t.querySelector('tspan') ? 'line' : `corner ${t.textContent}`);
        }
        for (const r of svg.querySelectorAll('rect')) {
          if (r.closest('mask') || r.getAttribute('fill') !== 'none' || r.getAttribute('stroke') !== 'var(--accent)') continue;
          const b = r.getBBox();
          const c = cellOf(b.x + b.width / 2, b.y + b.height / 2);
          if (c < 0) continue;
          r.setAttribute('data-k', String(out[c].length));
          out[c].push(r.classList.contains('centre-frame') ? 'line frame' : 'corner frame');
        }
        return out;
      }, CELLS);
      const shoot = async (k: number) => {
        await page.evaluate((k) => {
          for (const el of document.querySelectorAll<SVGElement>('svg.board [data-k]')) el.style.visibility = el.getAttribute('data-k') === String(k) ? '' : 'hidden';
        }, k);
        return PNG.sync.read(await page.screenshot({ clip }));
      };
      const bg = await shoot(-1);
      const bg2 = await shoot(-1);
      const most = Math.max(...kinds.map((k) => k.length));
      // ink[cell][k]: the pixels the k-th thing of a cell changes, as x * 1000 + y
      const ink: number[][][] = CELLS.map(() => []);
      for (let k = 0; k < most; k++) {
        const img = await shoot(k);
        for (let y = 0; y < img.height; y++)
          for (let x = 0; x < img.width; x++) {
            const i = (y * img.width + x) * 4;
            const steady = bg.data[i] === bg2.data[i] && bg.data[i + 1] === bg2.data[i + 1] && bg.data[i + 2] === bg2.data[i + 2];
            const d = Math.max(...[0, 1, 2].map((c) => Math.abs(img.data[i + c] - bg.data[i + c])));
            const c = Math.min(CELLS.length - 1, Math.floor(x / (img.width / CELLS.length)));
            if (steady && d > 24 && k < kinds[c].length) (ink[c][k] ??= []).push(x * 1000 + y);
          }
      }
      await shoot(-2).then(() => page.evaluate(() => document.querySelectorAll<SVGElement>('svg.board [data-k]').forEach((el) => (el.style.visibility = ''))));
      for (let c = 0; c < CELLS.length; c++) {
        const what = kinds[c];
        // every digit and frame has ink of its own
        for (let k = 0; k < what.length; k++) expect(ink[c][k]?.length ?? 0, `${what[k]} in r5c${c + 2}, ${lit} lit`).toBeGreaterThan(0);
        for (let a = 0; a < what.length; a++)
          for (let b = a + 1; b < what.length; b++) {
            const own = (p: string, q: string) => (p === 'corner frame' && q === `corner ${lit}`) || (p === 'line frame' && q === 'line');
            if (own(what[a], what[b]) || own(what[b], what[a])) continue;
            // the least distance between their pixels, across or down or diagonally: 2 leaves a clean pixel between
            let least = Infinity;
            const there = new Set(ink[c][b]);
            for (const p of ink[c][a]) {
              const [x, y] = [Math.floor(p / 1000), p % 1000];
              for (let r = 0; r < Math.min(least, 2); r++)
                for (let dx = -r; dx <= r; dx++)
                  for (let dy = -r; dy <= r; dy++) if (there.has((x + dx) * 1000 + y + dy)) least = Math.min(least, Math.max(Math.abs(dx), Math.abs(dy)));
            }
            expect(least, `${what[a]} and ${what[b]} in r5c${c + 2} (line ${LINES[c].join('')}), ${lit} lit`).toBeGreaterThanOrEqual(2);
          }
      }
    }
  });
});

/**
 * A corner 5 directly above a short line, and a 5 and an 8 above and below
 * a line of one, as the screen draws them: each corner mark's ink, drawn
 * alone and found by its pixels, is well under the line's, so it reads as
 * a corner mark and not as a second line of centre marks (corner marks 15,
 * the line 20: 1 to 1.33), and stands clear above or below it
 */
test.describe('Corner marks keep their place, read as corner marks', () => {
  // four device pixels to the CSS pixel, so a pixel's rounding is a small part of a digit's height
  test.use({ deviceScaleFactor: 4 });

  test('a corner 5 above a short line, and a 5 and an 8 by a line of one, are drawn well under the line and clear of it', async ({ page }) => {
    const CASES = [
      { cell: 37, corner: [5], centre: [3, 7] },
      { cell: 38, corner: [5, 8], centre: [2] }
    ];
    const cells: CellState[] = [...EASY].map((c) => ({ given: c !== '.', value: c === '.' ? 0 : Number(c), corner: 0, center: 0, excluded: 0, colors: [] }));
    const bits = (ds: number[]) => ds.reduce((m, d) => m | (1 << (d - 1)), 0);
    for (const c of CASES) cells[c.cell] = { ...cells[c.cell], corner: bits(c.corner), center: bits(c.centre) };
    await page.addInitScript(() => localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { keepCorners: true }, version: 2 })));
    await open(page, `#s=${encodePosition(cells, false)}`);
    await page.evaluate(() => document.fonts.ready);
    const board = (await page.locator('svg.board').boundingBox())!;
    const u = board.width / 908;
    for (const { cell, corner, centre } of CASES) {
      const clip = { x: board.x + (4 + (cell % 9) * 100) * u, y: board.y + (4 + Math.floor(cell / 9) * 100) * u, width: 100 * u, height: 100 * u };
      // the cell's texts, in order: its corner marks, then the line; and how tall each one's digits are
      // in its own font, per pixel of font size (a canvas's measure), so that its ink on the screen gives
      // the size it is drawn at whatever the digits' shapes
      const em = await page.locator('svg.board').evaluate((svg, cell) => {
        const ctx = document.createElement('canvas').getContext('2d')!;
        const out: number[] = [];
        for (const t of svg.querySelectorAll('text')) {
          t.removeAttribute('data-k');
          const [x, y] = [Number(t.getAttribute('x')) - 4, Number(t.getAttribute('y')) - 4];
          if (t.closest('mask') || Number(t.getAttribute('font-size')) >= 50 || Math.floor(y / 100) * 9 + Math.floor(x / 100) !== cell) continue;
          t.setAttribute('data-k', String(out.length));
          const cs = getComputedStyle(t);
          ctx.font = `${cs.fontWeight} 200px ${cs.fontFamily}`;
          const m = ctx.measureText(t.textContent!);
          out.push((m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) / 200);
        }
        return out;
      }, cell);
      expect(em.length).toBe(corner.length + 1);
      /** the box of the pixels the k-th text of the cell changes, drawn alone, in device pixels */
      const inkOf = async (k: number) => {
        const show = async (only: number) => {
          await page.evaluate((only) => {
            for (const el of document.querySelectorAll<SVGElement>('svg.board text[data-k]')) el.style.visibility = el.getAttribute('data-k') === String(only) ? '' : 'hidden';
          }, only);
          return PNG.sync.read(await page.screenshot({ clip }));
        };
        const [bg, img] = [await show(-1), await show(k)];
        const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
        for (let y = 0; y < img.height; y++)
          for (let x = 0; x < img.width; x++) {
            const i = (y * img.width + x) * 4;
            if (Math.max(...[0, 1, 2].map((c) => Math.abs(img.data[i + c] - bg.data[i + c]))) <= 24) continue;
            box.x0 = Math.min(box.x0, x);
            box.x1 = Math.max(box.x1, x);
            box.y0 = Math.min(box.y0, y);
            box.y1 = Math.max(box.y1, y);
          }
        return { ...box, h: box.y1 - box.y0 + 1 };
      };
      const line = await inkOf(corner.length);
      for (let k = 0; k < corner.length; k++) {
        const mark = await inkOf(k);
        const what = `corner ${corner[k]} by the line ${centre.join('')}`;
        // well under the line, as the screen draws them: drawn at 20 and 15, 1.33, this measures 1.29 to
        // 1.34 in Inter and DejaVu Sans (a pixel's edge either way); at 22 and 17.5, as before, 1.25 or 1.26
        expect(line.h / em[corner.length] / (mark.h / em[k]), what).toBeGreaterThanOrEqual(1.28);
        // and clear of it, above (the 5) or below (the 8), by more than a clean pixel
        if (corner[k] === 5) expect(line.y0 - mark.y1, what).toBeGreaterThanOrEqual(6);
        else expect(mark.y0 - line.y1, what).toBeGreaterThanOrEqual(6);
      }
      await page.evaluate(() => document.querySelectorAll<SVGElement>('svg.board text[data-k]').forEach((el) => (el.style.visibility = '')));
    }
  });
});
