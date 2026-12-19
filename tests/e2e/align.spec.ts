/**
 * The controls beside the board, in a real browser (src/ui/styles.css,
 * .side-main): wider than 860 px the board and the column beside it start
 * on one line, and where the board is taller than the controls are of
 * themselves, the number keys take the difference, so the Assist box ends
 * on the board's foot, to the pixel (the owner, 1 December 2026: "Shouldn't
 * the Assist box be flush with the border of the board?"). Where the board
 * is a little the shorter (768 px tall, or 730 on a 1080p screen at 125%),
 * the keys give up to 60 px of their height to end there all the same
 * (src/ui/keysGive.ts); where it is much the shorter (620 px tall), the
 * controls keep their own size and run on below the board by more than
 * that, never a near miss. The keys' height follows the board alone: a
 * hint panel opening, the pause, another day's daily's note, the win
 * change nothing in them.
 */
import { test, expect, Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { parseGrid, gridToString } from '../../src/engine/board';
import { solve } from '../../src/engine/bruteForce';
import type { Daily } from '../../src/content/dailies';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const dailies: Daily[] = JSON.parse(new TextDecoder().decode(readFileSync('src/content/dailies.json')));
const OLD = dailies.find((d) => d.date === '2026-10-30')!;

/** side by side: laptops and desktops (1536 x 730 and 750: a 1080p screen at 125%, the commonest on Windows), one window as narrow as leaves the board less than its 640 px, and the widest */
const SIZES = [
  [995, 1000],
  [1024, 768],
  [1180, 820],
  [1280, 720],
  [1280, 800],
  [1366, 768],
  [1440, 900],
  [1536, 730],
  [1536, 750],
  [1536, 864],
  [1728, 1117],
  [1866, 873],
  [1920, 1080],
  [2560, 1440]
] as const;

const welcomed = () => localStorage.setItem('sudokui-welcomed', '1');

/** the keys' own ratio, and the flattest they may give to (styles.css, .num-btn and .side-main[data-give]) */
const OWN = 1.3;
const FLAT = 1.8;

/**
 * the board's and the controls' edges, and the controls' own height: the
 * menu row and the controls as they stand without their reach to the
 * board's foot and with keys of their own size (measured with both lifted
 * for a moment). Without the block that reaches (.side-main), from the
 * menu row's top to the controls' foot, so a layout that drops it fails on
 * the alignment, not on a missing element. Measured two frames after the
 * last change, once the keys have been weighed against the board again
 */
const edges = async (page: Page) => {
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  return page.evaluate(() => {
    const box = (sel: string) => document.querySelector(sel)!.getBoundingClientRect();
    const [board, menu, controls, assist, key] = ['svg.board', '.menu-row', '.controls', '.assist-zone', '.num-btn'].map(box);

    const main = document.querySelector<HTMLElement>('.side-main');
    let own = controls.bottom - menu.top;
    let height = own;
    if (main) {
      const give = main.getAttribute('data-give');
      main.removeAttribute('data-give');
      const reach = main.style.minHeight;
      main.style.minHeight = '0px';
      own = main.getBoundingClientRect().height;
      main.style.minHeight = reach;
      if (give !== null) main.setAttribute('data-give', give);
      height = main.getBoundingClientRect().height;
    }
    return {
      boardTop: board.top,
      boardBottom: board.bottom,
      board: board.height,
      menuTop: menu.top,
      top: Math.min(menu.top, controls.top),
      assistBottom: assist.bottom,
      height,
      own,
      key: { width: key.width, height: key.height }
    };
  });
};

type Edges = Awaited<ReturnType<typeof edges>>;

/** what the keys can give, in all: their three rows, from their own ratio to the flattest */
const most = (e: Edges) => 3 * e.key.width * (1 / OWN - 1 / FLAT);

/** whether the Assist box should end on the board's foot: the board is the taller, or the keys can give the difference */
const reaches = (e: Edges) => e.own - e.board <= most(e) + 0.5;

/**
 * what is out of line at one size: empty when the tops meet, and the feet
 * meet wherever the board is the taller or the keys can give the
 * difference; elsewhere the controls keep their own size, and run on below
 * the board by more than the keys could have given
 */
function misaligned(e: Edges, size: string) {
  const wrong: string[] = [];
  if (Math.abs(e.top - e.boardTop) > 1) wrong.push(`${size}: the controls start at ${e.top}, the board at ${e.boardTop}`);
  if (reaches(e)) {
    if (Math.abs(e.assistBottom - e.boardBottom) > 1) wrong.push(`${size}: the Assist box ends at ${e.assistBottom}, the board at ${e.boardBottom}`);
  } else {
    if (Math.abs(e.height - e.own) > 0.5) wrong.push(`${size}: the controls, ${e.own} px of themselves, are ${e.height} px beside a ${e.board} px board`);
    if (e.assistBottom - e.boardBottom < most(e) - 1) wrong.push(`${size}: the Assist box ends ${e.assistBottom - e.boardBottom} px below the board, a near miss`);
  }
  if (e.key.height > e.key.width + 0.5) wrong.push(`${size}: a key is taller (${e.key.height}) than wide (${e.key.width})`);
  if (e.key.height < e.key.width / FLAT - 0.5) wrong.push(`${size}: a key is flatter (${e.key.width} x ${e.key.height}) than ${FLAT} to 1`);
  return wrong;
}

const sameKey = (a: Edges['key'], b: Edges['key']) => Math.abs(a.width - b.width) <= 0.5 && Math.abs(a.height - b.height) <= 0.5;

/** the Assist box's Hint button, then Use Hint: a click, not a key pressed the moment the board shows */
async function openHint(page: Page) {
  await page.locator('.assist-zone').getByRole('button', { name: 'Hint', exact: true }).click();
  await page.getByRole('dialog', { name: 'Use Hint?' }).getByRole('button', { name: 'Use Hint' }).click();
  await expect(page.locator('.side > .hint-panel')).toBeVisible();
}

const solutionOf = (puzzle: string) => gridToString(solve(parseGrid(puzzle)!)!);

/** every empty cell filled, a click on it and then the key */
async function solveBoard(page: Page, puzzle: string) {
  const solution = solutionOf(puzzle);
  for (let cell = 0; cell < 81; cell++) {
    if (puzzle[cell] !== '.') continue;
    const box = (await page.locator('svg.board').boundingBox())!;
    const size = box.width / 9;
    await page.mouse.click(box.x + ((cell % 9) + 0.5) * size, box.y + (Math.floor(cell / 9) + 0.5) * size);
    await page.keyboard.press(`Digit${solution[cell]}`);
  }
}

test.describe('the controls beside the board', () => {
  test.use({ viewport: { width: 1920, height: 1080 } });

  // in English, and in Norwegian, whose controls are 15 px taller (627.8 px
  // against 612.8 in Inter): at 768 and 730 px tall the keys give for both
  for (const path of ['/', '/nb/']) {
    test(`start with the board and, wherever the board is taller than the controls or nearly, end with it (${path})`, async ({ page }) => {
      test.setTimeout(60_000);
      await page.addInitScript(welcomed);
      await page.goto(`${path}#p=${EASY}`);
      await expect(page.locator('svg.board')).toBeVisible();
      const wrong: string[] = [];
      let flush = 0;
      for (const [width, height] of SIZES) {
        await page.setViewportSize({ width, height });
        const e = await edges(page);
        if (reaches(e)) flush++;
        wrong.push(...misaligned(e, `${width} x ${height}`));
        // and the board ends above the toast's line: a toast of two lines, or the update bar, about
        // 60 px tall, stands 26 px up from the window's foot (14 px up to 820 px tall), and must not
        // cover its last row
        const foot = height <= 820 ? 14 : 26;
        if (e.boardBottom > height - foot - 60 - 4 + 0.5) wrong.push(`${width} x ${height}: the board ends at ${e.boardBottom}, under the toast's line`);
      }
      expect(wrong).toEqual([]);
      // the reach is put to the test: at every size but (in Norwegian, or in DejaVu Sans) 1280 x 720
      // the box ends on the board's foot
      expect(flush).toBeGreaterThanOrEqual(SIZES.length - 1);
    });
  }

  test('a window that grows from 620 to 768 px tall lines the box up, and shrinking back lets it run on', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.setViewportSize({ width: 1366, height: 620 });
    await page.addInitScript(welcomed);
    await page.goto(`/#p=${EASY}`);
    await expect(page.locator('svg.board')).toBeVisible();
    const short = await edges(page);
    expect(reaches(short), JSON.stringify(short)).toBe(false);
    expect(misaligned(short, '1366 x 620')).toEqual([]);
    for (const height of [690, 720, 740, 768, 730, 700, 690, 620, 768]) {
      await page.setViewportSize({ width: 1366, height });
      const measured = await edges(page);
      expect(misaligned(measured, `1366 x ${height}`)).toEqual([]);
      if (height === 690) expect(reaches(measured)).toBe(true);
    }
    const tall = await edges(page);
    expect(reaches(tall)).toBe(true);
    expect(errors).toEqual([]);
  });

  for (const [width, height] of [
    [1280, 800],
    [1920, 1080],
    [2560, 1440]
  ] as const) {
    test(`at ${width} x ${height} the keys keep their size as a hint opens, and while paused`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.addInitScript(welcomed);
      await page.goto(`/#p=${EASY}`);
      await expect(page.locator('svg.board')).toBeVisible();
      const before = await edges(page);
      await openHint(page);
      const hinted = await edges(page);
      expect(sameKey(hinted.key, before.key), `${JSON.stringify(before.key)} then ${JSON.stringify(hinted.key)}`).toBe(true);
      // up to 1200 px tall the panel leads the column, beside the board's top; taller, it opens
      // below the controls and moves nothing: the box still ends on the board's foot
      const panel = (await page.locator('.side > .hint-panel').boundingBox())!;
      if (height > 1200) expect(misaligned(hinted, 'with a hint')).toEqual([]);
      else expect(Math.abs(panel.y - hinted.boardTop)).toBeLessThanOrEqual(1);
      await page.locator('.hint-panel').getByRole('button', { name: 'Close' }).click();
      await page.getByRole('button', { name: 'Pause game' }).click();
      await expect(page.locator('.pause-card')).toBeVisible();
      const paused = await edges(page);
      expect(sameKey(paused.key, before.key)).toBe(true);
      expect(misaligned(paused, 'paused')).toEqual([]);
    });
  }

  test('another day’s daily: its note goes under the Assist box, and the column lines up with the board with it and without it', async ({ page }) => {
    await page.addInitScript(welcomed);
    await page.goto(`/daily/${OLD.date}`);
    const note = page.locator('.side > .past-daily');
    await expect(note).toBeVisible();
    const noted = await edges(page);
    expect(misaligned(noted, 'with the note')).toEqual([]);
    const at = (await note.boundingBox())!;
    expect(at.y).toBeGreaterThan(noted.assistBottom);
    expect(at.y - noted.assistBottom).toBeLessThan(30);
    await note.getByRole('button', { name: 'Hide this note' }).click();
    await expect(note).toHaveCount(0);
    const plain = await edges(page);
    expect(plain.board).toBeGreaterThan(plain.own + 1);
    expect(misaligned(plain, 'without the note')).toEqual([]);
    expect(sameKey(noted.key, plain.key), `${JSON.stringify(noted.key)} then ${JSON.stringify(plain.key)}`).toBe(true);
  });

  test('a game kept aside: its note goes under the Assist box too, and leaves the column in line with the board', async ({ page }) => {
    await page.addInitScript(welcomed);
    await page.goto('/');
    await expect(page.locator('svg.board')).toBeVisible();
    // three right digits make the game one worth keeping; another day's daily then sets it aside.
    // The game is saved a moment after the board shows: read once it is there
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1') ?? '{}').state?.info as { puzzle: string; solution: string } | undefined);
    await expect.poll(saved).toBeTruthy();
    const info = (await saved())!;
    const board = (await page.locator('svg.board').boundingBox())!;
    const empty = [...info.puzzle].map((ch, i) => (ch === '.' ? i : -1)).filter((i) => i >= 0);
    for (const cell of empty.slice(0, 3)) {
      await page.mouse.click(board.x + ((cell % 9) + 0.5) * (board.width / 9), board.y + (Math.floor(cell / 9) + 0.5) * (board.height / 9));
      await page.keyboard.press(`Digit${info.solution[cell]}`);
    }
    await page.goto(`/daily/${OLD.date}`);
    const kept = page.locator('.side > .set-aside');
    await expect(kept).toBeVisible();
    const e = await edges(page);
    expect(misaligned(e, 'with the kept game’s note')).toEqual([]);
    expect((await kept.boundingBox())!.y).toBeGreaterThan(e.assistBottom);
  });
});

test.describe('the win, beside the board', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('the keys keep their size when the Assist box’s note goes, in Norwegian, where it has a line of its own', async ({ page }) => {
    test.setTimeout(60_000);
    await page.addInitScript(welcomed);
    await page.goto(`/nb/#p=${EASY}`);
    await expect(page.locator('svg.board')).toBeVisible();
    const before = await edges(page);
    expect(misaligned(before, 'before the win')).toEqual([]);
    await solveBoard(page, EASY);
    const won = page.getByRole('dialog', { name: 'Oppgaven er løst' });
    await expect(won).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(won).toHaveCount(0);
    await expect(page.locator('.zone-title .zone-note')).toBeHidden();
    const after = await edges(page);
    expect(sameKey(after.key, before.key), `${JSON.stringify(before.key)} then ${JSON.stringify(after.key)}`).toBe(true);
    expect(misaligned(after, 'after the win')).toEqual([]);
  });
});

test.describe('an iPad on its side, 1180 x 820', () => {
  test.use({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true });

  // at 1180 x 820 the board is the taller in Inter (633 px of controls), the controls in DejaVu Sans, CI's
  // font (642), and the keys give 2 px; at 1024 x 768 the board stops above the toast's line (611) and the
  // keys give 22 px (31 in DejaVu Sans)
  test('its taller touch controls line up with the board, and on a 1024 x 768 iPad too', async ({ page }) => {
    await page.addInitScript(welcomed);
    await page.goto(`/#p=${EASY}`);
    await expect(page.locator('svg.board')).toBeVisible();
    for (const [width, height] of [
      [1180, 820],
      [1024, 768]
    ] as const) {
      await page.setViewportSize({ width, height });
      const e = await edges(page);
      expect(reaches(e), `${width} x ${height}: ${JSON.stringify(e)}`).toBe(true);
      expect(misaligned(e, `${width} x ${height}`)).toEqual([]);
    }
  });
});

/** the footer's dots that start or end a line: each must sit on one line with the links either side of it */
const strayDots = (page: Page) =>
  page.evaluate(() => {
    const stray: string[] = [];
    const mid = (el: Element) => {
      const r = el.getBoundingClientRect();
      return (r.top + r.bottom) / 2;
    };
    for (const dot of document.querySelectorAll<HTMLElement>('.app-footer [aria-hidden="true"]')) {
      if (!dot.getClientRects().length || dot.textContent!.trim() !== '·') continue;
      const [before, after] = [dot.previousElementSibling, dot.nextElementSibling];
      const line = mid(dot);
      for (const side of [before, after]) {
        if (!side) continue;
        const r = side.getBoundingClientRect();
        if (line < r.top || line > r.bottom) stray.push(`a dot ${side === before ? 'starts' : 'ends'} a line, beside “${(side as HTMLElement).innerText.trim()}”`);
      }
    }
    return stray;
  });

for (const [name, use] of [
  ['the desktop’s column', { viewport: { width: 1866, height: 873 } }],
  ['a 320 px phone', { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true }],
  ['a 390 px phone', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }],
  ['a 430 px phone', { viewport: { width: 430, height: 932 }, hasTouch: true, isMobile: true }],
  ['a tablet', { viewport: { width: 768, height: 1024 }, hasTouch: true, isMobile: true }]
] as const) {
  test.describe(`the footer on ${name}`, () => {
    test.use(use);

    test('no line of its links starts or ends with a dot, in English, Norwegian and Spanish', async ({ page }) => {
      await page.addInitScript(welcomed);
      for (const path of ['/', '/nb/', '/es/']) {
        await page.goto(`${path}#p=${EASY}`);
        await expect(page.locator('svg.board')).toBeVisible();
        expect(await strayDots(page), path).toEqual([]);
      }
    });
  });
}

test.describe('a tablet held upright, 768 x 1024', () => {
  test.use({ viewport: { width: 768, height: 1024 }, hasTouch: true, isMobile: true });

  test('the controls under the board are no wider than the board', async ({ page }) => {
    await page.addInitScript(welcomed);
    await page.goto(`/#p=${EASY}`);
    await expect(page.locator('svg.board')).toBeVisible();
    const board = (await page.locator('svg.board').boundingBox())!;
    const pad = (await page.locator('.numpad').boundingBox())!;
    expect(pad.x).toBeGreaterThanOrEqual(board.x - 0.5);
    expect(pad.x + pad.width).toBeLessThanOrEqual(board.x + board.width + 0.5);
  });
});
