/**
 * "Hide marks" and the edit row in a real browser, on the production build
 * (src/ui/Controls.tsx, src/state/settings.ts hideMarks, docs/controls.md):
 * the eye hides every pencil mark and candidate and brings them back with
 * nothing lost, a small label under the board says they are hidden, and
 * nothing on the page moves as it comes and goes; the choice holds across a
 * reload, writing a mark shows them again, E does what the button does,
 * and a hint still shows the digits it points at; Erase never takes a mark
 * unseen, and the chain trainer shows the candidates and keeps them shown.
 * And the row itself: Undo, Redo, Erase, Swap and Hide marks, five equal
 * buttons on one line, lined up with the rows of five above and below,
 * nothing clipped or overflowing from a 320 px screen zoomed to 200% up to
 * a desk, in English, Norwegian and Spanish, Swap held for Gather too.
 */
import { test, expect, Page } from '@playwright/test';
import { gameOnBoard } from './ready';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';

async function open(page: Page, path = '/') {
  await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
  await page.goto(`${path}#p=${EASY}`);
  // the board, and the game on it: a key pressed before the game is there acts on nothing (ready.ts)
  await gameOnBoard(page, EASY);
}

/** the middle of a cell, on the page */
const cellAt = async (page: Page, cell: number) => {
  const box = (await page.locator('svg.board').boundingBox())!;
  const u = box.width / 908;
  return { x: box.x + (4 + (cell % 9) * 100 + 50) * u, y: box.y + (4 + Math.floor(cell / 9) * 100 + 50) * u };
};
const select = async (page: Page, cell: number) => {
  const where = `Row ${Math.floor(cell / 9) + 1}, column ${(cell % 9) + 1}:`;
  const status = page.locator('#board-status');
  if ((await status.textContent())?.startsWith(where)) return;
  const c = await cellAt(page, cell);
  await page.mouse.click(c.x, c.y);
  await expect(status).toContainText(where);
};

/** every mark and candidate the board draws: the small texts, each with its place and what it says */
const marksDrawn = (page: Page) =>
  page.locator('svg.board').evaluate((svg) =>
    [...svg.querySelectorAll('text')]
      .filter((t) => !t.closest('mask') && Number(t.getAttribute('font-size')) < 50)
      .map((t) => `${t.getAttribute('x')} ${t.getAttribute('y')} ${t.getAttribute('font-size')} ${t.textContent}`)
  );
/** the digits on the board, which never hide */
const digitsDrawn = (page: Page) =>
  page.locator('svg.board').evaluate((svg) => [...svg.querySelectorAll('text')].filter((t) => !t.closest('mask') && Number(t.getAttribute('font-size')) >= 50).length);
/** where the things a player looks at and presses are: the board, the eye, the first number key, the page's own height */
const placed = (page: Page) =>
  page.evaluate(() => {
    const box = (sel: string) => {
      const r = document.querySelector(sel)!.getBoundingClientRect();
      return [r.left, r.top, r.width, r.height].map((v) => Math.round(v * 10) / 10);
    };
    const layout = document.querySelector('.layout')!;
    return { board: box('svg.board'), eye: box('.edit-row .hide-btn'), key: box('.num-btn'), side: box('.side'), height: layout.scrollHeight, width: layout.scrollWidth };
  });
const hiddenKept = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-settings-v1') ?? '{}').state?.hideMarks);

for (const size of [
  { name: 'at a desk, 1280 x 800', use: { viewport: { width: 1280, height: 800 } } },
  { name: 'on a phone, 390 x 844', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } }
])
  test.describe(`Hide marks ${size.name}`, () => {
    test.use(size.use);

    test('the eye hides every mark and brings them back, a label says so and nothing moves; a reload keeps it, and a mark written shows them again', async ({ page }) => {
      await open(page);
      const status = page.locator('#board-status');
      const eye = page.getByRole('button', { name: 'Hide marks', exact: true });
      const label = page.locator('.marks-hidden');
      // r1c1 with centre marks 3 6 and corner marks 2 7, r1c2 with corner marks 4 5
      await select(page, 0);
      for (const key of ['Control+Digit3', 'Control+Digit6', 'Shift+Digit2', 'Shift+Digit7']) await page.keyboard.press(key);
      await select(page, 1);
      for (const key of ['Shift+Digit4', 'Shift+Digit5']) await page.keyboard.press(key);
      await select(page, 0);
      await expect(status).toHaveText('Row 1, column 1: empty, corner marks 2 7, centre marks 3 6.');
      const shown = await marksDrawn(page);
      expect(shown.map((m) => m.split(' ').pop())).toEqual(['2', '7', '36', '4', '5']);
      const digits = await digitsDrawn(page);

      // the button: an eye over one short word, named whole, not pressed
      await expect(eye).toHaveAttribute('aria-pressed', 'false');
      await expect(eye.locator('.edit-word')).toHaveText('Hide');
      await expect(eye.locator('svg.eye-icon')).toBeVisible();
      await expect(label).toHaveCount(0);
      const before = await placed(page);

      // pressed: not a mark on the board, the digits all there, and the label under the board says why
      await eye.click();
      await expect(eye).toHaveAttribute('aria-pressed', 'true');
      await expect.poll(() => marksDrawn(page)).toEqual([]);
      expect(await digitsDrawn(page)).toBe(digits);
      await expect(label).toBeVisible();
      await expect(label).toHaveText('Marks hidden');
      await expect(status).toHaveText('Row 1, column 1: empty, marks hidden.');
      // nothing moved: the board, the button just pressed, the keys, and the page is no taller or wider
      expect(await placed(page)).toEqual(before);
      // the label is on the screen, under the board's foot, and over nothing: clear of the controls
      const [note, board, side] = [(await label.boundingBox())!, (await page.locator('svg.board').boundingBox())!, (await page.locator('.side').boundingBox())!];
      expect(note.y).toBeGreaterThanOrEqual(board.y + board.height);
      expect(note.x).toBeGreaterThanOrEqual(board.x);
      expect(note.x + note.width).toBeLessThanOrEqual(board.x + board.width);
      if (side.y > board.y + board.height - 1) expect(note.y + note.height).toBeLessThanOrEqual(side.y + 0.5);
      await expect(label).toBeInViewport({ ratio: 1 });
      expect(await hiddenKept(page)).toBe(true);

      // pressed again: every mark back where and as it was
      await eye.click();
      await expect(eye).toHaveAttribute('aria-pressed', 'false');
      await expect.poll(() => marksDrawn(page)).toEqual(shown);
      await expect(label).toHaveCount(0);
      expect(await placed(page)).toEqual(before);
      expect(await hiddenKept(page)).toBe(false);

      // hidden, then a reload: still hidden, and still said
      await eye.click();
      await expect(label).toBeVisible();
      await page.reload();
      await expect(page.locator('svg.board')).toBeVisible();
      // (a game brought back by a reload waits behind the pause card)
      const resume = page.getByRole('button', { name: /Resume/ }).first();
      if (await resume.isVisible().catch(() => false)) await resume.click();
      await expect(eye).toHaveAttribute('aria-pressed', 'true');
      await expect(label).toHaveText('Marks hidden');
      expect(await marksDrawn(page)).toEqual([]);
      expect(await digitsDrawn(page)).toBe(digits);

      // a corner mark written: they are all shown again, the new one among them, and nothing was lost
      await select(page, 0);
      await expect(status).toHaveText('Row 1, column 1: empty, marks hidden.');
      await page.keyboard.press('Shift+Digit1');
      await expect(eye).toHaveAttribute('aria-pressed', 'false');
      await expect(label).toHaveCount(0);
      await expect(status).toHaveText('Row 1, column 1: empty, corner marks 1 2 7, centre marks 3 6.');
      expect((await marksDrawn(page)).map((m) => m.split(' ').pop())).toEqual(['1', '2', '7', '36', '4', '5']);
      expect(await hiddenKept(page)).toBe(false);
    });
  });

test.describe('Hide marks, the key and a hint', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('E hides and shows as the button does, Auto switched on shows the candidates, and a hint still shows the digits it points at', async ({ page }) => {
    await open(page);
    const eye = page.getByRole('button', { name: 'Hide marks', exact: true });
    const label = page.locator('.marks-hidden');
    // E on an empty board: hidden, said, and the button pressed; a held key acts once
    await page.keyboard.down('KeyE');
    await page.keyboard.down('KeyE');
    await page.keyboard.up('KeyE');
    await expect(eye).toHaveAttribute('aria-pressed', 'true');
    await expect(label).toBeVisible();
    // Auto candidates switched on are there to be seen: shown at once
    await page.getByRole('button', { name: /Auto candidates/ }).first().click();
    await page.getByRole('button', { name: 'Use Auto candidates' }).click();
    await expect(eye).toHaveAttribute('aria-pressed', 'false');
    await expect(label).toHaveCount(0);
    const candidates = await marksDrawn(page);
    expect(candidates.length).toBeGreaterThan(100);
    // E hides them, and E again shows the very same
    await page.keyboard.press('KeyE');
    await expect.poll(() => marksDrawn(page)).toEqual([]);
    await expect(label).toBeVisible();
    await page.keyboard.press('KeyE');
    await expect.poll(() => marksDrawn(page)).toEqual(candidates);
    // hidden, a hint shown on the board draws the digits it points at and no other candidate
    await page.keyboard.press('KeyE');
    await page.keyboard.press('KeyH');
    await page.getByRole('button', { name: 'Show me' }).click();
    await expect(page.locator('.hint-panel')).toBeVisible();
    await expect.poll(async () => (await marksDrawn(page)).length).toBeGreaterThan(0);
    const pointed = await marksDrawn(page);
    expect(pointed.length).toBeLessThan(10);
    for (const mark of pointed) expect(candidates).toContain(mark);
    await expect(eye).toHaveAttribute('aria-pressed', 'true');
    await expect(label).toBeVisible();
    // and with the marks shown again, under the same hint, the candidates are all back
    await page.keyboard.press('KeyE');
    await expect.poll(async () => (await marksDrawn(page)).length).toBe(candidates.length);
    // Ctrl+E is the browser's own: it hides nothing
    await page.keyboard.press('Control+KeyE');
    await expect(eye).toHaveAttribute('aria-pressed', 'false');
  });

  test('no mark goes unseen: Backspace on a cell whose marks are hidden takes them and shows the rest, and Fill under Auto shows the candidates it says are there', async ({ page }) => {
    await open(page);
    const status = page.locator('#board-status');
    const eye = page.getByRole('button', { name: 'Hide marks', exact: true });
    const label = page.locator('.marks-hidden');
    // r1c1 with centre marks 4 7 and a corner 8, r1c2 with a centre 5; hidden, and Backspace on r1c1, which looks empty
    await select(page, 0);
    for (const key of ['Control+Digit4', 'Control+Digit7', 'Shift+Digit8']) await page.keyboard.press(key);
    await select(page, 1);
    await page.keyboard.press('Control+Digit5');
    await select(page, 0);
    await page.keyboard.press('KeyE');
    await expect(label).toBeVisible();
    await expect.poll(() => marksDrawn(page)).toEqual([]);
    await page.keyboard.press('Backspace');
    // its marks are gone as Erase takes them, and the player sees it: the marks are shown, the other cell's among them
    await expect(eye).toHaveAttribute('aria-pressed', 'false');
    await expect(label).toHaveCount(0);
    await expect(status).toHaveText('Row 1, column 1: empty.');
    expect((await marksDrawn(page)).map((m) => m.split(' ').pop())).toEqual(['5']);
    // one Undo brings them back, in sight
    await page.keyboard.press('Control+KeyZ');
    await expect(status).toHaveText('Row 1, column 1: empty, corner marks 8, centre marks 4 7.');
    expect((await marksDrawn(page)).map((m) => m.split(' ').pop())).toEqual(['8', '47', '5']);
    // hidden again, a digit placed and erased leaves them hidden: nothing of the marks was touched
    await page.keyboard.press('KeyE');
    await select(page, 2 + 9);
    await page.keyboard.press('Digit4');
    await page.keyboard.press('Backspace');
    await expect(eye).toHaveAttribute('aria-pressed', 'true');
    await expect(label).toBeVisible();
    expect(await marksDrawn(page)).toEqual([]);

    // Auto candidates on (which shows them), hidden, then Fill: its notice says every cell shows its candidates, and it does
    await page.getByRole('button', { name: /Auto candidates/ }).first().click();
    await page.getByRole('button', { name: 'Use Auto candidates' }).click();
    await expect(eye).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(async () => (await marksDrawn(page)).length).toBeGreaterThan(100);
    const candidates = (await marksDrawn(page)).length;
    await page.keyboard.press('KeyE');
    await expect.poll(() => marksDrawn(page)).toEqual([]);
    await page.getByRole('button', { name: /Fill/ }).first().click();
    await expect(page.locator('.toast')).toContainText('every empty cell already shows its candidates');
    await expect(eye).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(async () => (await marksDrawn(page)).length).toBe(candidates);
  });

  test('the chain trainer is played on the candidates: Chain shows them, and while it is open the eye and E hide nothing and say why', async ({ page }) => {
    await open(page);
    const eye = page.getByRole('button', { name: 'Hide marks', exact: true });
    const label = page.locator('.marks-hidden');
    const toast = page.locator('.toast');
    const WHY = 'Candidates stay visible while you build a chain. Close the trainer to hide them.';
    // Fill, hidden, then Chain: every candidate is on the board to be tapped
    await page.getByRole('button', { name: /Fill/ }).first().click();
    await page.getByRole('button', { name: 'Use Fill once' }).click();
    // Fill once draws a line per empty cell. Chain splits the same 159 digits into individual tap targets.
    const filled = (await marksDrawn(page)).map((m) => m.split(' ')[3]);
    expect(filled).toHaveLength(EASY.split('.').length - 1);
    expect(filled.join('')).toHaveLength(159);
    await page.keyboard.press('KeyE');
    await expect(label).toBeVisible();
    await expect.poll(() => marksDrawn(page)).toEqual([]);
    await page.getByRole('button', { name: /Chain/ }).first().click();
    await expect(page.locator('.hint-panel')).toContainText('Tap a candidate to start');
    await expect(eye).toHaveAttribute('aria-pressed', 'false');
    await expect(label).toHaveCount(0);
    await expect.poll(async () => (await marksDrawn(page)).length).toBeGreaterThan(100);
    const candidates = await marksDrawn(page);
    expect(candidates.map((m) => m.split(' ')[3])).toEqual([...filled.join('')]);
    // the eye, and E: nothing hidden, the toast says why, and the label never comes
    for (const press of [() => eye.click(), () => page.keyboard.press('KeyE')]) {
      await press();
      await expect(toast).toHaveText(WHY);
      await expect(eye).toHaveAttribute('aria-pressed', 'false');
      await expect(label).toHaveCount(0);
      expect(await marksDrawn(page)).toEqual(candidates);
      expect(await hiddenKept(page)).toBe(false);
    }
    // a candidate tapped is one the player sees: r1c1's 4, where it is drawn
    const four = candidates.find((m) => m.endsWith(' 4') && Number(m.split(' ')[0]) < 104 && Number(m.split(' ')[1]) < 104)!;
    const box = (await page.locator('svg.board').boundingBox())!;
    const u = box.width / 908;
    await page.mouse.click(box.x + Number(four.split(' ')[0]) * u, box.y + (Number(four.split(' ')[1]) - 8) * u);
    await expect(page.locator('.hint-panel')).toContainText('4 in r1c1 starts the chain');
    expect((await marksDrawn(page)).length).toBe(candidates.length);
    // Done: the trainer closes, and the eye hides again
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(page.locator('.hint-panel')).toHaveCount(0);
    await eye.click();
    await expect(eye).toHaveAttribute('aria-pressed', 'true');
    await expect(label).toBeVisible();
    await expect.poll(() => marksDrawn(page)).toEqual([]);
  });

  test('the help lists the button after Swap, and the key with the others', async ({ page }) => {
    await open(page);
    await page.getByRole('button', { name: 'How to play, modes and shortcuts' }).click();
    const help = page.getByRole('dialog', { name: 'How to play sudokUI' });
    // the edit row's group of the legend: the row's five, Hide marks after Swap, each drawn with its own icon and word
    const edit = help.getByRole('group', { name: 'Under the number keys', exact: true }).locator('.legend-entry');
    await expect(edit.locator('.legend-name')).toHaveText(['Undo', 'Redo', 'Erase', 'Swap', 'Hide marks']);
    await expect(edit.nth(2).locator('.key-copy')).toHaveText('⌫Erase');
    await expect(edit.nth(3).locator('.key-copy svg.swap-icon')).toBeVisible();
    await expect(edit.nth(4).locator('.key-copy svg.eye-icon')).toBeVisible();
    await expect(edit.nth(4).locator('.key-copy')).toHaveText('Hide');
    // the keys are a part of the help that opens on a tap
    const row = help.locator('table.shortcut-table:not(.band-table) tr', { has: page.locator('kbd', { hasText: /^E$/ }) });
    await expect(row).toHaveCount(1);
    await expect(row).toBeHidden();
    // (the part's own button, in its heading: a chip under the title has the same name and goes to it)
    await help.getByRole('heading', { name: 'Keyboard', exact: true }).getByRole('button', { name: 'Keyboard', exact: true }).click();
    await expect(row).toBeVisible();
    await expect(row.locator('td').nth(1)).toHaveText('Hide every pencil mark and candidate, or show them again (nothing is erased)');
  });
});

/**
 * The edit row at the sizes people hold it: five buttons on one line, each
 * its icon over its word or, where the words cannot all fit, its icon alone
 * with the word still its name; nothing clipped, nothing past the column,
 * and the page never scrolls sideways.
 */
const NAMES: Record<string, string[]> = {
  '/': ['Undo', 'Redo', 'Erase', 'Swap corner and centre marks', 'Hide marks'],
  '/nb/': ['Angre', 'Gjør om', 'Slett', 'Bytt hjørnenotater og midtnotater', 'Skjul notater'],
  '/es/': ['Deshacer', 'Rehacer', 'Borrar', 'Intercambiar las notas de esquina y las centrales', 'Ocultar notas']
};
const WORDS: Record<string, string[]> = {
  '/': ['Undo', 'Redo', 'Erase', 'Swap', 'Hide'],
  '/nb/': ['Angre', 'Gjør om', 'Slett', 'Bytt', 'Skjul'],
  '/es/': ['Deshacer', 'Rehacer', 'Borrar', 'Cambiar', 'Ocultar']
};
/** Swap held in Corner or Centre mode: where Gather puts the marks, the button's words or, where it shows an icon, its name */
const GATHER: Record<string, Record<'corner' | 'center', string>> = {
  '/': { corner: '→ Corner', center: '→ Centre' },
  '/nb/': { corner: '→ Hjørne', center: '→ Midten' },
  '/es/': { corner: '→ Esquina', center: '→ Centro' }
};
const rowOf = (page: Page) =>
  page.locator('.edit-row').evaluate((row) => {
    const box = (el: Element) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
    };
    const shown = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)].filter((el) => el.getClientRects().length).map(box);
    const layout = document.querySelector('.layout')!;
    return {
      icons: row.classList.contains('icons'),
      row: { ...box(row), over: row.scrollWidth - row.clientWidth },
      column: box(document.querySelector('.controls')!),
      buttons: [...row.querySelectorAll<HTMLElement>(':scope > button')].map((b) => ({
        ...box(b),
        overX: b.scrollWidth - b.clientWidth,
        overY: b.scrollHeight - b.clientHeight,
        word: b.querySelector('.edit-word')!.textContent,
        wordBox: box(b.querySelector('.edit-word')!),
        icon: box(b.querySelector('.edit-icon')!),
        drawn: box(b.querySelector('.edit-icon svg') ?? b.querySelector('.edit-icon')!)
      })),
      assist: shown('#assist-buttons .action-row:first-of-type button'),
      mode: shown('.mode-btn'),
      sideways: Math.max(layout.scrollWidth - layout.clientWidth, document.documentElement.scrollWidth - document.documentElement.clientWidth)
    };
  });

for (const size of [
  { name: '320 px', use: { viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true } },
  { name: '360 px', use: { viewport: { width: 360, height: 780 }, hasTouch: true, isMobile: true } },
  { name: '412 px', use: { viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true } },
  { name: '160 px, a 320 px screen zoomed to 200%', use: { viewport: { width: 160, height: 320 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } },
  { name: '1280 x 800', use: { viewport: { width: 1280, height: 800 } } }
])
  test.describe(`the edit row at ${size.name}`, () => {
    test.use(size.use);

    // Compare both rows on the smallest phones too. A new visitor’s
    // automatic fold is tested independently in assistFit.spec.ts.
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem('sudokui-assist-folded', '0'));
    });

    test('is five equal buttons on one line, lined up with the rows of five, nothing clipped or overflowing, in every language', async ({ page }) => {
      for (const path of ['/', '/nb/', '/es/']) {
        await open(page, path);
        await page.evaluate(() => document.fonts.ready);
        const row = page.locator('.edit-row');
        // five, in this order, each named by what it does
        await expect(row.locator(':scope > button')).toHaveCount(5);
        for (const [k, name] of NAMES[path].entries()) await expect(row.locator(':scope > button').nth(k)).toHaveAccessibleName(name);
        const r = await rowOf(page);
        const what = `${path} at ${size.name}`;
        expect(r.buttons.map((b) => b.word), what).toEqual(WORDS[path]);
        // one line, inside the column, and the page does not scroll sideways
        for (const b of r.buttons) {
          expect(Math.abs(b.top - r.buttons[0].top), `${what}: ${b.word} on the row's line`).toBeLessThan(0.5);
          expect(Math.abs(b.height - r.buttons[0].height), `${what}: ${b.word} as tall as the others`).toBeLessThan(0.5);
          expect(b.left, `${what}: ${b.word} inside the column`).toBeGreaterThanOrEqual(r.column.left - 0.5);
          expect(b.right, `${what}: ${b.word} inside the column`).toBeLessThanOrEqual(r.column.right + 0.5);
          // nothing clipped or overflowing: the button holds its icon and its word whole
          expect([b.overX, b.overY], `${what}: ${b.word} overflows its button`).toEqual([0, 0]);
          expect(b.drawn.width, `${what}: ${b.word} has an icon`).toBeGreaterThan(8);
          expect(b.drawn.left, `${what}: ${b.word}'s icon inside it`).toBeGreaterThanOrEqual(b.left - 0.5);
          expect(b.drawn.right, `${what}: ${b.word}'s icon inside it`).toBeLessThanOrEqual(b.right + 0.5);
          if (r.icons) expect(b.wordBox.width, `${what}: ${b.word} is out of sight, still the button's name`).toBeLessThanOrEqual(1);
          else {
            expect(b.wordBox.left, `${what}: ${b.word} inside its button`).toBeGreaterThanOrEqual(b.left);
            expect(b.wordBox.right, `${what}: ${b.word} inside its button`).toBeLessThanOrEqual(b.right);
            expect(b.wordBox.top, `${what}: ${b.word} under its icon`).toBeGreaterThanOrEqual(b.icon.bottom - 0.5);
          }
        }
        expect(r.row.over, `${what}: the row past its column`).toBe(0);
        expect(r.sideways, `${what}: the page scrolls sideways`).toBe(0);
        // the row fills the column, edge to edge
        expect(Math.abs(r.buttons[0].left - r.column.left), what).toBeLessThan(0.5);
        expect(Math.abs(r.buttons[4].right - r.column.right), what).toBeLessThan(0.5);
        // equal: to the pixel in English, and where the icons stand alone; with words, a longer word (Deshacer,
        // Gjør om in a wide font) may take a few pixels from the others, never more
        const widths = r.buttons.map((b) => b.width);
        const spread = Math.max(...widths) - Math.min(...widths);
        expect(spread, `${what}: widths ${widths.map((w) => w.toFixed(1)).join(' ')}`).toBeLessThanOrEqual(path === '/' || r.icons ? 0.5 : 6);
        // lined up with the rows of five: Check, Hint, Scan, Steps and Chain below (inside the Assist box's own
        // 1 px border), and on a touch screen the five modes above; wherever that row's own buttons are equal
        // (a long word in a wide font takes room from its neighbours there too)
        const even = (boxes: { top: number; width: number }[]) =>
          boxes.length === 5 && Math.max(...boxes.map((b) => b.top)) - boxes[0].top < 1 && Math.max(...boxes.map((b) => b.width)) - Math.min(...boxes.map((b) => b.width)) <= 0.5;
        if (spread <= 0.5 && even(r.assist))
          for (const [k, b] of r.buttons.entries()) {
            expect(Math.abs(b.left - r.assist[k].left), `${what}: ${b.word} over ${k + 1} of the Assist row`).toBeLessThanOrEqual(1.5);
            expect(Math.abs(b.right - r.assist[k].right), `${what}: ${b.word} over ${k + 1} of the Assist row`).toBeLessThanOrEqual(1.5);
          }
        if (spread <= 0.5 && even(r.mode))
          for (const [k, b] of r.buttons.entries()) expect(Math.abs(b.left - r.mode[k].left), `${what}: ${b.word} under mode ${k + 1}`).toBeLessThanOrEqual(0.5);
      }
    });

    test('Swap held in Corner or Centre mode says where the marks go inside its own button: in words, or as an icon where the row shows icons alone, in every language', async ({ browser }) => {
      const context = await browser.newContext({ ...size.use });
      const page = await context.newPage();
      for (const path of ['/', '/nb/', '/es/'])
        for (const [key, into] of [['KeyX', 'corner'], ['KeyC', 'center']] as const) {
          await open(page, path);
          await page.evaluate(() => document.fonts.ready);
          const what = `${path} at ${size.name}, ${into}`;
          const swap = page.locator('.edit-row button.swap-btn');
          await page.keyboard.press(key);
          await swap.scrollIntoViewIfNeeded();
          const before = await rowOf(page);
          const box = (await swap.boundingBox())!;
          // held for half a second: Gather is armed, and the button says where the marks will go
          await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
          await page.mouse.down();
          await expect(swap).toHaveClass(/gather-armed/);
          await expect(swap).toHaveAccessibleName(GATHER[path][into]);
          const held = await swap.evaluate((b) => {
            const box = (r: DOMRect) => ({ left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height });
            // the words as they are drawn: the boxes of the label's own lines
            const label = b.querySelector('.gather-label');
            const range = document.createRange();
            if (label) range.selectNodeContents(label);
            const row = b.parentElement!;
            const layout = document.querySelector('.layout')!;
            return {
              button: box(b.getBoundingClientRect()),
              over: [b.scrollWidth - b.clientWidth, b.scrollHeight - b.clientHeight],
              words: label ? [...range.getClientRects()].map(box) : null,
              text: label?.textContent ?? null,
              icon: b.querySelector('svg.gather-icon') ? { ...box(b.querySelector('svg.gather-icon')!.getBoundingClientRect()), into: b.querySelector('svg.gather-icon')!.getAttribute('data-into') } : null,
              word: b.querySelector('.edit-word') ? box(b.querySelector('.edit-word')!.getBoundingClientRect()) : null,
              others: [...row.querySelectorAll<HTMLElement>(':scope > button')].map((o) => box(o.getBoundingClientRect())),
              rowOver: row.scrollWidth - row.clientWidth,
              sideways: Math.max(layout.scrollWidth - layout.clientWidth, document.documentElement.scrollWidth - document.documentElement.clientWidth)
            };
          });
          // the row under the finger is as it was: the button no wider or taller, its neighbours where they were
          expect(held.others.map((o) => [o.left, o.width, o.height].map((v) => Math.round(v * 10) / 10)), what).toEqual(before.buttons.map((o) => [o.left, o.width, o.height].map((v) => Math.round(v * 10) / 10)));
          // and nothing is cut or runs under the next button
          expect(held.over, `${what}: Gather's label overflows its button`).toEqual([0, 0]);
          expect(held.rowOver, what).toBe(0);
          expect(held.sideways, what).toBe(0);
          if (before.icons) {
            // icons alone: the arrow and the cell the marks go into, whole inside the button; the words are its name
            expect(held.words, what).toBeNull();
            expect(held.icon?.into, what).toBe(into);
            expect(held.icon!.width, what).toBeGreaterThan(12);
            expect(held.icon!.left, what).toBeGreaterThanOrEqual(held.button.left - 0.5);
            expect(held.icon!.right, what).toBeLessThanOrEqual(held.button.right + 0.5);
            expect(held.icon!.top, what).toBeGreaterThanOrEqual(held.button.top);
            expect(held.icon!.bottom, what).toBeLessThanOrEqual(held.button.bottom);
            expect(held.word!.width, what).toBeLessThanOrEqual(1);
          } else {
            // with words: "→ Corner", every line of it inside the button
            expect(held.icon, what).toBeNull();
            expect(held.text, what).toBe(GATHER[path][into]);
            expect(held.words!.length, what).toBeGreaterThan(0);
            for (const line of held.words!) {
              expect(line.left, `${what}: the words inside the button`).toBeGreaterThanOrEqual(held.button.left);
              expect(line.right, `${what}: the words inside the button`).toBeLessThanOrEqual(held.button.right);
              expect(line.top, what).toBeGreaterThanOrEqual(held.button.top);
              expect(line.bottom, what).toBeLessThanOrEqual(held.button.bottom);
            }
          }
          // slid off the button and lifted: nothing is gathered, and the button is Swap again
          await page.mouse.move(box.x + box.width / 2, box.y - 60);
          await page.mouse.up();
          await expect(swap).not.toHaveClass(/gather-armed/);
          await expect(swap).toHaveAccessibleName(NAMES[path][3]);
          await expect(page.locator('.toast')).toHaveCount(0);
        }
      await context.close();
    });

    test('in English the five line up with Check, Hint, Scan, Steps and Chain, and pressed, the eye changes nothing of the row', async ({ page }) => {
      await open(page);
      await page.evaluate(() => document.fonts.ready);
      const before = await rowOf(page);
      // a 160 px column holds the icons alone, and its rows of five wrap: nothing to line up with there
      if (size.use.viewport.width > 200) {
        expect(before.icons).toBe(false);
        expect(before.assist).toHaveLength(5);
        for (const [k, b] of before.buttons.entries()) expect(Math.abs(b.left - before.assist[k].left), `${b.word} over ${k + 1} of the Assist row`).toBeLessThanOrEqual(1.5);
      } else expect(before.icons).toBe(true);
      await page.getByRole('button', { name: 'Hide marks', exact: true }).click();
      await expect(page.locator('.marks-hidden')).toBeVisible();
      const after = await rowOf(page);
      // (each button's place in its column: the press may have scrolled the page to the button)
      const places = (r: typeof before) => r.buttons.map((b) => [b.left, b.top - r.column.top, b.width, b.height].map((v) => Math.round(v * 10) / 10));
      expect(places(after)).toEqual(places(before));
      expect(after.sideways).toBe(0);
    });
  });
