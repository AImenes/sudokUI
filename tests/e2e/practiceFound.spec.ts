/**
 * Practice says "found" for any instance of the technique, in a real
 * browser with its real worker (the owner, 14 December 2026: "there might
 * be more than one hidden single on the board, and they might find a
 * correct hidden single but not get the 'found' message"). A hidden
 * single that is not the one the puzzle was prepared for is found a
 * moment after it is placed, once the worker has credited the move with
 * Hidden Single (src/state/gameStore.ts, practised; the game's side is
 * tests/practiceFound.test.ts). The puzzle is pinned by putting it in the
 * pool a practice is served from, where one starts as it is.
 *
 * And the player is never unsure whether the technique is found (the
 * owner, 16 December 2026: "found several naked singles on the board
 * whilst still only one of them reported found"; a player "was unsure if
 * he needed to find the one naked single or all naked singles to get
 * found"). The bar stands under the board on a phone, in sight, and
 * answers two questions at every moment (src/ui/App.tsx, PracticeState;
 * docs/technique-stats.md, "The practice bar"): what there is to do, the
 * goal's words before the find; and whether it is done, the mark at the
 * find, with its one notice and Next puzzle filled, then each further
 * find counted beside the mark without a word. Where there is no goal any
 * more and no find (a hint played the technique; the board is solved
 * without it) the bar says that, and Next puzzle is filled there too.
 * Beside the board, where the bar is at the column's foot and can be
 * under the fold, the top bar's practice label carries the state.
 */
import { test, expect, Page } from '@playwright/test';
import { TECHS, PRACTICE_TECHS } from '../../src/engine/ratings';
import { techNames as nbNames } from '../../src/content/locales/names.nb';
import { techNames as esNames } from '../../src/content/locales/names.es';

/** an Easy puzzle of singles: where Hidden Single is first the next step, r2c5 is the app's target and r1c1, r5c5 and r6c9 are hidden singles too */
const SINGLES = { puzzle: '..6..9..78........7..5..9...13.6..4...71.42...5..9.78...1..7..2........44..9..1..', score: 400, level: 'Easy', techs: ['NAKED_SINGLE', 'FULL_HOUSE', 'HIDDEN_SINGLE'] };

/**
 * an Unfair puzzle whose X-Chain takes 4 out of r7c5 along r7c2 = r3c2 - r1c3 = r1c7 - r9c7 = r9c5:
 * links of single candidates, so the bar offers Build it yourself (until the general Sue de Coq of
 * 17 December 2026 it was .79.251........8...4..81.7..., whose path no longer reaches an X-Chain)
 */
const XCHAIN = { puzzle: '.7...5.9...98.4...1....6...26..3.8..48.....19..1.8..53...1....7...7.81...1.6...3.', score: 1122, level: 'Unfair', techs: ['X_CHAIN'] };
const XCHAIN_NODES = ['r7c2', 'r3c2', 'r1c3', 'r1c7', 'r9c7', 'r9c5'];
const XCHAIN_DIGIT = 4;
/** where the board draws a candidate in its cell, as a share of a cell: digits 1 to 9 in rows of three */
const candidateAt = (digit: number) => ({ x: (2 * ((digit - 1) % 3) + 1) / 6, y: (2 * Math.floor((digit - 1) / 3) + 1) / 6 });

const cellOf = (name: string) => (Number(name[1]) - 1) * 9 + Number(name[3]) - 1;

/** a practice of the technique on the pinned puzzle: it waits in the technique's pool, which a practice takes from first */
async function practise(page: Page, tech: string, entry: typeof SINGLES, path = '/', fromTheStart = false) {
  await page.addInitScript(
    ({ key, entry, fromTheStart }) => {
      localStorage.setItem('sudokui-welcomed', '1');
      if (!localStorage.getItem('sudokui-pools-v15')) localStorage.setItem('sudokui-pools-v15', JSON.stringify({ [key]: [entry] }));
      // "Jump to the technique" off (Settings): the puzzle is played from its start
      if (fromTheStart && !localStorage.getItem('sudokui-settings-v1'))
        localStorage.setItem('sudokui-settings-v1', JSON.stringify({ state: { practiceFastForward: false }, version: 0 }));
    },
    { key: `tech:${tech}`, entry, fromTheStart }
  );
  await page.goto(`${path}#practice=${tech}`);
  await expect(page.locator('.practice-bar')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('svg.board')).toBeVisible();
  // the pinned puzzle, jumped to its technique
  await expect.poll(() => game(page).then((s) => s.info?.puzzle)).toBe(entry.puzzle);
}

/** the game as it is saved */
const game = (page: Page) =>
  page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('sudokui-game-v1') ?? '{}').state ?? {};
    return {
      info: s.info as { puzzle: string; practiceTech: string } | null,
      found: s.practiceFound as boolean,
      finds: (s.practiceFinds ?? []) as { placements: { cell: number; digit: number }[]; eliminations: { cell: number; digit: number }[] }[],
      solution: (s.info?.solution ?? '') as string,
      target: s.practiceTarget as { tech: string; placements: { cell: number; digit: number }[] } | null,
      values: ((s.cells ?? []) as { value: number }[]).map((c) => c.value)
    };
  });

async function select(page: Page, name: string) {
  const box = (await page.locator('svg.board').boundingBox())!;
  const size = box.width / 9;
  const cell = cellOf(name);
  await page.mouse.click(box.x + ((cell % 9) + 0.5) * size, box.y + (Math.floor(cell / 9) + 0.5) * size);
}

/** the toast, and the live region a screen reader hears it from */
const toast = (page: Page, text: string) => page.getByRole('status').filter({ hasText: text });

test.describe('practice: any instance of the technique is found', () => {
  test('a hidden single that is not the one the puzzle was prepared for is found once it is placed, and stays found', async ({ page }) => {
    await practise(page, 'HIDDEN_SINGLE', SINGLES);
    const before = await game(page);
    expect(before.target?.placements).toEqual([{ cell: cellOf('r2c5'), digit: 7 }]);
    expect(before.found).toBe(false);
    await expect(page.locator('.practice-found')).toHaveCount(0);
    // r1c1 is 1, the only place for 1 in its row: a hidden single, and not the app's
    await select(page, 'r1c1');
    await page.keyboard.press('1');
    // the worker's first answer waits for the worker itself to start
    await expect(page.locator('.practice-bar .practice-found')).toHaveText(/found/, { timeout: 15_000 });
    await expect(toast(page, 'You found the Hidden Single 🎯')).toBeVisible();
    const after = await game(page);
    expect(after.found).toBe(true);
    expect(after.values[cellOf('r1c1')]).toBe(1);
    // the prepared one is still to be placed
    expect(after.values[cellOf('r2c5')]).toBe(0);
    // and found stays found on a reload
    await page.reload();
    await expect(page.locator('.practice-bar .practice-found')).toHaveText(/found/);
  });
});

/** the digits each empty cell may still hold, by the digits on the board */
function candidates(values: number[]): number[][] {
  const sees = (a: number, b: number) =>
    a !== b && (Math.floor(a / 9) === Math.floor(b / 9) || a % 9 === b % 9 || (Math.floor(a / 27) === Math.floor(b / 27) && Math.floor((a % 9) / 3) === Math.floor((b % 9) / 3)));
  return values.map((v, cell) => (v ? [] : [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => !values.some((o, at) => o === d && sees(cell, at)))));
}

/** the board's naked singles that are no full house: the last empty cell of a row, column or box is the easier single, and no find in a Naked Single practice */
function nakedSingles(values: number[]): { cell: number; digit: number }[] {
  const cands = candidates(values);
  const houses = (cell: number) => [
    values.filter((_, at) => Math.floor(at / 9) === Math.floor(cell / 9)),
    values.filter((_, at) => at % 9 === cell % 9),
    values.filter((_, at) => Math.floor(at / 27) === Math.floor(cell / 27) && Math.floor((at % 9) / 3) === Math.floor((cell % 9) / 3))
  ];
  return cands.flatMap((c, cell) => (c.length === 1 && houses(cell).every((h) => h.filter((v) => !v).length > 1) ? [{ cell, digit: c[0] }] : []));
}

/** the player places a digit: a tap on the cell, then the key */
async function place(page: Page, cell: number, digit: number) {
  // (a hint panel that opened under the bar may have scrolled the page to itself)
  await page.locator('svg.board').scrollIntoViewIfNeeded();
  const box = (await page.locator('svg.board').boundingBox())!;
  const size = box.width / 9;
  await page.touchscreen.tap(box.x + ((cell % 9) + 0.5) * size, box.y + (Math.floor(cell / 9) + 0.5) * size);
  await page.keyboard.press(String(digit));
  await expect.poll(() => game(page).then((s) => s.values[cell])).toBe(digit);
}

/** the same with a mouse: a click on the cell, then the key */
async function clickPlace(page: Page, cell: number, digit: number) {
  const box = (await page.locator('svg.board').boundingBox())!;
  const size = box.width / 9;
  await page.mouse.click(box.x + ((cell % 9) + 0.5) * size, box.y + (Math.floor(cell / 9) + 0.5) * size);
  await page.keyboard.press(String(digit));
  await expect.poll(() => game(page).then((s) => s.values[cell])).toBe(digit);
}

/** where the bar and its parts stand, and what of it does not fit (the name, the state or a button out of the bar or over another, the page scrolling sideways) */
const bar = (page: Page) =>
  page.evaluate(() => {
    // practise() already waited for the bar. Measure it and its neighbours
    // in one read, without resolving Playwright locators at every width.
    const el = document.querySelector('.practice-bar')!;
    const box = (e: Element) => {
      const r = e.getBoundingClientRect();
      return { top: Math.round(r.top * 10) / 10, bottom: Math.round(r.bottom * 10) / 10, left: Math.round(r.left * 10) / 10, right: Math.round(r.right * 10) / 10, height: Math.round(r.height * 10) / 10 };
    };
    const parts = [...el.querySelectorAll<HTMLElement>('.practice-label, .practice-state, .practice-coach:not(.gone), .practice-actions button')];
    const rects = parts.map(box);
    const own = box(el);
    const misfits: string[] = [];
    if (document.documentElement.scrollWidth > window.innerWidth) misfits.push('the page scrolls sideways');
    rects.forEach((r, i) => {
      if (r.left < own.left - 0.5 || r.right > own.right + 0.5 || r.top < own.top - 0.5 || r.bottom > own.bottom + 0.5) misfits.push(`${parts[i].className} sticks out of the bar`);
      if (parts[i].scrollWidth > parts[i].clientWidth + 1) misfits.push(`${parts[i].className} is clipped`);
      rects.forEach((o, j) => {
        if (j > i && r.left < o.right - 0.5 && o.left < r.right - 0.5 && r.top < o.bottom - 0.5 && o.top < r.bottom - 0.5) misfits.push(`${parts[i].className} overlaps ${parts[j].className}`);
      });
    });
    // the technique's name runs on after "Practicing" as words do, and every line of the two starts at the same left edge
    const tech = el.querySelector<HTMLElement>('.practice-tech')!;
    if (getComputedStyle(tech).display !== 'inline') misfits.push("the technique's name is a box of its own");
    const words = document.createRange();
    words.selectNodeContents(el.querySelector('.practice-label')!);
    const lines = new Map<number, number>();
    for (const r of words.getClientRects()) if (r.width > 1) lines.set(Math.round(r.top), Math.min(lines.get(Math.round(r.top)) ?? Infinity, r.left));
    const lefts = [...lines.values()];
    if (lefts.some((x) => Math.abs(x - lefts[0]) > 1)) misfits.push(`the name's lines start at ${lefts.map((x) => Math.round(x)).join(', ')} px`);
    const next = el.querySelector('.practice-actions button:last-child')!;
    return {
      own,
      next: box(next),
      /** Next puzzle is the filled button, not the quiet one */
      filled: getComputedStyle(next).backgroundColor !== 'rgba(0, 0, 0, 0)',
      board: box(document.querySelector('svg.board')!),
      modes: box(document.querySelector('.mode-row')!),
      edit: box(document.querySelector('.edit-row')!),
      misfits
    };
  });

const WORDS = [
  {
    path: '/',
    goal: 'find any one',
    place: 'Place one digit',
    chain: 'Remove one candidate or build the chain',
    found: 'found',
    once: 'found',
    times: (n: number) => `found, ${n} times`,
    notice: 'You found the Naked Single 🎯',
    next: 'Next puzzle (N)',
    build: 'Build it yourself',
    names: {} as Record<string, string>
  },
  {
    path: '/nb/',
    goal: 'én er nok',
    place: 'Sett inn ett tall',
    chain: 'Fjern én kandidat eller bygg kjeden',
    found: 'funnet',
    once: 'funnet',
    times: (n: number) => `funnet, ${n} ganger`,
    notice: 'Du fant Naken singel 🎯',
    next: 'Neste oppgave (N)',
    build: 'Bygg den selv',
    names: nbNames as Record<string, string>
  },
  {
    path: '/es/',
    goal: 'basta con uno',
    place: 'Coloca un dígito',
    chain: 'Elimina un candidato o construye la cadena',
    found: 'encontrado',
    once: 'encontrado',
    times: (n: number) => `encontrado, ${n} veces`,
    notice: 'Has encontrado Único desnudo 🎯',
    next: 'Otro sudoku (N)',
    build: 'Constrúyela tú',
    names: esNames as Record<string, string>
  }
];

/** the phones most players hold, in CSS pixels */
const PHONES = [[360, 640], [360, 800], [375, 667], [390, 844], [393, 852], [412, 915], [430, 932]] as const;

test.describe('practice on a phone: what there is to do, and whether it is done', () => {
  test.use({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true });

  for (const lang of WORDS) {
    test(`${lang.path}: the goal before the find; the mark, the notice and Next puzzle filled at the first; the count and not a word at the second and third`, async ({ page }) => {
      await practise(page, 'NAKED_SINGLE', SINGLES, lang.path);
      const state = page.locator('.practice-bar .practice-state');
      const mark = page.locator('.practice-bar .practice-found');
      const next = page.locator('.practice-bar').getByRole('button', { name: lang.next, exact: true });
      const said = toast(page, lang.notice);

      // before the find: the goal, in words of one and any, and Next puzzle the quiet button (a skip)
      await expect(state).toHaveText(lang.place);
      await expect(mark).toHaveCount(0);
      await expect(next).toHaveClass('quiet');
      const before = await bar(page);
      expect(before.filled).toBe(false);
      expect(before.misfits).toEqual([]);
      // in sight: right under the board and over the modes, and the keys and the edit row still end over the fold
      expect(before.own.top).toBeGreaterThanOrEqual(before.board.bottom);
      expect(before.own.top - before.board.bottom).toBeLessThanOrEqual(16);
      expect(before.modes.top - before.own.bottom).toBe(8);
      expect(before.edit.bottom).toBeLessThanOrEqual(640);
      // a finger's button
      expect(before.next.height).toBeGreaterThanOrEqual(44);
      // in one column the bar says it alone: the top bar's label, which a phone has no room for, carries no state
      await expect(page.locator('.topbar .practice-top')).toBeHidden();
      // the bar says its state where it is read; nothing in it interrupts a screen reader
      await expect(page.locator('.practice-bar[aria-live], .practice-bar [aria-live], .practice-bar[role="status"], .practice-bar [role="status"], .practice-bar [role="alert"]')).toHaveCount(0);

      // the first find: the prepared naked single
      const start = await game(page);
      const target = start.target!.placements[0];
      expect(start.target!.tech).toBe('NAKED_SINGLE');
      await place(page, target.cell, target.digit);
      await expect(mark).toHaveText(lang.found);
      await expect(page.locator('.practice-bar .practice-count')).toHaveCount(0);
      await expect(said).toBeVisible();
      await expect(next).not.toHaveClass(/quiet/);
      const first = await bar(page);
      expect(first.filled).toBe(true);
      // the button keeps its place and its size, and the bar its height
      expect(first.next).toEqual(before.next);
      expect(first.own).toEqual(before.own);
      expect(first.misfits).toEqual([]);
      // in words for a screen reader, the drawn mark kept from it
      await expect(mark).toHaveAttribute('aria-hidden', 'true');
      await expect(state.locator('.sr-only')).toHaveText(lang.once);

      // the notice goes; a second find and a third are counted without one
      await expect(said).toHaveCount(0, { timeout: 10_000 });
      for (const n of [2, 3]) {
        const more = nakedSingles((await game(page)).values);
        expect(more.length, `a naked single left for find ${n}`).toBeGreaterThan(0);
        await place(page, more[0].cell, more[0].digit);
        // the worker's first answer waits for the worker itself to start
        await expect(mark).toHaveText(`${lang.found} ×${n}`, { timeout: 15_000 });
        await expect(state.locator('.sr-only')).toHaveText(lang.times(n));
        await expect(said).toHaveCount(0);
      }
      // the number takes its one pulse as it changes, and none for a player who asked for less motion
      const count = page.locator('.practice-bar .practice-count');
      await expect(count).toHaveClass(/tick/);
      expect(await count.evaluate((el) => getComputedStyle(el).animationName)).toBe('practice-tick');
      await page.emulateMedia({ reducedMotion: 'reduce' });
      expect(await count.evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      const third = await bar(page);
      expect(third.next).toEqual(before.next);
      expect(third.own).toEqual(before.own);
      expect(third.misfits).toEqual([]);
      await expect(said).toHaveCount(0);

      // kept with the game: each find once, and the count there again after a reload, with no pulse
      const kept = await game(page);
      expect(kept.found).toBe(true);
      expect(kept.finds).toHaveLength(3);
      expect(kept.finds[0]).toEqual({ placements: [target], eliminations: [] });
      await page.reload();
      await expect(mark).toHaveText(`${lang.found} ×3`);
      await expect(count).not.toHaveClass(/tick/);
      await expect(said).toHaveCount(0);
    });

    test(`${lang.path}: the bar fits every phone, found or not, as tall in the one state as in the other, with the language's longest technique name too`, async ({ page }) => {
      const longest = PRACTICE_TECHS.map((t) => lang.names[t] ?? TECHS[t].name).reduce((a, b) => (b.length > a.length ? b : a));
      await practise(page, 'NAKED_SINGLE', SINGLES, lang.path);
      const name = page.locator('.practice-bar strong');
      const served = await name.innerText();
      /** the bar at each width, as served and with the longest name */
      const sweep = async () => {
        const seen: Record<string, { height: number; next: number }> = {};
        for (const tech of [served, longest]) {
          await name.evaluate((el, n) => (el.textContent = n), tech);
          for (const [width, height] of [...PHONES, [320, 568], [160, 320]] as const) {
            await page.setViewportSize({ width, height });
            const at = await bar(page);
            const where = `${lang.path} at ${width} x ${height}, practising ${tech}`;
            expect(at.misfits, where).toEqual([]);
            expect(at.own.left, where).toBeGreaterThanOrEqual(0);
            expect(at.own.right, where).toBeLessThanOrEqual(width);
            // under the board, over the modes
            expect(at.own.top, where).toBeGreaterThanOrEqual(at.board.bottom);
            expect(at.own.bottom, where).toBeLessThanOrEqual(at.modes.top);
            // on a phone as served: the whole bar over the fold, whatever the language
            if (tech === served && width >= 360) expect(at.own.bottom, where).toBeLessThanOrEqual(height);
            seen[`${width}x${height}, ${tech}`] = { height: at.own.height, next: at.next.height };
          }
        }
        await page.setViewportSize({ width: 360, height: 640 });
        await name.evaluate((el, n) => (el.textContent = n), served);
        return seen;
      };
      const before = await sweep();
      const target = (await game(page)).target!.placements[0];
      await place(page, target.cell, target.digit);
      await expect(page.locator('.practice-bar .practice-found')).toHaveText(lang.found);
      // found: neither state is taller than the other, at any width, and the button is as tall
      expect(await sweep()).toEqual(before);
    });
  }

  test('a long Spanish name and a player’s own elimination keep the next button steady', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await practise(page, 'LOCKED_CANDIDATES_2', {
      puzzle: '.74...6.8..67...9.5...91.........2.9...514...4.7.........27...6.5...69..6.2...43.',
      level: 'Hard', score: 926, techs: ['LOCKED_CANDIDATES_2']
    }, '/es/');
    const coach = page.locator('.practice-coach');
    await expect(coach).toHaveText('Ver cómo');
    await expect(page.locator('.practice-label')).toContainText('Candidatos bloqueados (reclamante)');
    await page.evaluate(() => document.fonts.ready);
    // the keys start 2 px under this screen's fold, and Playwright scrolls to a key before it taps it: that is done
    // before the first measure, so what is compared is what the find itself moves
    await page.locator('.num-btn').first().scrollIntoViewIfNeeded();
    const before = await bar(page);
    expect(before.misfits).toEqual([]);
    const c = (await coach.boundingBox())!;
    expect(c.width).toBeCloseTo(before.next.right - before.next.left, 0);
    expect(c.height).toBe(before.next.height);
    expect(before.own.right - before.next.right).toBe(12);
    expect(before.own.bottom - before.next.bottom).toBe(12);
    // Strike 1 at r7c1, without opening the hint.
    await page.locator('.mode-btn').nth(2).tap();
    await select(page, 'r7c1');
    await page.locator('.num-btn').first().tap();
    const mark = page.locator('.practice-bar .practice-found');
    await expect(mark).toHaveText('encontrado');
    await expect(coach).toBeHidden();
    await expect(toast(page, 'Has encontrado Candidatos bloqueados (reclamante) 🎯')).toHaveAttribute('data-inline', '');
    const after = await bar(page);
    expect(after.misfits).toEqual([]);
    expect(after.next).toEqual(before.next);
    expect(after.own).toEqual(before.own);
    expect((await mark.boundingBox())!.height).toBeLessThanOrEqual(18);
  });

  test('Show me explains the prepared step without playing it or claiming a find', async ({ page }) => {
    await practise(page, 'NAKED_SINGLE', SINGLES);
    const coach = page.locator('.practice-coach');
    const before = await game(page);
    await expect(coach).toHaveText('Show me');
    await coach.tap();
    await expect(page.locator('.hint-panel').getByRole('button', { name: 'Apply step' })).toBeVisible();
    await expect(coach).toHaveAttribute('aria-expanded', 'true');
    await coach.tap();
    await expect(page.locator('.hint-panel')).toHaveCount(0);
    expect((await game(page)).values).toEqual(before.values);
    expect((await game(page)).found).toBe(false);
  });

  test('Next puzzle starts from none: the goal again, and no mark', async ({ page }) => {
    await practise(page, 'NAKED_SINGLE', SINGLES);
    const target = (await game(page)).target!.placements[0];
    await place(page, target.cell, target.digit);
    await expect(page.locator('.practice-bar .practice-found')).toHaveText('found');
    const layout = page.locator('.layout');
    await layout.evaluate(el => { el.scrollTop = 80; });
    expect(await layout.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
    await page.locator('.practice-bar').getByRole('button', { name: 'Next puzzle (N)', exact: true }).tap();
    await expect.poll(() => game(page).then((s) => s.info?.puzzle), { timeout: 20_000 }).not.toBe(SINGLES.puzzle);
    await expect(page.locator('.practice-bar .practice-state')).toHaveText('Place one digit');
    await expect(page.locator('.practice-bar .practice-found')).toHaveCount(0);
    await expect(page.locator('.practice-bar').getByRole('button', { name: 'Next puzzle (N)', exact: true })).toHaveClass('quiet');
    await expect.poll(() => layout.evaluate(el => el.scrollTop)).toBe(0);
    const fresh = await game(page);
    expect(fresh.found).toBe(false);
    expect(fresh.finds).toEqual([]);
  });

  test('Hidden Single: a naked single played is no find, before the first hidden single or after it', async ({ page }) => {
    // played from its start, where the board holds naked singles as well
    await practise(page, 'HIDDEN_SINGLE', SINGLES, '/', true);
    const state = page.locator('.practice-bar .practice-state');
    const mark = page.locator('.practice-bar .practice-found');
    /** the game's tally of the player's own moves by technique, as it is saved once a move's credit is back */
    const tally = () => page.evaluate(() => (JSON.parse(localStorage.getItem('sudokui-stats-v1') ?? '{}').state?.game?.unaided ?? {}) as Record<string, number>);
    await expect(state).toHaveText('Play until you can place a digit with this technique');
    // r4c7 holds one candidate, 5: a naked single, the easier technique
    await place(page, cellOf('r4c7'), 5);
    await expect.poll(tally, { timeout: 15_000 }).toEqual({ NAKED_SINGLE: 1 });
    await expect(state).toHaveText('Play until you can place a digit with this technique');
    await expect(mark).toHaveCount(0);
    expect((await game(page)).found).toBe(false);
    // r6c3 is the only place for 4 in its box: a hidden single, and the first find
    await place(page, cellOf('r6c3'), 4);
    await expect(mark).toHaveText('found', { timeout: 15_000 });
    // r4c9 holds one candidate now, 9: a naked single again, and the count stays
    await place(page, cellOf('r4c9'), 9);
    await expect.poll(tally, { timeout: 15_000 }).toEqual({ NAKED_SINGLE: 2, HIDDEN_SINGLE: 1 });
    await expect(mark).toHaveText('found');
    await expect(page.locator('.practice-bar .practice-count')).toHaveCount(0);
    const after = await game(page);
    expect(after.finds).toEqual([{ placements: [{ cell: cellOf('r6c3'), digit: 4 }], eliminations: [] }]);
  });

  test('after a hint has played the technique the bar says so and asks for nothing more: Next puzzle is filled, the bar as tall, and a find of the player\'s own is still found', async ({ page }) => {
    await practise(page, 'NAKED_SINGLE', SINGLES);
    const state = page.locator('.practice-bar .practice-state');
    const next = page.locator('.practice-bar').getByRole('button', { name: 'Next puzzle (N)', exact: true });
    await expect(state).toHaveText('Place one digit');
    const before = await bar(page);
    await page.getByRole('button', { name: /Hint/ }).first().tap();
    const use = page.getByRole('button', { name: 'Use Hint' });
    if (await use.count()) await use.tap();
    // the hint shows the technique: the goal stands, the move is still the player's to make
    await page.getByRole('button', { name: 'Show me' }).tap();
    await expect(state).toHaveText('Place one digit');
    await expect(next).toHaveClass('quiet');
    await page.getByRole('button', { name: 'Apply step' }).tap();
    // the hint made the move: not the player's own, and no goal either. Once the prepared step is played most boards hold no other instance to find, so the bar asks for none
    await expect(state).toHaveText('a hint played it');
    await expect(page.locator('.practice-bar .practice-found')).toHaveCount(0);
    // the next thing to do is the next puzzle
    await expect(next).not.toHaveClass(/quiet/);
    await page.locator('svg.board').scrollIntoViewIfNeeded();
    const played = await bar(page);
    expect(played.filled).toBe(true);
    expect(played.misfits).toEqual([]);
    expect(played.own.height).toBe(before.own.height);
    expect(played.next.height).toBe(before.next.height);
    expect(played.next.top - played.own.top).toBe(before.next.top - before.own.top);
    const hinted = await game(page);
    expect(hinted.found).toBe(false);
    expect(hinted.finds).toEqual([]);
    // it stays so over a reload (which brings the game back paused)
    await page.reload();
    await expect(state).toHaveText('a hint played it');
    await expect(next).not.toHaveClass(/quiet/);
    await page.getByRole('button', { name: /Resume \(P\)/ }).tap();
    // and a naked single of the player's own, where the board has one, is found all the same
    const own = nakedSingles(hinted.values);
    expect(own.length).toBeGreaterThan(0);
    await place(page, own[0].cell, own[0].digit);
    await expect(page.locator('.practice-bar .practice-found')).toHaveText('found', { timeout: 15_000 });
    await expect(next).not.toHaveClass(/quiet/);
  });

  test('a board solved without the technique says "not found" once every credit is in, with Next puzzle filled: nothing can be found on a solved board', async ({ page }) => {
    await practise(page, 'HIDDEN_SINGLE', SINGLES);
    const state = page.locator('.practice-bar .practice-state');
    const next = page.locator('.practice-bar').getByRole('button', { name: 'Next puzzle (N)', exact: true });
    await expect(state).toHaveText('Place one digit');
    const before = await bar(page);
    // the game as saved, solved but for three cells, each the last of its row, column and box: a full house, the easier single, and no find
    const last = ['r1c1', 'r5c5', 'r9c9'].map(cellOf);
    await page.addInitScript((last) => {
      if (sessionStorage.getItem('nearly')) return;
      sessionStorage.setItem('nearly', '1');
      const all = JSON.parse(localStorage.getItem('sudokui-game-v1')!);
      (all.state.cells as { value: number }[]).forEach((c, i) => {
        if (!last.includes(i)) c.value = Number(all.state.info.solution[i]);
      });
      localStorage.setItem('sudokui-game-v1', JSON.stringify(all));
    }, last);
    await page.goto('/');
    await expect.poll(() => game(page).then((s) => s.values.filter((v) => !v).length)).toBe(3);
    await expect(state).toHaveText('Place one digit');
    const solution = (await game(page)).solution;
    for (const cell of last.slice(0, 2)) await place(page, cell, Number(solution[cell]));
    // not solved yet: the goal stands
    await expect(state).toHaveText('Place one digit');
    await expect(next).toHaveClass('quiet');
    await place(page, last[2], Number(solution[last[2]]));
    // the win screen says it was passed by, once the moves are credited
    await expect(page.getByText('You solved it without playing the Hidden Single. Next time, look for it first')).toBeVisible({ timeout: 15_000 });
    await page.keyboard.press('Escape');
    await expect(page.locator('.modal')).toHaveCount(0);
    // and so does the bar under the full board, in place of a goal nobody can meet
    await expect(state).toHaveText('not found');
    await expect(page.locator('.practice-bar .practice-found')).toHaveCount(0);
    await expect(next).not.toHaveClass(/quiet/);
    await page.locator('svg.board').scrollIntoViewIfNeeded();
    const over = await bar(page);
    expect(over.filled).toBe(true);
    expect(over.misfits).toEqual([]);
    expect(over.own.height).toBe(before.own.height);
    expect((await game(page)).found).toBe(false);
    // a reload keeps the words
    await page.reload();
    await expect(state).toHaveText('not found');
    await expect(next).not.toHaveClass(/quiet/);
  });
});

test.describe('practice of a technique the chain trainer can build: the bar keeps its height and Next puzzle its place', () => {
  test.use({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true });

  /** the bar's height and where Next puzzle stands in it, on every phone, at 320 px, zoomed, and in the 300 px column beside the board */
  const sweep = async (page: Page, where: string) => {
    const seen: Record<string, { height: number; nextDown: number; nextHeight: number }> = {};
    for (const [width, height] of [...PHONES, [320, 568], [160, 320], [1280, 800]] as const) {
      const size = page.viewportSize()!;
      if (size.width !== width || size.height !== height) await page.setViewportSize({ width, height });
      const at = await bar(page);
      expect(at.misfits, `${where} at ${width} x ${height}`).toEqual([]);
      seen[`${width}x${height}`] = { height: at.own.height, nextDown: Math.round((at.next.top - at.own.top) * 10) / 10, nextHeight: at.next.height };
    }
    await page.setViewportSize({ width: 360, height: 640 });
    return seen;
  };

  for (const lang of WORDS) {
    test(`${lang.path}: as tall before the find, with the trainer open, found in it and with it closed again; the chain built there is the find, and Build it yourself goes without a gap closing`, async ({ page }) => {
      await practise(page, 'X_CHAIN', XCHAIN, lang.path);
      const state = page.locator('.practice-bar .practice-state');
      const next = page.locator('.practice-bar').getByRole('button', { name: lang.next, exact: true });
      const build = page.locator('.practice-bar').getByRole('button', { name: lang.build, exact: true });
      await expect(state).toHaveText(lang.chain);
      await expect(build).toBeVisible();
      await expect(next).toHaveClass('quiet');
      const before = await sweep(page, `${lang.path} before the find`);

      // the trainer open: Build it yourself is out of reach, and nothing in the bar has moved
      await build.tap();
      await expect(page.locator('.hint-panel[role="region"]')).toBeVisible();
      await expect(build).toHaveCount(0);
      await expect(page.locator('.practice-actions button')).toHaveCount(2);
      expect(await sweep(page, `${lang.path} with the trainer open`)).toEqual(before);

      // the chain built, candidate by candidate: each 4 where the board draws it, the first of its cell's middle row
      for (const name of XCHAIN_NODES) {
        await page.locator('svg.board').scrollIntoViewIfNeeded();
        const box = (await page.locator('svg.board').boundingBox())!;
        const size = box.width / 9;
        const cell = cellOf(name);
        const at = candidateAt(XCHAIN_DIGIT);
        await page.touchscreen.tap(box.x + ((cell % 9) + at.x) * size, box.y + (Math.floor(cell / 9) + at.y) * size);
      }
      // found, by the third way: the mark, one find, Next puzzle filled
      await expect(page.locator('.practice-bar .practice-found')).toHaveText(lang.found);
      await expect(next).not.toHaveClass(/quiet/);
      const built = await game(page);
      expect(built.found).toBe(true);
      expect(built.finds).toEqual([{ placements: [], eliminations: [{ cell: cellOf('r7c5'), digit: XCHAIN_DIGIT }] }]);
      expect(await sweep(page, `${lang.path} found, the trainer open`)).toEqual(before);

      // the trainer closed: Build it yourself stays gone, its place kept, and the bar is as it was
      await page.keyboard.press('Escape');
      await expect(page.locator('.hint-panel[role="region"]')).toHaveCount(0);
      await expect(build).toHaveCount(0);
      // (not drawn, not reached by Tab, not read out)
      const gone = page.locator('.practice-actions button').first();
      await expect(gone).toBeHidden();
      await expect(gone).toBeDisabled();
      expect(await sweep(page, `${lang.path} found`)).toEqual(before);
    });
  }

  test('the trainer closed by the keyboard after the chain is built hands the focus to Next puzzle, the one button left', async ({ page }) => {
    await practise(page, 'X_CHAIN', XCHAIN);
    const next = page.locator('.practice-bar').getByRole('button', { name: 'Next puzzle (N)', exact: true });
    const build = page.locator('.practice-bar').getByRole('button', { name: 'Build it yourself', exact: true });
    const panel = page.getByRole('region', { name: 'Build a chain' });
    await build.focus();
    await page.keyboard.press('Enter');
    await expect(panel).toBeFocused();
    for (const name of XCHAIN_NODES) {
      const box = (await page.locator('svg.board').boundingBox())!;
      const size = box.width / 9;
      const cell = cellOf(name);
      const at = candidateAt(XCHAIN_DIGIT);
      await page.touchscreen.tap(box.x + ((cell % 9) + at.x) * size, box.y + (Math.floor(cell / 9) + at.y) * size);
    }
    await expect(page.locator('.practice-bar .practice-found')).toHaveText('found');
    await expect(toast(page, 'You built the X-Chain yourself 🎯')).toBeVisible();
    await expect(page.locator('.practice-bar .hint-level')).toHaveText(XCHAIN_NODES.length + ' candidates');
    await page.locator('.practice-bar').getByRole('button', { name: 'Close' }).focus();
    await page.keyboard.press('Enter');
    await expect(panel).toHaveCount(0);
    await expect(next).toBeFocused();
  });
});

test.describe('practice beside the board: the top bar says what the bar at the column\'s foot says, where that one can be under the fold', () => {
  // a laptop 768 px tall, with the browser's own bars taken off
  test.use({ viewport: { width: 1366, height: 657 } });

  /** the top bar's practice state: its words, and what of it is not in sight */
  const top = (page: Page) =>
    page.locator('.topbar .practice-top').evaluate(async (el) => {
      // (the count's pulse over: it is drawn larger than its place for a moment)
      await Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished));
      const r = el.getBoundingClientRect();
      const meta = el.closest('.game-meta')!.getBoundingClientRect();
      const right = document.querySelector('.topbar-right')!.getBoundingClientRect();
      const misfits: string[] = [];
      if (getComputedStyle(el).display === 'none' || r.width === 0) misfits.push('not drawn');
      if (r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth) misfits.push('out of the window');
      if (r.left < meta.left - 0.5 || r.right > meta.right + 0.5) misfits.push('cut by the bar');
      if (r.right > right.left + 0.5) misfits.push('under the timer');
      if (el.scrollWidth > el.clientWidth + 1) misfits.push('cut short');
      const badge = document.querySelector('.topbar .practice-badge')!.getBoundingClientRect();
      if (badge.right > r.left + 0.5) misfits.push('over its label');
      return { misfits, fit: document.querySelector('.game-meta')!.getAttribute('data-fit'), barTop: document.querySelector('.practice-bar')!.getBoundingClientRect().top };
    });

  for (const lang of WORDS) {
    test(`${lang.path}: the goal, the mark and the count stand after the top bar's practice label, in sight and whole, down to the narrowest window with the controls beside the board`, async ({ page }) => {
      await practise(page, 'NAKED_SINGLE', SINGLES, lang.path);
      const state = page.locator('.topbar .practice-top');
      const mark = state.locator('.practice-found');
      const own = page.locator('.practice-bar .practice-state');
      // before the find: the goal, as on the bar
      await expect(state).toHaveText(lang.goal);
      await expect(own).toHaveText(lang.place);
      expect((await top(page)).misfits).toEqual([]);
      // the first find: the prepared naked single, by a click and a key
      const start = await game(page);
      const target = start.target!.placements[0];
      await clickPlace(page, target.cell, target.digit);
      await expect(mark).toHaveText(lang.found);
      await expect(mark).toHaveAttribute('aria-hidden', 'true');
      await expect(state.locator('.sr-only')).toHaveText(lang.once);
      await expect(toast(page, lang.notice)).toBeVisible();
      expect((await top(page)).misfits).toEqual([]);
      // a second: the count, in both places
      const more = nakedSingles((await game(page)).values);
      expect(more.length).toBeGreaterThan(0);
      await clickPlace(page, more[0].cell, more[0].digit);
      await expect(mark).toHaveText(`${lang.found} ×2`, { timeout: 15_000 });
      await expect(state.locator('.sr-only')).toHaveText(lang.times(2));
      await expect(page.locator('.practice-bar .practice-found')).toHaveText(`${lang.found} ×2`);
      // no live region here either: a tick interrupts nobody
      await expect(page.locator('.topbar .practice-top[aria-live], .topbar .practice-top [aria-live], .topbar .practice-top[role="status"]')).toHaveCount(0);
      // with the language's longest technique name the label gives way, never the state
      const longest = PRACTICE_TECHS.map((t) => lang.names[t] ?? TECHS[t].name).reduce((a, b) => (b.length > a.length ? b : a));
      const served = await page.locator('.practice-bar strong').innerText();
      for (const tech of [served, longest]) {
        await page.locator('.topbar .practice-badge').evaluate((el, [from, to]) => (el.textContent = el.textContent!.replace(from, to)), [tech === served ? longest : served, tech]);
        for (const [width, height] of [[1366, 657], [1280, 720], [1024, 700], [900, 700], [861, 600]] as const) {
          await page.setViewportSize({ width, height });
          await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
          expect((await top(page)).misfits, `${lang.path} at ${width} x ${height}, practising ${tech}`).toEqual([]);
          await expect(state).toBeVisible();
        }
      }
    });
  }

  test('where the board has the controls under it the top bar carries no state: the bar under the board says it', async ({ page }) => {
    await practise(page, 'NAKED_SINGLE', SINGLES);
    await expect(page.locator('.topbar .practice-top')).toBeVisible();
    for (const width of [860, 700, 561]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(page.locator('.topbar .practice-top')).toBeHidden();
      await expect(page.locator('.practice-bar .practice-state')).toBeVisible();
    }
  });
});

const TWO_FOURS = {
  puzzle: '.24.9.....3.6.7.8.5........2...3....6....5.92.8....6...18......9..36.8..3....9.7.',
  score: 1534, level: 'Hard', techs: ['X_WING']
};
const RECTANGLE = {
  puzzle: '8...57.3....2.8....4.....2..............9.6.4.1.....5.52..19.78.3..7.2...74.8.51.',
  score: 1206, level: 'Hard', techs: ['UNIQUENESS_4']
};

test.describe('first practice on a small touchscreen', () => {
  test.use({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true });

  test('the suggested keypad sequence strikes a candidate and earns a find without entering a digit', async ({ page }) => {
    await practise(page, 'LOCKED_CANDIDATES_1', { ...TWO_FOURS, techs: ['LOCKED_CANDIDATES_1'] });
    await expect(page.locator('.practice-input')).toHaveText('Cell → Corner → digit');
    const before = await game(page);
    const board = (await page.locator('svg.board').boundingBox())!;
    await page.touchscreen.tap(board.x + 7.5 * board.width / 9, board.y + 2.5 * board.height / 9);
    await page.locator('.mode-row').getByRole('button', { name: /^Corner/ }).tap();
    await page.locator('.num-btn').nth(5).tap();
    await expect(page.locator('.practice-progress')).toHaveText('1 of 2 removed');
    await expect(page.locator('.practice-input')).toHaveCount(0);
    const after = await game(page);
    expect(after.values).toEqual(before.values);
    expect(after.finds).toHaveLength(1);
    expect(after.finds[0].eliminations).toContainEqual({ cell: cellOf('r3c8'), digit: 6 });
  });

  test('Next puzzle is distinct from the visible walkthrough and its forward arrow', async ({ page }) => {
    await practise(page, 'UNIQUENESS_4', RECTANGLE);
    await page.locator('.practice-coach').tap();
    const next = page.locator('.practice-next-short');
    await expect(next).toBeVisible();
    await expect(next).toHaveText('Next puzzle');
    const walk = page.getByRole('button', { name: 'Walk through it' });
    await expect(walk).toBeInViewport({ ratio: 1 });
    await walk.tap();
    const forward = page.locator('.hint-walk-nav button').last();
    await expect(forward).toBeInViewport({ ratio: 1 });
    await forward.tap();
    await expect(page.locator('.hint-walk-count')).toHaveText(/^2 of /);
    expect((await game(page)).info?.puzzle).toBe(RECTANGLE.puzzle);
  });

  for (const path of ['/', '/nb/', '/es/', '/de/', '/fr/']) {
    test(`${path} a short phone keeps the grid and the first explanation together`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 568 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.addInitScript(() => localStorage.setItem('sudokui-settings-v1', JSON.stringify({
        state: { theme: 'charcoal', themePicked: true, appFont: 'dm', buttonStyle: 'smooth', fitAssist: true }, version: 3
      })));
      await practise(page, 'UNIQUENESS_4', RECTANGLE, path);
      await page.evaluate(() => document.fonts.ready);
      await page.locator('.practice-coach').tap();
      const walk = page.locator('.hint-actions button').first();
      await walk.tap();
      await expect(page.locator('.hint-walk-nav')).toBeInViewport({ ratio: 1 });
      await expect(page.locator('.hint-walk-text')).toBeInViewport();
      await expect(page.locator('svg.board')).toBeInViewport({ ratio: 1 });
      await expect(page.locator('.practice-label')).toBeInViewport({ ratio: 1 });
      await expect(page.locator('.practice-input')).toBeHidden();
      await walk.tap();
      await expect(page.locator('.practice-input')).toBeVisible();
    });
  }
});

test.describe('practice explanations and optional follow-up', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  for (const [path, width, height] of [
    ['/', 1440, 1280], ['/es/', 320, 568], ['/de/', 568, 320], ['/fr/', 390, 844], ['/nb/', 768, 1024]
  ] as const) {
    test(path + ' ' + width + '×' + height + ' points at the right cell without making a move and keeps walk controls still', async ({ page }) => {
      await page.setViewportSize({ width, height });
      await practise(page, 'UNIQUENESS_4', RECTANGLE, path);
      await page.evaluate(() => document.fonts.ready);
      await select(page, 'r1c2');
      await page.locator('.practice-coach').click();
      const panel = page.locator('.hint-panel[data-joined]');
      await expect(panel).toBeVisible();
      await expect(panel.locator('.hint-close')).toBeHidden();
      await expect(panel.locator('.hint-actions button')).toHaveCount(2);
      await expect(panel.locator('.hint-tools button')).toHaveCount(3);
      const position = () => page.evaluate(() => {
        const { cells, practiceFinds, assisted } = JSON.parse(localStorage.getItem('sudokui-game-v1')!).state;
        return { cells, practiceFinds, assisted, selection: document.querySelector('#board-status')!.textContent };
      });
      await expect(page.locator('#board-status')).not.toBeEmpty();
      const before = await position();
      const first = panel.locator('.hint-cell').filter({ hasText: 'r2c9' }).first();
      const second = panel.locator('.hint-cell').filter({ hasText: 'r3c9' }).first();
      const outline = page.locator('svg.board .hint-outline');
      await first.click();
      await expect(outline).toHaveCount(1);
      await expect(first).toHaveAttribute('aria-pressed', 'true');
      await expect(outline.locator('rect').last()).toHaveAttribute('x', '808');
      await expect(outline.locator('rect').last()).toHaveAttribute('y', '108');
      await expect(outline).toBeInViewport();
      await second.click();
      await expect(first).toHaveAttribute('aria-pressed', 'false');
      await expect(outline.locator('rect').last()).toHaveAttribute('y', '208');
      await second.click();
      await expect(outline).toHaveCount(0);
      expect(await position()).toEqual(before);
      const walk = panel.locator('.hint-actions button').first();
      await walk.focus();
      await page.keyboard.press('Enter');
      await expect(walk).toBeFocused();
      const nav = panel.locator('.hint-walk-nav');
      const forward = nav.locator('button').last();
      await expect(forward).toBeInViewport({ ratio: 1 });
      const opening = panel.locator('.hint-walk-text');
      await expect(opening).toBeInViewport();
      expect(await opening.evaluate(text => {
        const rect = text.getBoundingClientRect();
        const lines = Math.min(rect.height, 3 * parseFloat(getComputedStyle(text).lineHeight));
        return rect.top + lines <= text.closest('.layout')!.getBoundingClientRect().bottom;
      })).toBe(true);
      const anchor = await forward.boundingBox();
      await forward.click();
      await expect(nav.locator('button').first()).toBeEnabled();
      expect(await forward.boundingBox()).toEqual(anchor);
      expect(await position()).toEqual(before);
      await page.locator('.practice-coach').click();
      await expect(panel).toHaveCount(0);
      await expect(outline).toHaveCount(0);
      await expect(page.locator('svg.board')).toBeInViewport({ ratio: 1 });
    });
  }

  test('a touch highlights only a reference and changing the frame or closing the hint clears it', async ({ browser }) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
    try {
      await practise(page, 'UNIQUENESS_4', RECTANGLE);
      await page.locator('.practice-coach').tap();
      const text = page.locator('.hint-cell').first();
      await text.tap();
      await expect(page.locator('.hint-outline')).toHaveCount(1);
      await page.getByRole('button', { name: 'Walk through it' }).tap();
      await expect(page.locator('.hint-outline')).toHaveCount(0);
      await text.tap();
      await expect(page.locator('.hint-outline')).toHaveCount(1);
      await page.keyboard.press('ArrowRight');
      await expect(page.locator('.hint-outline')).toHaveCount(0);
      await text.tap();
      await expect(page.locator('.hint-outline')).toHaveCount(1);
      await page.locator('.practice-coach').tap();
      await expect(page.locator('.hint-outline')).toHaveCount(0);
      expect((await game(page)).found).toBe(false);
    } finally {
      await page.close();
    }
  });

  for (const [path, width, height] of [
    ['/', 1366, 768], ['/de/', 320, 568], ['/es/', 320, 568], ['/es/', 512, 384], ['/fr/', 568, 320], ['/nb/', 375, 667]
  ] as const) {
    test(path + ' ' + width + '×' + height + ' an X-Wing earns Next immediately, two strikes and a reload keep one find', async ({ page }) => {
      await page.setViewportSize({ width, height });
      await practise(page, 'X_WING', TWO_FOURS, path);
      await page.evaluate(() => document.fonts.ready);
      const before = await bar(page);
      const progress = page.locator('.practice-progress');
      await expect(progress).toHaveCount(0);
      for (const [cell, count] of [['r4c8', 1], ['r9c9', 2]] as const) {
        await select(page, cell);
        await page.keyboard.press('Shift+Digit4');
        await expect(progress.locator('.filled')).toHaveCount(count);
        await expect(progress).toContainText(String(count));
        await expect(page.locator('.practice-actions button').last()).not.toHaveClass(/quiet/);
        expect((await game(page)).finds).toHaveLength(1);
        const now = await bar(page);
        expect(now.misfits).toEqual([]);
        expect(now.next).toEqual(before.next);
      }
      await expect(progress).toHaveAttribute('data-complete', 'true');
      await page.keyboard.press('Control+z');
      await expect(progress.locator('.filled')).toHaveCount(1);
      await page.reload();
      await expect(progress.locator('.filled')).toHaveCount(1);
      expect((await game(page)).finds).toHaveLength(1);
    });
  }

  test('a placement-only Nice Loop leaves no empty goal in the trainer', async ({ page }) => {
    await practise(page, 'NICE_LOOP', {
      puzzle: '..27....1....587....8..159..4....9..3...6...4..9....5..762..4....514....2....53..',
      score: 1700, level: 'Unfair', techs: ['NICE_LOOP']
    });
    expect((await game(page)).target?.placements).toEqual([{ cell: cellOf('r1c6'), digit: 6 }]);
    await expect(page.locator('.practice-bar .practice-state')).toHaveText('Place one digit');
    await expect(page.getByRole('button', { name: 'Build it yourself' })).toHaveCount(0);
  });

  test('H never applies a training chain and a hint that already played the goal retires Build', async ({ page }) => {
    await practise(page, 'X_CHAIN', XCHAIN);
    await page.locator('.practice-actions button').first().click();
    const board = (await page.locator('svg.board').boundingBox())!;
    const at = candidateAt(XCHAIN_DIGIT);
    for (const name of XCHAIN_NODES.slice(0, 2)) {
      const i = cellOf(name);
      await page.mouse.click(board.x + (i % 9 + at.x) * board.width / 9, board.y + (Math.floor(i / 9) + at.y) * board.height / 9);
    }
    const scan = page.getByRole('button', { name: 'Scan', exact: true });
    await expect(scan).toBeDisabled();
    const note = await page.locator('.chain-note').innerText();
    await page.keyboard.press('h');
    await expect(page.locator('.chain-note')).toHaveText(note);
    await expect(page.locator('svg.board .chain-shaft')).toHaveCount(1);
    await page.locator('.chain-done').click();
    await expect(scan).toBeEnabled();
    await page.locator('.practice-coach').click();
    await page.getByRole('button', { name: 'Apply step' }).click();
    await expect(page.locator('.practice-state')).toHaveText('a hint played it');
    await expect(page.locator('.practice-actions button').first()).toBeDisabled();
    expect((await game(page)).finds).toEqual([]);
  });
});
