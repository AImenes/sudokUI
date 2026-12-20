/**
 * The Import dialog as it is drawn, in a real browser (src/ui/Dialogs.tsx,
 * ImportDialog and OwnDoors; src/ui/ImportPreview.tsx; docs/import.md):
 *
 * - its doors are the New game menu's "Your own puzzle", the same
 *   component drawn the same: Paste, Photo or file, Camera where the
 *   browser has one to ask for, and Type it in; a photo, a file and the
 *   camera are read where the tiles stand, and Type it in opens the empty
 *   board;
 * - Paste reads the clipboard into the box on the press, from the dialog
 *   and from the menu's tile, and sends nothing; where the browser hands
 *   nothing over (it refuses, it has no way to read it, the clipboard is
 *   empty), the caret goes into the box and the box says to paste there;
 * - before Load, the board the text gives is drawn small: the givens of a
 *   puzzle string and of another site's link, a pencil-mark grid's
 *   candidates, a position link's entries and marks; a text that reads as
 *   no puzzle says why where the board would stand, quietly, and so does
 *   a day still to come; a daily's address names a day and draws none;
 * - the whole is drawn by the menu's hand: one left and one right edge,
 *   its spaces, sizes, radius and edge, targets a finger high, nothing
 *   sideways, no last line of one word, on the phones people hold and a
 *   computer, in English, Norwegian and Spanish, light, dark and Rosé.
 *
 * The rating beside the board, Load's refusals and Load never moving are
 * tests/e2e/importRating.spec.ts.
 */
import { test, expect, Page, Locator } from '@playwright/test';
import { formatPencilGrid, candidateLists } from '../../src/content/textGrid';
import { encodePosition } from '../../src/state/positionCode';
import { compressToBase64 } from '../../src/content/lzString';
import { gameOnBoard } from './ready';

type Lang = 'en' | 'nb' | 'es';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';
const HARD = '...6..9.1..95....4....4985..241....5....3....9....546..7549....3....12..1.2..3...';
/** a Washington Post puzzle, Unfair with uniqueness */
const WAPO = '.4......1...7.5...9...3.........15.6.....2..8.79......4.2....3...53..8...9..4...7';

const L = {
  en: {
    root: '/',
    title: 'Import a puzzle',
    menu: 'Import',
    newGame: 'New game',
    doors: ['Paste', 'Photo or file', 'Camera', 'Type it in'],
    label: 'Text or link',
    chips: ['81 characters', 'Pencil-mark grid', 'sudokUI link', 'Another site’s link'],
    line: 'Dots or zeros for empty cells. A grid comes with its candidates',
    placeholder: "Paste a puzzle to check its difficulty, save a PNG or play.",
    pasteHere: 'Nothing came from the clipboard. Paste here',
    pasteInBox: 'Nothing came from the clipboard. Paste in the box',
    board: 'The board this text gives',
    load: 'Load puzzle',
    reveal: 'Reveal rating',
    unread: "A puzzle needs exactly 81 characters (digits and dots), a sudokUI link, or a puzzle's link from another sudoku site that sudokUI can read.",
    day: 'This link names a day’s puzzle, which shows once it is loaded'
  },
  nb: {
    root: '/nb/',
    title: 'Importer en oppgave',
    menu: 'Importer',
    newGame: 'Nytt spill',
    doors: ['Lim inn', 'Bilde eller fil', 'Kamera', 'Skriv den inn'],
    label: 'Tekst eller lenke',
    chips: ['81 tegn', 'Rutenett med kandidater', 'sudokUI-lenke', 'Lenke fra en annen side'],
    line: 'Punktum eller nuller for tomme ruter. Et rutenett har med kandidatene sine',
    placeholder: "Lim inn en oppgave for å se vanskelighetsgraden, lagre et PNG-bilde eller spille.",
    pasteHere: 'Utklippstavlen ga ingenting. Lim inn her',
    pasteInBox: 'Utklippstavlen ga ingenting. Lim inn i feltet',
    board: 'Brettet denne teksten gir',
    load: 'Last inn oppgave',
    reveal: 'Vis vanskelighetsgrad',
    unread: 'En oppgave må være nøyaktig 81 tegn (tall og punktum), en sudokUI-lenke eller en oppgavelenke fra en annen sudokuside som sudokUI kan lese.',
    day: 'Denne lenken peker på en dags oppgave, som vises når den er lastet inn'
  },
  es: {
    root: '/es/',
    title: 'Importar un sudoku',
    menu: 'Importar',
    newGame: 'Nueva partida',
    doors: ['Pegar', 'Foto o archivo', 'Cámara', 'Escribirlo'],
    label: 'Texto o enlace',
    chips: ['81 caracteres', 'Cuadrícula de candidatos', 'Enlace de sudokUI', 'Enlace de otra web'],
    line: 'Puntos o ceros para las casillas vacías. Una cuadrícula trae sus candidatos',
    placeholder: "Pega un sudoku para ver su dificultad, guardar un PNG o jugar.",
    pasteHere: 'No llegó nada del portapapeles. Pega aquí',
    pasteInBox: 'No llegó nada del portapapeles. Pega en el cuadro',
    board: 'El tablero que da este texto',
    load: 'Cargar sudoku',
    reveal: 'Ver dificultad',
    unread: 'Un sudoku necesita exactamente 81 caracteres (números y puntos), un enlace de sudokUI o el enlace de un sudoku de otra web de sudokus que sudokUI pueda leer.',
    day: 'Este enlace lleva al sudoku de un día, que se muestra una vez cargado'
  }
} as const;

const dialog = (page: Page, lang: Lang = 'en') => page.getByRole('dialog', { name: L[lang].title });
const box = (page: Page, lang: Lang = 'en') => dialog(page, lang).locator('textarea');
const place = (page: Page, lang: Lang = 'en') => dialog(page, lang).locator('.import-read');
const board = (page: Page, lang: Lang = 'en') => dialog(page, lang).locator('svg.import-board');
const words = (page: Page, lang: Lang = 'en') => dialog(page, lang).locator('.import-refusal');
const loadButton = (page: Page, lang: Lang = 'en') => dialog(page, lang).getByRole('button', { name: L[lang].load, exact: true });
const door = (page: Page, n: 0 | 1 | 2 | 3, lang: Lang = 'en') => dialog(page, lang).getByRole('button', { name: new RegExp(`^${L[lang].doors[n]}`) });

/** every request to the app's API from now on, answered here so nothing reaches a server */
async function watchApi(page: Page) {
  const calls: string[] = [];
  await page.route('**/api/**', async (route) => {
    calls.push(new URL(route.request().url()).pathname);
    await route.fulfill({ status: 204 });
  });
  return calls;
}

/** the page, opened on an Easy game with the welcome seen, and settings of the test's choosing */
async function start(page: Page, { lang = 'en' as Lang, settings }: { lang?: Lang; settings?: Record<string, unknown> } = {}) {
  await page.addInitScript((settings) => {
    localStorage.setItem('sudokui-welcomed', '1');
    if (settings && !localStorage.getItem('sudokui-settings-v1')) localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: settings, version: 2 }));
  }, settings ?? null);
  await page.goto(`${L[lang].root}#p=${EASY}`);
  await gameOnBoard(page, EASY);
  await expect(page.locator('.topbar .game-meta .level-badge')).toBeVisible();
}

async function openImport(page: Page, lang: Lang = 'en') {
  await page.locator('.menu-row button', { hasText: L[lang].menu }).click();
  await expect(dialog(page, lang)).toBeVisible();
}

/** a camera that shows a blank picture, or one that cannot be opened, or none to ask for */
const camera = (page: Page, has: 'works' | 'refuses' | 'none') =>
  page.addInitScript((has) => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value:
        has === 'none'
          ? undefined
          : {
              getUserMedia: async () => {
                if (has === 'refuses') throw new DOMException('denied', 'NotAllowedError');
                const canvas = document.createElement('canvas');
                canvas.width = canvas.height = 320;
                canvas.getContext('2d')!.fillRect(0, 0, 320, 320);
                return canvas.captureStream();
              }
            }
    });
  }, has);

/** a clipboard that hands nothing over: it refuses, the browser has none to read, or it holds no text */
const noClipboard = (page: Page, how: 'refuses' | 'none' | 'empty') =>
  page.addInitScript((how) => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value:
        how === 'none'
          ? undefined
          : {
              readText: () => (how === 'refuses' ? Promise.reject(new DOMException('denied', 'NotAllowedError')) : Promise.resolve('  \n')),
              writeText: () => Promise.resolve()
            }
    });
  }, how);

/**
 * The board as the preview draws it: each cell's digit and whether it is
 * drawn as a given or as an entry (by its ink), and each empty cell's
 * marks, read from where the drawing puts them (ImportPreview.tsx: a cell
 * of 100 units inside a margin of 6, a mark on a 28-unit pitch from 22).
 */
const drawn = (target: Locator) =>
  target.evaluate((svg) => {
    const cells = Array.from({ length: 81 }, () => ({ value: 0, given: false, marks: 0 }));
    const cellOf = (el: Element) => {
      const x = Number(el.getAttribute('x')) - 6;
      const y = Number(el.getAttribute('y')) - 6;
      return { i: Math.floor(y / 100) * 9 + Math.floor(x / 100), cx: x % 100, cy: y % 100 };
    };
    for (const t of svg.querySelectorAll(':scope > text')) {
      const { i } = cellOf(t);
      cells[i].value = Number(t.textContent);
      cells[i].given = t.getAttribute('fill') === 'var(--given)';
      if (!cells[i].given && t.getAttribute('fill') !== 'var(--entered)') throw new Error(`a digit in neither ink: ${t.getAttribute('fill')}`);
    }
    for (const t of svg.querySelectorAll(':scope > g > text')) {
      const { i, cx, cy } = cellOf(t);
      const d = Number(t.textContent);
      // at its digit's place in the cell: column by x, row by y
      const at = Math.round((cx - 22) / 28) + 3 * Math.round((cy - 31) / 28) + 1;
      if (at !== d) throw new Error(`mark ${d} drawn at ${at}'s place`);
      cells[i].marks |= 1 << (d - 1);
    }
    return cells;
  });

/** a puzzle's givens, as the preview should draw them */
const givensOf = (puzzle: string) => [...puzzle].map((ch) => (ch === '.' ? { value: 0, given: false, marks: 0 } : { value: Number(ch), given: true, marks: 0 }));

/** a puzzle as another site's link carries it: an f-puzzles address, its grid compressed as that site writes it */
const otherSiteLink = (puzzle: string) =>
  `https://f-puzzles.com/?load=${compressToBase64(
    JSON.stringify({
      size: 9,
      grid: Array.from({ length: 9 }, (_, r) => Array.from({ length: 9 }, (_, c) => (puzzle[r * 9 + c] === '.' ? {} : { value: Number(puzzle[r * 9 + c]), given: true })))
    })
  )}`;

/** a word broken across lines, or a last line of one word where the words take more than one line: what the hand forbids */
const lines = (target: Locator) =>
  target.evaluate((el) => {
    const tops: number[] = [];
    let broken = 0;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      for (const m of (node.textContent ?? '').matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(node, m.index!);
        range.setEnd(node, m.index! + m[0].length);
        const rows = new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top)));
        if (rows.size > 1) broken++;
        tops.push(Math.min(...rows));
      }
    }
    const last = Math.max(...tops);
    const rows = new Set(tops).size;
    return { broken, rows, orphan: rows > 1 && tops.filter((t) => t === last).length === 1 };
  });

test.describe('the doors', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  /** each tile's name and how it is drawn: its box, and the look the hand gives it */
  const tiles = (modal: Locator) =>
    modal.locator('.own-tile').evaluateAll((els) =>
      els.map((el) => {
        const cs = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        const icon = el.querySelector('svg.own-icon')!.getBoundingClientRect();
        const name = getComputedStyle(el.querySelector('strong')!);
        return {
          name: el.textContent,
          w: Math.round(r.width * 10) / 10,
          h: Math.round(r.height * 10) / 10,
          look: [cs.borderRadius, cs.borderTopWidth, cs.borderTopColor, cs.backgroundColor, cs.color, cs.padding, cs.gap, name.fontSize, name.fontWeight, name.lineHeight, `${icon.width}x${icon.height}`].join(' | ')
        };
      })
    );

  test('are the menu’s own, drawn the same: Paste, Photo or file, Camera and Type it in; without a camera to ask for, three', async ({ page }) => {
    await camera(page, 'works');
    await start(page);
    // the menu's tiles, to draw by
    await page.locator('.menu-row button', { hasText: 'New' }).tap();
    const menu = page.getByRole('dialog', { name: L.en.newGame });
    const theirs = await tiles(menu);
    expect(theirs.map((t) => t.name)).toEqual(['Type it in', 'Paste', 'Photo or file', 'Camera']);
    await page.keyboard.press('Escape');
    await openImport(page);
    const mine = await tiles(dialog(page));
    // the same four, Paste first and Type it in last: Paste is this dialog's own way
    expect(mine.map((t) => t.name)).toEqual([...L.en.doors]);
    for (const tile of mine) {
      const same = theirs.find((t) => t.name === tile.name)!;
      expect(tile.look, tile.name!).toBe(same.look);
      expect(tile.h, `${tile.name}: a finger high, and as high as the menu's`).toBe(same.h);
      expect(tile.h).toBeGreaterThanOrEqual(44);
    }
    // two by two, equal, from the dialog's left edge to its right
    expect(new Set(mine.map((t) => `${t.w}x${t.h}`)).size).toBe(1);
    const edges = await dialog(page).evaluate((m) => {
      const t = [...m.querySelectorAll('.own-tile')].map((el) => el.getBoundingClientRect());
      const area = m.querySelector('textarea')!.getBoundingClientRect();
      return { left: t[0].left - area.left, right: area.right - t[1].right, across: t[1].left - t[0].right, down: t[2].top - t[0].bottom, rows: [t[0].top === t[1].top, t[2].top === t[3].top, t[0].left === t[2].left] };
    });
    expect(edges).toEqual({ left: 0, right: 0, across: 8, down: 8, rows: [true, true, true] });
    // each is named by its words alone, and the icon says nothing more
    for (const n of [0, 1, 2, 3] as const) await expect(door(page, n)).toHaveAccessibleName(L.en.doors[n]);
    // one box for a file, opened by its tile
    await expect(dialog(page).locator('input[type=file]')).toHaveCount(1);
  });

  test('without a camera to ask for there are three: Paste and Photo or file, and Type it in across the row under them', async ({ page }) => {
    await camera(page, 'none');
    await start(page);
    await openImport(page);
    await expect(dialog(page).locator('.own-tile')).toHaveText(['Paste', 'Photo or file', 'Type it in']);
    const rows = await dialog(page).evaluate((m) => {
      const t = [...m.querySelectorAll('.own-tile')].map((el) => el.getBoundingClientRect());
      const area = m.querySelector('textarea')!.getBoundingClientRect();
      return { last: [t[2].left - area.left, area.right - t[2].right], under: t[2].top - t[0].bottom, high: t.map((r) => r.height >= 44) };
    });
    expect(rows).toEqual({ last: [0, 0], under: 8, high: [true, true, true] });
  });

  test('Type it in closes the dialog and opens an empty board to type on, as the menu’s tile does', async ({ page }) => {
    await start(page);
    await openImport(page);
    await door(page, 3).tap();
    await expect(dialog(page)).toHaveCount(0);
    await expect(page.locator('.hint-panel', { hasText: 'Custom puzzle' })).toContainText('(0 so far)');
  });

  test('Photo or file reads a picture from its tile: a picture of no puzzle says why under the tiles, in view, and a printed puzzle lands on the board to check', async ({ page }) => {
    // a printed-looking puzzle, screenshotted as the "photo" (as tests/e2e/newGame.spec.ts draws it)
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
    await start(page);
    await openImport(page);
    const tile = door(page, 1);
    const chooser = page.waitForEvent('filechooser');
    await tile.tap();
    await (await chooser).setFiles({ name: 'blank.png', mimeType: 'image/png', buffer: blank });
    // the refusal the menu's tile gives, under the tiles and over the box, in view
    const refusal = dialog(page).locator('.own-answer .dialog-error');
    await expect(refusal).toHaveText('Only 0 digits could be read, and no grid was found. Printed puzzles only; fill the frame with the grid, in good light, and try again.', { timeout: 20_000 });
    await expect(refusal).toBeInViewport({ ratio: 1 });
    expect(await dialog(page).evaluate((m) => m.querySelector('.own-answer')!.getBoundingClientRect().bottom <= m.querySelector('.import-text')!.getBoundingClientRect().top)).toBe(true);
    await expect(tile).toBeEnabled();
    await expect(tile).toContainText('Photo or file');
    await dialog(page).locator('input[type=file]').setInputFiles({ name: 'puzzle.png', mimeType: 'image/png', buffer: printed });
    await expect(page.locator('.scan-check')).toBeVisible({ timeout: 20_000 });
    await expect(dialog(page)).toHaveCount(0);
    await expect(page.locator('.hint-panel').filter({ hasText: 'Custom puzzle' })).toContainText(`(${EASY.replace(/\./g, '').length} so far)`);
  });

  test('Camera opens the camera under the tiles, in view, what the scan reads said over it and Snap and Cancel under it; Cancel puts it away', async ({ page }) => {
    await camera(page, 'works');
    await start(page);
    await openImport(page);
    const tile = door(page, 2);
    await tile.tap();
    const view = dialog(page).locator('.own-answer .scan-camera');
    await expect(view.locator('video')).toBeVisible();
    await expect(view.locator('video')).toBeInViewport();
    await expect(view.getByRole('button', { name: 'Snap', exact: true })).toBeInViewport({ ratio: 1 });
    for (const name of ['Snap', 'Cancel']) {
      const b = (await view.getByRole('button', { name, exact: true }).boundingBox())!;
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
    await expect(dialog(page).locator('.own-answer .dialog-note')).toContainText('Printed puzzles: a newspaper, a book, a screen. Fill the frame with the grid');
    await expect(tile).toBeDisabled();
    expect(await dialog(page).evaluate((m) => m.scrollWidth > m.clientWidth || document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
    await view.getByRole('button', { name: 'Cancel', exact: true }).tap();
    await expect(view).toHaveCount(0);
    await expect(tile).toBeEnabled();
  });

  test('a camera that cannot be opened says so under the tiles, in view', async ({ page }) => {
    await camera(page, 'refuses');
    await start(page);
    await openImport(page);
    await door(page, 2).tap();
    const refusal = dialog(page).locator('.own-answer .dialog-error');
    await expect(refusal).toHaveText('The camera could not be opened. Take a photo with the camera app and choose the file instead.');
    await expect(refusal).toBeInViewport({ ratio: 1 });
    await expect(dialog(page).locator('.scan-camera')).toHaveCount(0);
  });
});

test.describe('Paste, where the browser hands the clipboard over', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, permissions: ['clipboard-read', 'clipboard-write'] });

  const copy = (page: Page, text: string) => page.evaluate((text) => navigator.clipboard.writeText(text), text);

  test('reads the clipboard into the box on the press: the board shows, the focus stays on Paste, what the box held is replaced, a refusal goes, and nothing is sent', async ({ page }) => {
    const calls = await watchApi(page);
    await start(page);
    await copy(page, WAPO);
    await openImport(page);
    const sent = calls.length;
    await door(page, 0).tap();
    await expect(box(page)).toHaveValue(WAPO);
    await expect(board(page)).toBeVisible();
    expect(await drawn(board(page))).toEqual(givensOf(WAPO));
    await expect(door(page, 0)).toBeFocused();
    await expect(box(page)).toHaveAttribute('placeholder', L.en.placeholder);
    // another puzzle copied: Paste puts it in place of the first
    await copy(page, `  ${HARD}\n`);
    await door(page, 0).tap();
    await expect(box(page)).toHaveValue(`  ${HARD}\n`);
    expect(await drawn(board(page))).toEqual(givensOf(HARD));
    // a refusal of Load's goes as a paste comes
    await box(page).fill('not a puzzle');
    await loadButton(page).tap();
    await expect(words(page)).toHaveClass(/dialog-error/);
    await copy(page, WAPO);
    await door(page, 0).tap();
    await expect(box(page)).toHaveValue(WAPO);
    await expect(words(page)).toBeEmpty();
    // read on the device: nothing went anywhere for it
    await page.waitForTimeout(800);
    expect(calls.slice(sent)).toEqual([]);
    // and Load opens what the board showed
    await loadButton(page).tap();
    await expect(dialog(page)).toHaveCount(0);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1')!).state.info.puzzle)).toBe(WAPO);
  });

  test('the menu’s Paste tile opens Import with the clipboard’s text in its box and its board drawn; the menu row’s Import opens it empty', async ({ page }) => {
    await start(page);
    await copy(page, WAPO);
    await page.locator('.menu-row button', { hasText: 'New' }).tap();
    const menu = page.getByRole('dialog', { name: L.en.newGame });
    await menu.getByRole('button', { name: /^Paste/ }).tap();
    await expect(menu).toHaveCount(0);
    await expect(dialog(page)).toBeVisible();
    await expect(box(page)).toHaveValue(WAPO);
    expect(await drawn(board(page))).toEqual(givensOf(WAPO));
    // the keyboard stays down: the caret is not put in a box that needs nothing typed
    await expect(box(page)).not.toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toHaveCount(0);
    await openImport(page);
    await expect(box(page)).toHaveValue('');
    await expect(box(page)).not.toBeFocused();
    await expect(board(page)).toHaveCount(0);
  });
});

for (const [how, lang] of [
  ['refuses', 'en'],
  ['none', 'nb'],
  ['empty', 'es']
] as const) {
  test.describe(`Paste, where the browser hands nothing over (${how === 'refuses' ? 'it refuses' : how === 'none' ? 'it has no way to read the clipboard' : 'the clipboard holds no text'}), in ${lang}`, () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test('puts the caret in the box, which says in one short line to paste there; what is typed or pasted by hand lands in it', async ({ page }) => {
      await noClipboard(page, how);
      await start(page, { lang });
      await openImport(page, lang);
      await expect(box(page, lang)).toHaveAttribute('placeholder', L[lang].placeholder);
      await door(page, 0, lang).tap();
      await expect(box(page, lang)).toBeFocused();
      await expect(box(page, lang)).toHaveAttribute('placeholder', L[lang].pasteHere);
      await expect(box(page, lang)).toHaveValue('');
      // nothing is refused and nothing else changes: what the box reads still stands under it, and Load where it was
      await expect(words(page, lang)).toBeEmpty();
      await expect(dialog(page, lang).locator('.import-chips li')).toHaveText([...L[lang].chips]);
      // the line shows whole in the box, on no more lines than the box has
      const fits = await box(page, lang).evaluate((el: HTMLTextAreaElement) => {
        const probe = document.createElement('div');
        const cs = getComputedStyle(el);
        probe.style.cssText = `position:absolute;visibility:hidden;white-space:pre-wrap;overflow-wrap:break-word;box-sizing:border-box;width:${el.clientWidth}px;padding:${cs.padding};font:${cs.font};line-height:${cs.lineHeight}`;
        probe.textContent = el.placeholder;
        document.body.appendChild(probe);
        const h = probe.getBoundingClientRect().height;
        probe.remove();
        return h <= el.clientHeight + 0.5;
      });
      expect(fits).toBe(true);
      // a paste by hand, as the keyboard gives it
      await page.keyboard.insertText(WAPO);
      await expect(box(page, lang)).toHaveValue(WAPO);
      expect(await drawn(board(page, lang))).toEqual(givensOf(WAPO));
      // emptied again, the box shows what a puzzle looks like, as before
      await box(page, lang).fill('');
      await expect(box(page, lang)).toHaveAttribute('placeholder', L[lang].placeholder);
    });
  });
}

// the box's own line shows only while the box is empty: where it holds
// text, the place under it says to paste in the box, quietly, in the
// rating's place as Load's refusal stands, and what the box holds is
// selected, so the paste by hand replaces what the button would have
for (const [how, lang, holds, revealed] of [
  ['refuses', 'en', 'puzzle', false],
  ['refuses', 'nb', 'puzzle', true],
  ['none', 'es', 'puzzle', false],
  ['empty', 'en', 'puzzle', true],
  ['refuses', 'es', 'words', false],
  ['none', 'en', 'words', false],
  ['empty', 'nb', 'words', false]
] as const) {
  test.describe(`Paste, where the browser hands nothing over (${how}) and the box holds ${holds === 'puzzle' ? `a puzzle${revealed ? ', its rating revealed' : ''}` : 'words that are no puzzle'}, in ${lang}`, () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test('selects what the box holds, the caret in it, and the place under it says in one short line to paste in the box, until the box changes; Load never moves', async ({ page }) => {
      const calls = await watchApi(page);
      await noClipboard(page, how);
      await start(page, { lang });
      await openImport(page, lang);
      const modal = dialog(page, lang);
      const held = holds === 'puzzle' ? WAPO : 'the hardest one I could find';
      await box(page, lang).fill(held);
      const reveal = modal.getByRole('button', { name: L[lang].reveal });
      if (holds === 'puzzle') {
        await expect(reveal).toBeVisible({ timeout: 15_000 });
        if (revealed) {
          await reveal.tap();
          await expect(modal.locator('.import-save-row:not(.waiting) .import-save')).toBeVisible({ timeout: 15_000 });
        }
      } else await expect(words(page, lang)).toHaveText(L[lang].unread);
      const load0 = await loadButton(page, lang).boundingBox();
      const place0 = (await place(page, lang).boundingBox())!.height;
      // (a rating shown is counted, the one line a batch's wait after it shows: that has gone before the press)
      if (revealed) await expect.poll(() => calls.length).toBeGreaterThan(0);
      const sent = calls.length;
      await door(page, 0, lang).tap();
      // the caret in the box, all it holds selected and nothing of it changed
      await expect(box(page, lang)).toBeFocused();
      await expect(box(page, lang)).toHaveValue(held);
      expect(await box(page, lang).evaluate((el: HTMLTextAreaElement) => [el.selectionStart, el.selectionEnd])).toEqual([0, held.length]);
      // the line, where it shows: in the place under the box, in the quiet ink, said aloud, whole and in view
      await expect(words(page, lang)).toHaveText(L[lang].pasteInBox);
      await expect(words(page, lang)).not.toHaveClass(/dialog-error/);
      await expect(words(page, lang)).toHaveAttribute('aria-live', 'polite');
      await expect(words(page, lang)).toBeInViewport({ ratio: 1 });
      const l = await lines(words(page, lang));
      expect(l.broken, 'words whole').toBe(0);
      // a short line: two rows beside the board in the phone's own typeface, three in a wide one, and the place no higher for it (below)
      expect(l.rows, 'a short line').toBeLessThanOrEqual(3);
      expect(l.orphan, 'no last line of one word').toBe(false);
      // it stands in the rating's place, beside the board that still shows; nothing grows, Load where it was
      if (holds === 'puzzle') {
        expect(await drawn(board(page, lang))).toEqual(givensOf(WAPO));
        await expect(reveal).toHaveCount(0);
        await expect(modal.locator('.import-stack')).toHaveCount(0);
      } else await expect(board(page, lang)).toHaveCount(0);
      await expect(modal.locator('.import-formats')).toHaveCount(0);
      expect((await place(page, lang).boundingBox())!.height).toBe(place0);
      expect(await loadButton(page, lang).boundingBox()).toEqual(load0);
      // pressed again, it is said again: the words come afresh
      await words(page, lang).locator('span').evaluate((el) => ((el as HTMLElement).dataset.heard = '1'));
      await door(page, 0, lang).tap();
      await expect(words(page, lang).locator('span:not([data-heard])')).toHaveText(L[lang].pasteInBox);
      await expect(box(page, lang)).toBeFocused();
      // nothing is read, so nothing is sent for either press (a line would go within a batch's wait)
      await page.waitForTimeout(2500);
      expect(calls.slice(sent)).toEqual([]);
      // a paste by hand, as the keyboard gives it, replaces what the box held; the line goes and the board and its rating come
      await page.keyboard.insertText(EASY);
      await expect(box(page, lang)).toHaveValue(EASY);
      await expect(words(page, lang)).toBeEmpty();
      expect(await drawn(board(page, lang))).toEqual(givensOf(EASY));
      if (revealed) await expect(modal.locator('.import-figure')).toBeVisible({ timeout: 15_000 });
      else await expect(reveal).toBeVisible({ timeout: 15_000 });
      expect(await loadButton(page, lang).boundingBox()).toEqual(load0);
    });
  });
}

for (const lang of ['en', 'nb', 'es'] as const) {
  test.describe(`Paste, where the browser refuses, on a 320 px phone, in ${lang}`, () => {
    test.use({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });

    test('the empty box’s line fits the box and has no last line of one word', async ({ page }) => {
      await noClipboard(page, 'refuses');
      await start(page, { lang });
      await openImport(page, lang);
      await door(page, 0, lang).tap();
      await expect(box(page, lang)).toHaveAttribute('placeholder', L[lang].pasteHere);
      // the line as the box lays it out: its words, the row each stands on
      const rows = await box(page, lang).evaluate((el: HTMLTextAreaElement) => {
        const probe = document.createElement('div');
        const cs = getComputedStyle(el);
        probe.style.cssText = `position:absolute;visibility:hidden;white-space:pre-wrap;overflow-wrap:break-word;box-sizing:border-box;width:${el.clientWidth}px;padding:${cs.padding};font:${cs.font};line-height:${cs.lineHeight}`;
        for (const word of el.placeholder.split(' ')) {
          const span = document.createElement('span');
          span.textContent = word;
          probe.append(span, ' ');
        }
        document.body.appendChild(probe);
        const tops = [...probe.querySelectorAll('span')].map((w) => Math.round(w.getBoundingClientRect().top));
        const fits = probe.getBoundingClientRect().height <= el.clientHeight + 0.5;
        probe.remove();
        return { tops, fits };
      });
      expect(rows.fits).toBe(true);
      const last = Math.max(...rows.tops);
      expect(rows.tops.filter((top) => top === last).length, 'the words on its last line').toBeGreaterThan(1);
    });
  });
}

test.describe('Paste from the menu, where the browser refuses', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('Import opens with the caret in its box, which says to paste there', async ({ page }) => {
    await noClipboard(page, 'refuses');
    await start(page);
    await page.locator('.menu-row button', { hasText: 'New' }).tap();
    await page.getByRole('dialog', { name: L.en.newGame }).getByRole('button', { name: /^Paste/ }).tap();
    await expect(dialog(page)).toBeVisible();
    await expect(box(page)).toBeFocused();
    await expect(box(page)).toHaveAttribute('placeholder', L.en.pasteHere);
    await page.keyboard.insertText(EASY.replace(/\./g, '0'));
    await expect(box(page)).toHaveValue(EASY.replace(/\./g, '0'));
    expect(await drawn(board(page))).toEqual(givensOf(EASY));
  });
});

test.describe('the board a text gives, before Load', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  /** an Easy position: three digits placed, and pencil marks in two cells */
  const position = () => {
    const cells = [...EASY].map((ch) => ({ given: ch !== '.', value: ch === '.' ? 0 : Number(ch), corner: 0, center: 0, excluded: 0, colors: [] as number[] }));
    // (the solution's digits for r1c1, r1c2 and r1c4)
    cells[0].value = 4;
    cells[1].value = 8;
    cells[3].value = 9;
    cells[5].corner = 0b000000101;
    cells[7].center = 0b100000000;
    return cells;
  };

  test('a puzzle string: its givens, in the board’s own ink, on a picture named for a screen reader; and Load opens that board', async ({ page }) => {
    await start(page);
    await openImport(page);
    // nothing to draw while the box is empty: what it reads stands there
    await expect(board(page)).toHaveCount(0);
    await expect(place(page)).toHaveAttribute('data-shows', 'formats');
    await expect(dialog(page).locator('.import-chips li')).toHaveText([...L.en.chips]);
    await expect(dialog(page).locator('.import-formats .new-note')).toHaveText(L.en.line);
    for (const text of [WAPO, WAPO.replace(/\./g, '0'), (WAPO.match(/.{9}/g) ?? []).join('\n')]) {
      await box(page).fill(text);
      await expect(place(page)).toHaveAttribute('data-shows', 'board');
      expect(await drawn(board(page)), text).toEqual(givensOf(WAPO));
    }
    await expect(board(page)).toHaveAttribute('role', 'img');
    await expect(board(page)).toHaveAccessibleName(L.en.board);
    await expect(dialog(page).locator('.import-formats')).toHaveCount(0);
    await expect(words(page)).toBeEmpty();
    // square, from the dialog's left edge, in the board's own colours
    const look = await board(page).evaluate((svg) => {
      const r = svg.getBoundingClientRect();
      const area = svg.closest('.modal')!.querySelector('textarea')!.getBoundingClientRect();
      const css = getComputedStyle(document.documentElement);
      const paper = getComputedStyle(svg.querySelector('rect')!).fill;
      const probe = document.createElement('i');
      probe.style.color = css.getPropertyValue('--cell-bg');
      document.body.appendChild(probe);
      const cell = getComputedStyle(probe).color;
      probe.remove();
      return { w: r.width, h: r.height, left: r.left - area.left, paper: paper === cell };
    });
    expect(look).toEqual({ w: 112, h: 112, left: 0, paper: true });
    await loadButton(page).tap();
    await expect(dialog(page)).toHaveCount(0);
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1')!).state.info.puzzle)).toBe(WAPO);
  });

  test('a pencil-mark grid: its givens, and its candidates as the marks they become', async ({ page }) => {
    await start(page);
    await openImport(page);
    const cells = position().map((c) => (c.given ? c : { ...c, value: 0, corner: 0, center: 0 }));
    await box(page).fill(formatPencilGrid(cells, true, 'unknown'));
    const candidates = candidateLists(cells, true, 'unknown');
    // (a cell with one candidate left is written as one digit, which the grid's readers, Load among them, take as a digit placed)
    const single = (mask: number) => (mask && !(mask & (mask - 1)) ? Math.log2(mask) + 1 : 0);
    const expected = cells.map((c, i) => (c.value || single(candidates[i]) ? { value: c.value || single(candidates[i]), given: true, marks: 0 } : { value: 0, given: false, marks: candidates[i] }));
    expect(expected.filter((c) => c.marks).length).toBeGreaterThan(30);
    const shown = await drawn(board(page));
    expect(shown).toEqual(expected);
    // Load makes them the game's centre marks: what was drawn is what opens
    await loadButton(page).tap();
    await expect(dialog(page)).toHaveCount(0);
    const opened = await page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1')!).state.cells.map((c: { value: number; given: boolean; center: number }) => ({ value: c.value, given: c.given, marks: c.center })));
    expect(opened).toEqual(shown);
  });

  test('a sudokUI link: a puzzle’s givens; a position’s givens, its entries in the entries’ ink, and its marks', async ({ page }) => {
    await start(page);
    await openImport(page);
    await box(page).fill(`https://sudokui.app/p/${HARD}`);
    expect(await drawn(board(page))).toEqual(givensOf(HARD));
    const cells = position();
    await box(page).fill(`look at this: https://sudokui.app/p/${EASY}#s=${encodePosition(cells, false)}`);
    const shown = await drawn(board(page));
    expect(shown).toEqual(cells.map((c) => ({ value: c.value, given: c.given && !!c.value, marks: c.value ? 0 : c.corner | c.center })));
    expect(shown.filter((c) => c.value && !c.given).length).toBe(3);
    expect(shown.filter((c) => c.marks).length).toBe(2);
    // shared with auto candidates on, the board it opens draws every candidate: so does the picture
    await box(page).fill(`https://sudokui.app/p/${EASY}#s=${encodePosition(cells, true)}`);
    const auto = candidateLists(cells, true, 'unknown');
    expect(await drawn(board(page))).toEqual(cells.map((c, i) => ({ value: c.value, given: c.given && !!c.value, marks: auto[i] })));
    // a position cut short on its way leaves the puzzle under it, which is what Load then opens
    await box(page).fill(`https://sudokui.app/p/${EASY}#s=${encodePosition(cells, false).slice(0, 20)}`);
    expect(await drawn(board(page))).toEqual(givensOf(EASY));
  });

  test('another site’s link: the givens it carries', async ({ page }) => {
    await start(page);
    await openImport(page);
    await box(page).fill(otherSiteLink(HARD));
    await expect(place(page)).toHaveAttribute('data-shows', 'board');
    expect(await drawn(board(page))).toEqual(givensOf(HARD));
  });

  test('a text that reads as no puzzle says why where the board would stand, quietly and aloud; made a puzzle, the board comes', async ({ page }) => {
    await start(page);
    await openImport(page);
    const load0 = await loadButton(page).boundingBox();
    for (const [text, why] of [
      ['the hardest one I could find', L.en.unread],
      [WAPO.slice(1), L.en.unread],
      [`${(WAPO.match(/.{9}/g) ?? []).slice(0, 8).join('\n')}\n12`, 'The pencil-mark grid could not be read: it needs 9 rows of 9 cells, each a digit or its candidates.'],
      ['https://sudokupad.app/6dP4FN27HB', "This short link only works on the site it came from. Copy a link that carries the puzzle itself from that site's share or export menu, or paste the puzzle as 81 characters."],
      [`https://sudokui.app/#s=${encodePosition(position(), false).slice(0, 20)}`, 'This link looks cut off, so the entries and marks it shared could not be loaded']
    ] as const) {
      await box(page).fill(text);
      await expect(words(page), text).toHaveText(why);
      await expect(words(page)).not.toHaveClass(/dialog-error/);
      await expect(words(page)).toHaveAttribute('aria-live', 'polite');
      await expect(place(page)).toHaveAttribute('data-shows', 'words');
      await expect(board(page)).toHaveCount(0);
      await expect(dialog(page).locator('.import-formats')).toHaveCount(0);
      // where the board would stand: from the place's top and the dialog's left edge, inside the place, in the quiet ink
      const at = await words(page).evaluate((el) => {
        const r = el.getBoundingClientRect();
        const read = el.closest('.import-read')!.getBoundingClientRect();
        const probe = document.createElement('i');
        probe.style.color = getComputedStyle(document.documentElement).getPropertyValue('--muted');
        document.body.appendChild(probe);
        const muted = getComputedStyle(probe).color;
        probe.remove();
        return { top: r.top - read.top, left: r.left - read.left, inside: r.bottom <= read.bottom + 0.5 && r.right <= read.right + 0.5, quiet: getComputedStyle(el).color === muted };
      });
      expect(at, text).toEqual({ top: 0, left: 0, inside: true, quiet: true });
      expect(await loadButton(page).boundingBox(), `${text}: Load where it was`).toEqual(load0);
    }
    await box(page).fill(WAPO);
    await expect(words(page)).toBeEmpty();
    expect(await drawn(board(page))).toEqual(givensOf(WAPO));
    expect(await loadButton(page).boundingBox()).toEqual(load0);
  });

  test('a daily’s address names a day and draws no board: a line says so; a day still to come says when it opens', async ({ page }) => {
    await start(page);
    await openImport(page);
    await box(page).fill('https://sudokui.app/daily/2026-11-13');
    await expect(dialog(page).locator('.import-day')).toHaveText(L.en.day);
    await expect(board(page)).toHaveCount(0);
    await expect(words(page)).toBeEmpty();
    await expect(dialog(page).getByRole('button', { name: L.en.reveal })).toHaveCount(0);
    await box(page).fill('https://sudokui.app/daily/2099-01-01');
    await expect(dialog(page).locator('.import-day')).toHaveCount(0);
    await expect(words(page)).toHaveText('That daily opens on 1 January 2099');
    await expect(words(page)).not.toHaveClass(/dialog-error/);
    // Load says the same, as its refusal
    await loadButton(page).tap();
    await expect(words(page)).toHaveText('That daily opens on 1 January 2099');
    await expect(words(page)).toHaveClass(/dialog-error/);
    await expect(dialog(page)).toBeVisible();
  });
});

// The hand (docs/new-game.md, "One hand"; docs/import.md): on the phones
// people hold and on a computer, in every language
const SCREENS = [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
  { width: 360, height: 800 },
  { width: 375, height: 667 },
  { width: 390, height: 844 },
  { width: 393, height: 852 },
  { width: 412, height: 915 },
  { width: 430, height: 932 },
  { width: 1280, height: 800 }
];

/** how the dialog is drawn: its edges, its spaces, its sizes and its boxes */
const measure = (modal: Locator) =>
  modal.evaluate((m) => {
    const q = (sel: string) => m.querySelector(sel) as HTMLElement;
    const r = (sel: string) => q(sel).getBoundingClientRect();
    const round = (n: number) => Math.round(n * 10) / 10;
    const area = r('textarea');
    const parts = ['.own-tiles', '.import-text .new-heading', '.import-read', '.import-load'].map((sel) => r(sel));
    const sizes = new Set<number>();
    const walker = document.createTreeWalker(m, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const el = node.parentElement!;
      if (!(node.textContent ?? '').trim() || el.closest('.modal-head, svg, .sr-only') || !el.getClientRects().length) continue;
      sizes.add(parseFloat(getComputedStyle(el).fontSize));
    }
    const boxed = ['.own-tile', 'textarea', '.import-load', '.import-reveal'].map((sel) => q(sel)).filter(Boolean);
    const chips = [...m.querySelectorAll('.import-chips li')].map((el) => el.getBoundingClientRect());
    const d = m.getBoundingClientRect();
    return {
      lefts: parts.map((p) => round(p.left - area.left)),
      rights: parts.map((p) => round(area.right - p.right)),
      /** from the dialog's own edge to its contents, each side */
      margins: [round(area.left - d.left), round(d.right - area.right)],
      tilesToHeading: round(r('.import-text').top - r('.own-tiles').bottom),
      heading: round(r('.import-text .new-heading').height),
      headingToBox: round(area.top - r('.import-text .new-heading').bottom),
      boxToPlace: round(r('.import-read').top - area.bottom),
      placeToLoad: round(r('.import-load').top - r('.import-read').bottom),
      place: round(r('.import-read').height),
      load: round(r('.import-load').height),
      sizes: [...sizes].sort((a, b) => a - b),
      box: parseFloat(getComputedStyle(q('textarea')).fontSize),
      looks: [...new Set(boxed.map((el) => `${getComputedStyle(el).borderRadius} ${getComputedStyle(el).borderTopWidth} ${getComputedStyle(el).borderTopStyle}`))],
      chips: chips.length
        ? { columns: new Set(chips.map((c) => round(c.left))).size, left: round(Math.min(...chips.map((c) => c.left)) - area.left), right: round(area.right - Math.max(...chips.map((c) => c.right))), across: round(chips[1].left - chips[0].right), down: round(chips[2].top - chips[0].bottom) }
        : null,
      sideways: document.documentElement.scrollWidth > window.innerWidth || m.scrollWidth > m.clientWidth,
      inside: d.left >= 0 && d.right <= window.innerWidth && d.top >= 0 && d.bottom <= window.innerHeight,
      scrolls: m.scrollHeight > m.clientHeight
    };
  });

for (const { width, height } of SCREENS) {
  for (const lang of ['en', 'nb', 'es'] as const) {
    test.describe(`drawn by the menu’s hand, ${width}x${height}, in ${lang}`, () => {
      test.use(width < 1000 ? { viewport: { width, height }, hasTouch: true, isMobile: true } : { viewport: { width, height } });

      test('one left and one right edge, the hand’s spaces, sizes, radius and edge, targets a finger high, words whole and no last line of one, nothing sideways; and the board comes without moving Load', async ({ page }) => {
        await camera(page, 'works');
        await start(page, { lang });
        await openImport(page, lang);
        const modal = dialog(page, lang);
        const empty = await measure(modal);
        // everything starts at one left edge and ends at one right edge, the dialog's two margins alike
        expect(empty.lefts, 'one left edge').toEqual([0, 0, 0, 0]);
        expect(empty.rights, 'one right edge').toEqual([0, 0, 0, 0]);
        expect(empty.margins[0]).toBe(empty.margins[1]);
        // the hand's spaces: 16 between the two parts, the heading's row of 24 and 8 under it, 8 from the box to its place, 12 to Load
        expect([empty.tilesToHeading, empty.heading, empty.headingToBox, empty.boxToPlace, empty.placeToLoad]).toEqual([height <= 620 ? 10 : 16, 24, 8, 8, 12]);
        // the hand's three sizes; the box alone is 16 px, so a phone's browser does not zoom the page for it
        for (const size of empty.sizes) expect([11, 13, 15, 16], `a text of ${size} px`).toContain(size);
        expect(empty.box).toBe(16);
        // one radius and one edge for every box and control
        expect(empty.looks).toEqual(['12px 1px solid']);
        // what the box reads: four chips, two by two, their columns under each other, from edge to edge
        expect(empty.chips).toEqual({ columns: 2, left: 0, right: 0, across: 8, down: 8 });
        await expect(modal.locator('.import-chips li')).toHaveText([...L[lang].chips]);
        await expect(modal.locator('.import-formats .new-note')).toHaveText(L[lang].line);
        // the box is named by its heading
        await expect(box(page, lang)).toHaveAccessibleName(L[lang].label);
        expect(empty.sideways).toBe(false);
        expect(empty.inside).toBe(true);
        // on a phone 800 px high and more, and on a computer, the whole dialog shows: nothing to scroll for
        if (height >= 800) expect(empty.scrolls).toBe(false);
        // a finger's room: the tiles, Load and the way out
        for (const target of [...(await modal.locator('.own-tile').all()), loadButton(page, lang)]) expect((await target.boundingBox())!.height).toBeGreaterThanOrEqual(44);
        if (width < 1000) {
          const close = (await modal.locator('.close-btn').boundingBox())!;
          expect(Math.min(close.width, close.height)).toBeGreaterThanOrEqual(44);
        }
        // words whole: a tile's name and a chip, on two lines at most (a name of three words on two lines has one word on one of them, and is balanced)
        for (const part of [...(await modal.locator('.own-tile strong').all()), ...(await modal.locator('.import-chips li').all())]) {
          const l = await lines(part);
          const what = `"${await part.textContent()}"`;
          expect(l.broken, `${what}: words whole`).toBe(0);
          expect(l.rows, `${what}: two lines at most`).toBeLessThanOrEqual(2);
        }
        // a tile's name inside the tile's padding, its icon before it ("Escribirlo" ran 4 px into the padding of a 320 px phone's tile)
        const spare = await modal.locator('.own-tile').evaluateAll((all) =>
          all.map((t) => {
            const name = t.querySelector('strong')!;
            const range = document.createRange();
            range.selectNodeContents(name);
            const cs = getComputedStyle(t);
            const r = t.getBoundingClientRect();
            const words = range.getBoundingClientRect();
            return Math.round(Math.min(words.left - (r.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft)), r.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight) - words.right) * 10) / 10;
          })
        );
        for (const [i, room] of spare.entries()) expect(room, `"${L[lang].doors[i]}": inside its tile's padding`).toBeGreaterThanOrEqual(-0.5);
        // and where words run on, no last line of one word: the line under the chips, the heading
        for (const part of [modal.locator('.import-formats .new-note'), modal.locator('.import-text .new-heading')]) {
          const l = await lines(part);
          const what = `"${await part.textContent()}"`;
          expect(l.broken, `${what}: words whole`).toBe(0);
          expect(l.orphan, `${what}: no last line of one word`).toBe(false);
        }
        // a puzzle pasted, its rating revealed: the board and the rating in the place, the place no higher, Load where it was
        const load0 = await loadButton(page, lang).boundingBox();
        await box(page, lang).fill(WAPO);
        await expect(board(page, lang)).toBeVisible();
        const reveal = modal.getByRole('button', { name: L[lang].reveal });
        await expect(reveal).toBeVisible({ timeout: 15_000 });
        if (width < 1000) expect((await reveal.boundingBox())!.height).toBeGreaterThanOrEqual(44);
        const pasted = await measure(modal);
        expect(pasted.looks).toEqual(['12px 1px solid']);
        expect(pasted.place).toBe(empty.place);
        if (width < 1000) await reveal.tap();
        else await reveal.click();
        await expect(modal.locator('.import-save-row:not(.waiting) .import-save')).toBeVisible({ timeout: 15_000 });
        const revealed = await measure(modal);
        expect(revealed.place, 'the place one height, whatever it holds').toBe(empty.place);
        expect(revealed.sideways).toBe(false);
        for (const size of revealed.sizes) expect([11, 13, 15, 16], `a text of ${size} px`).toContain(size);
        expect(await loadButton(page, lang).boundingBox()).toEqual(load0);
        // the rating's words whole, and the link and the tick a finger high on a phone
        for (const [sel, pressed] of [
          ['.import-figure', false],
          ['.import-save', true],
          ['.import-site', true]
        ] as const) {
          const part = modal.locator(sel);
          expect((await lines(part)).broken, `"${await part.textContent()}": words whole`).toBe(0);
          if (width < 1000 && pressed) expect((await part.boundingBox())!.height, sel).toBeGreaterThanOrEqual(44);
        }
        // whichever of the link and the tick stands lowest keeps a finger's reach and more free over Load, so a tap that just misses Load turns nothing
        const loadTop = (await loadButton(page, lang).boundingBox())!.y;
        for (const sel of ['.import-save', '.import-site']) {
          const part = (await modal.locator(sel).boundingBox())!;
          expect(loadTop - (part.y + part.height), `${sel} over Load`).toBeGreaterThanOrEqual(32);
        }
      });
    });
  }
}

// a short phone (an iPhone SE or 8 in Safari with its bars is 375x548, a
// small Android 360x560, the smallest iPhone 320x568): the dialog may grow
// to 16 px from the window's edges, so Load, its one filled button, shows
// whole as the dialog opens, with nothing to scroll for; and still does
// with a puzzle in the box and its rating revealed
for (const { width, height } of [
  { width: 320, height: 568 },
  { width: 360, height: 560 },
  { width: 360, height: 640 }, // above the compact breakpoint, with a two-line Norwegian title
  { width: 375, height: 548 }
]) {
  for (const lang of ['en', 'nb', 'es'] as const) {
    test.describe(`a short phone, ${width}x${height}, in ${lang}`, () => {
      test.use({ viewport: { width, height }, hasTouch: true, isMobile: true });

      test('Load shows whole as the dialog opens, and with a puzzle pasted and its rating revealed, the dialog 16 px and more from the window’s edges', async ({ page }) => {
        await camera(page, 'works');
        await start(page, { lang });
        await openImport(page, lang);
        const modal = dialog(page, lang);
        /** how much of Load lies outside what the dialog shows, in px (0: whole), and the dialog's room to the window's edges */
        const shown = () =>
          modal.evaluate((m) => {
            const d = m.getBoundingClientRect();
            const l = m.querySelector('.import-load')!.getBoundingClientRect();
            const top = Math.max(d.top + m.clientTop, 0);
            const foot = Math.min(d.top + m.clientTop + m.clientHeight, window.innerHeight);
            return { cut: Math.max(0, Math.round(l.bottom - foot), Math.round(top - l.top)), scrolled: m.scrollTop, above: Math.round(d.top), below: Math.round(window.innerHeight - d.bottom) };
          });
        const open = await shown();
        expect(open, 'as it opens').toMatchObject({ cut: 0, scrolled: 0 });
        expect(open.above).toBeGreaterThanOrEqual(16);
        expect(open.below).toBeGreaterThanOrEqual(16);
        await expect(loadButton(page, lang)).toBeInViewport({ ratio: 1 });
        await box(page, lang).fill(WAPO);
        const reveal = modal.getByRole('button', { name: L[lang].reveal });
        await expect(reveal).toBeVisible({ timeout: 15_000 });
        expect(await shown(), 'a puzzle pasted').toMatchObject({ cut: 0, scrolled: 0 });
        await reveal.tap();
        await expect(modal.locator('.import-save-row:not(.waiting) .import-save')).toBeVisible({ timeout: 15_000 });
        expect(await shown(), 'its rating revealed').toMatchObject({ cut: 0, scrolled: 0 });
        await expect(loadButton(page, lang)).toBeInViewport({ ratio: 1 });
      });
    });
  }
}

for (const theme of ['light', 'dark', 'rose'] as const) {
  test.describe(`in the ${theme} theme`, () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

    test('every word reads at 4.5:1 on the dialog, the quiet ones too, and the board is drawn in the theme’s own board colours', async ({ page }) => {
      await start(page, { settings: { theme, themePicked: true } });
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await openImport(page);
      const modal = dialog(page);
      /** an element's ink against what lies behind it (its own fill, or the dialog's panel), by WCAG's formula */
      const contrast = (target: Locator) =>
        target.evaluate((el) => {
          const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
          const lum = (c: number[]) => {
            const [r, g, b] = c.slice(0, 3).map((v) => {
              const s = v / 255;
              return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
            });
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          let behind = el as HTMLElement;
          while (rgb(getComputedStyle(behind).backgroundColor)[3] === 0 || getComputedStyle(behind).backgroundColor === 'rgba(0, 0, 0, 0)') behind = behind.parentElement!;
          const a = lum(rgb(getComputedStyle(el).color));
          const b = lum(rgb(getComputedStyle(behind).backgroundColor));
          return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        });
      for (const part of [modal.locator('.own-tile strong').first(), modal.locator('.import-text .new-heading'), modal.locator('.import-chips li').first(), modal.locator('.import-formats .new-note'), loadButton(page)])
        expect(await contrast(part), await part.textContent() ?? '').toBeGreaterThanOrEqual(4.5);
      await box(page).fill('the hardest one I could find');
      expect(await contrast(words(page)), 'why, quietly').toBeGreaterThanOrEqual(4.5);
      await loadButton(page).tap();
      await expect(words(page)).toHaveClass(/dialog-error/);
      expect(await contrast(words(page)), 'why, refused').toBeGreaterThanOrEqual(4.5);
      // the board in the theme's own colours: its paper, its lines and its givens are the board's
      await box(page).fill(WAPO);
      const inks = await board(page).evaluate((svg) => {
        const css = getComputedStyle(document.documentElement);
        const resolved = (name: string) => {
          const probe = document.createElement('i');
          probe.style.color = css.getPropertyValue(name);
          document.body.appendChild(probe);
          const c = getComputedStyle(probe).color;
          probe.remove();
          return c;
        };
        return {
          paper: getComputedStyle(svg.querySelector('rect')!).fill === resolved('--cell-bg'),
          line: getComputedStyle(svg.querySelector('line')!).stroke === resolved('--line'),
          given: getComputedStyle(svg.querySelector(':scope > text')!).fill === resolved('--given'),
          main: getComputedStyle(document.querySelector('svg.board rect')!).fill === getComputedStyle(svg.querySelector('rect')!).fill
        };
      });
      expect(inks).toEqual({ paper: true, line: true, given: true, main: true });
    });
  });
}

// a phone zoomed to 200% and to 150% lays the page out this narrow: a tile,
// a chip and the board to a row, Load right under the box, words inside
for (const width of [160, 240]) {
  for (const lang of ['en', 'nb', 'es'] as const) {
    test.describe(`a phone zoomed to ${width} px, in ${lang}`, () => {
      test.use({ viewport: { width, height: Math.round(width * 2.05) }, hasTouch: true, isMobile: true });

      test('a tile and a chip to a row, the board as wide as the dialog under Load, every word inside the dialog and nothing sideways', async ({ page }) => {
        await camera(page, 'works');
        await start(page, { lang });
        await openImport(page, lang);
        const modal = dialog(page, lang);
        const inside = () =>
          modal.evaluate((m) => {
            const area = m.querySelector('textarea')!.getBoundingClientRect();
            const out: string[] = [];
            const walker = document.createTreeWalker(m, NodeFilter.SHOW_TEXT);
            for (let node = walker.nextNode(); node; node = walker.nextNode()) {
              const el = node.parentElement!;
              if (!(node.textContent ?? '').trim() || el.closest('.modal-head, .sr-only, textarea') || !el.getClientRects().length) continue;
              const range = document.createRange();
              range.selectNodeContents(node);
              for (const r of range.getClientRects()) if (r.width > 0 && (r.left < area.left - 0.5 || r.right > area.right + 0.5)) out.push(node.textContent ?? '');
            }
            const columns = (sel: string) => new Set([...m.querySelectorAll(sel)].map((el) => Math.round(el.getBoundingClientRect().left))).size;
            return { out, tiles: columns('.own-tile'), chips: columns('.import-chips li'), sideways: document.documentElement.scrollWidth > window.innerWidth || m.scrollWidth > m.clientWidth };
          });
        expect(await inside()).toEqual({ out: [], tiles: 1, chips: 1, sideways: false });
        await box(page, lang).fill(WAPO);
        await expect(board(page, lang)).toBeVisible();
        const at = await modal.evaluate((m) => {
          const area = m.querySelector('textarea')!.getBoundingClientRect();
          const b = m.querySelector('.import-board')!.getBoundingClientRect();
          const l = m.querySelector('.import-load')!.getBoundingClientRect();
          const round = (n: number) => Math.round(n * 10) / 10;
          return { load: round(l.top - area.bottom), board: round(b.top - l.bottom), left: round(b.left - area.left), right: round(area.right - b.right), square: Math.abs(b.width - b.height) <= 0.5 };
        });
        expect(at).toEqual({ load: 8, board: 12, left: 0, right: 0, square: true });
        expect((await inside()).out).toEqual([]);
      });
    });
  }
}
