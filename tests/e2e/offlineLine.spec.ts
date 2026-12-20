/**
 * A first visit's "ready to play offline" never takes a touch from the
 * keys. Until 1.2.1 it stood in the update bar at the foot of the screen,
 * which took pointer events for its six seconds: on a 320 x 568 phone it
 * lay over the lower part of the digits 3 to 7 (their centres in Spanish
 * and French) and over Redo, Erase and Swap, and one tap there was lost,
 * with no key event then or after the bar went. Now the toast says it
 * (src/ui/App.tsx, offlineUp): it lets every touch through and stands clear
 * of the keys (toastPlace.ts).
 *
 * Each test is a fresh context with the service worker allowed, so the
 * line comes from a real install. The page's clock is held, so the line
 * stays up while the keys are tapped, and then run on, to see that it
 * goes and that nothing comes late. Every tap is one raw touch
 * (page.touchscreen.tap), never a locator's tap, which waits, scrolls and
 * retries until it lands.
 */
import { test, expect, Page, Locator } from '@playwright/test';
import { solve } from '../../src/engine/bruteForce';
import { parseGrid, gridToString } from '../../src/engine/board';

const EASY = '..3.2.6..9..3.5..1..18.64....81.29..7.......8..67.82....26.95..8..2.3..9..5.1.3..';

const LANGS = {
  en: { root: '/', line: 'sudokUI is ready to play offline.' },
  nb: { root: '/nb/', line: 'sudokUI kan nå spilles uten nett.' },
  es: { root: '/es/', line: 'sudokUI ya se puede jugar sin conexión.' },
  de: { root: '/de/', line: 'sudokUI ist jetzt offline spielbar.' },
  fr: { root: '/fr/', line: 'sudokUI est prêt pour jouer hors ligne.' }
} as const;

type Board = { values: number[]; corner: number[]; center: number[] };

/** the board as the game saved it, written on every change */
const board = (page: Page): Promise<Board> =>
  page.evaluate(() => {
    const cells = JSON.parse(localStorage.getItem('sudokui-game-v1') ?? '{}').state?.cells as { value: number; corner: number; center: number }[];
    return { values: cells.map((c) => c.value), corner: cells.map((c) => c.corner), center: cells.map((c) => c.center) };
  });

/** what changed from one board to the next, cell by cell */
function changes(a: Board, b: Board): string[] {
  const out: string[] = [];
  for (let i = 0; i < 81; i++)
    for (const k of ['values', 'corner', 'center'] as const) if (a[k][i] !== b[k][i]) out.push(`${k} ${i}: ${a[k][i]} -> ${b[k][i]}`);
  return out;
}

const cellPoint = async (page: Page, cell: number) => {
  const box = (await page.locator('svg.board').boundingBox())!;
  const size = box.width / 9;
  return { x: box.x + ((cell % 9) + 0.5) * size, y: box.y + (Math.floor(cell / 9) + 0.5) * size };
};

/** one raw touch on a cell */
async function tapCell(page: Page, cell: number) {
  const p = await cellPoint(page, cell);
  await page.touchscreen.tap(p.x, p.y);
}

/** one raw touch on a control, at its centre or just inside its lower edge, where the bar lay */
async function tapKey(page: Page, key: Locator, where: 'centre' | 'lower') {
  const r = (await key.boundingBox())!;
  await page.touchscreen.tap(r.x + r.width / 2, where === 'centre' ? r.y + r.height / 2 : r.y + r.height - 2);
}

const digitKey = (page: Page, d: number) => page.locator('.numpad .num-btn', { hasText: new RegExp(`^${d}$`) });
const editKey = (page: Page, n: number) => page.locator('.edit-row button').nth(n);

/** one press, one change: the board after `act` differs from before in exactly `expected` */
async function once(page: Page, act: () => Promise<void>, expected: string[], what: string) {
  const before = await board(page);
  await act();
  await expect.poll(async () => changes(before, await board(page)), what).toEqual(expected);
}

test.describe('"ready to play offline" on a 320 x 568 phone', () => {
  test.use({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });

  for (const [lang, { root, line }] of Object.entries(LANGS))
    test(`${lang}: while the line shows, one touch on a digit, Redo, Erase or Swap is one change, at its centre and at its lower edge`, async ({ page }) => {
      // The individual taps need a visible line. Hold the app clock while
      // the browser sends them, then advance through its real expiry below.
      await page.clock.install({ time: new Date('2026-10-20T11:59:00') });
      await page.clock.pauseAt(new Date('2026-10-20T12:00:00'));
      await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
      await page.goto(`${root}#p=${EASY}`);
      const toast = page.locator('.toast');
      await expect(toast).toHaveText(line, { timeout: 15_000 });
      await expect(page.locator('.update-bar')).toHaveCount(0);
      await expect(toast).toHaveCSS('pointer-events', 'none');
      await expect(toast).toHaveAttribute('aria-live', 'polite');
      // it stands clear of the number keys, above or below them (toastPlace.ts)
      const line$ = (await toast.boundingBox())!;
      for (const key of await page.locator('.numpad .num-btn, .edit-row button').evaluateAll((keys) => keys.map((k) => k.getBoundingClientRect().toJSON() as DOMRect)))
        expect(line$.y + line$.height <= key.top + 0.5 || line$.y >= key.bottom - 0.5, `the line clear of the key at ${key.top}`).toBe(true);

      const solution = gridToString(solve(parseGrid(EASY)!)!);
      const empty = [...EASY].map((_, i) => i).filter((i) => EASY[i] === '.');
      const cellOf = (d: number, skip: number) => empty.filter((i) => solution[i] === String(d))[skip];
      // the digits the bar lay over, at the centre and the lower edge of each key
      const filled: number[] = [];
      for (const d of [3, 4, 5, 6, 7])
        for (const [skip, where] of [[0, 'centre'], [1, 'lower']] as const) {
          const cell = cellOf(d, skip);
          await expect(toast).toHaveText(line);
          await tapCell(page, cell);
          await once(page, () => tapKey(page, digitKey(page, d), where), [`values ${cell}: 0 -> ${d}`], `${d} at its ${where}`);
          filled.push(cell);
        }
      // Erase on a digit placed, then Redo of the erase that Undo took back
      for (const [cell, where] of [[filled[0], 'centre'], [filled[1], 'lower']] as const) {
        const d = Number(solution[cell]);
        await expect(toast).toHaveText(line);
        await tapCell(page, cell);
        await once(page, () => tapKey(page, editKey(page, 2), where), [`values ${cell}: ${d} -> 0`], `Erase at its ${where}`);
        await editKey(page, 0).click();
        await expect.poll(async () => (await board(page)).values[cell]).toBe(d);
        await expect(toast).toHaveText(line);
        await once(page, () => tapKey(page, editKey(page, 1), where), [`values ${cell}: ${d} -> 0`], `Redo at its ${where}`);
      }
      // Swap on a corner mark: it becomes a centre mark
      await page.keyboard.press('x');
      for (const [cell, where] of [[empty.find((i) => !filled.includes(i))!, 'centre'], [empty.filter((i) => !filled.includes(i))[1], 'lower']] as const) {
        await tapCell(page, cell);
        await page.keyboard.press('5');
        await expect.poll(async () => (await board(page)).corner[cell]).toBeGreaterThan(0);
        const mark = (await board(page)).corner[cell];
        await expect(toast).toHaveText(line);
        await once(page, () => tapKey(page, page.locator('.edit-row button.swap-btn'), where), [`corner ${cell}: ${mark} -> 0`, `center ${cell}: 0 -> ${mark}`], `Swap at its ${where}`);
        // Swap has its own notice. The installation message waits for
        // that one to expire, then starts its full display time again.
        await expect(toast).not.toHaveText(line);
        const swap = await toast.innerText();
        expect(swap).toBeTruthy();
        await page.clock.fastForward(Math.max(3500, swap.length * 70) + 1);
        await expect(toast).toHaveText(line);
      }
      // the line goes in its time, and nothing comes after it
      const last = await board(page);
      await page.clock.runFor(10_000);
      await expect(toast).toHaveCount(0);
      expect(changes(last, await board(page))).toEqual([]);
    });

  test('the offline line waits behind the Steps warning and resumes on Cancel', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-10-20T11:59:00') });
    await page.clock.pauseAt(new Date('2026-10-20T12:00:00'));
    await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
    await page.goto(`/#p=${EASY}`);
    const toast = page.locator('.toast');
    await expect(toast).toHaveText(LANGS.en.line, { timeout: 15_000 });
    // A new 320px phone starts with only Hint visible in Assist.
    const assist = page.getByRole('button', { name: 'Assist buttons' });
    if (await assist.getAttribute('aria-expanded') === 'false') await assist.click();
    await page.getByRole('button', { name: 'Steps', exact: true }).click();
    const warning = page.getByRole('dialog', { name: 'View the solution?' });
    await expect(warning).toBeVisible();
    await expect(toast).toHaveCount(0);
    await page.clock.fastForward(10_000);
    await warning.getByRole('button', { name: 'Cancel' }).click();
    await expect(toast).toHaveText(LANGS.en.line);
    await page.clock.fastForward(3501);
    await expect(toast).toHaveCount(0);
  });

  test('in December the door’s line comes first, then the offline line, and a touch under either is one change', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-19T10:00:00') });
    await page.addInitScript(() => localStorage.setItem('sudokui-welcomed', '1'));
    await page.goto('/');
    const toast = page.locator('.toast');
    await expect(toast).toContainText('Door 19 of the advent calendar', { timeout: 15_000 });
    // the worker is in while the door's line is up: the offline line waits for it
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
    await expect(toast).toContainText('Door 19 of the advent calendar');
    const puzzle = await page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1')!).state.info.puzzle as string);
    const solution = gridToString(solve(parseGrid(puzzle)!)!);
    const empty = [...puzzle].map((_, i) => i).filter((i) => puzzle[i] === '.');
    const first = empty.find((i) => ['5', '6'].includes(solution[i]))!;
    await tapCell(page, first);
    await once(page, () => tapKey(page, digitKey(page, Number(solution[first])), 'lower'), [`values ${first}: 0 -> ${solution[first]}`], 'a digit under the door’s line');
    // the door's line goes, and the offline line follows it
    const said: string[] = [];
    for (let i = 0; i < 30 && !said.includes(LANGS.en.line); i++) {
      await page.clock.runFor(500);
      const now = (await toast.count()) ? await toast.innerText() : '';
      if (now && !said.includes(now)) said.push(now);
    }
    expect(said.at(-1)).toBe(LANGS.en.line);
    const second = empty.find((i) => i !== first && ['5', '6'].includes(solution[i]))!;
    await tapCell(page, second);
    await expect(toast).toHaveText(LANGS.en.line);
    await once(page, () => tapKey(page, digitKey(page, Number(solution[second])), 'centre'), [`values ${second}: 0 -> ${solution[second]}`], 'a digit under the offline line');
    await page.clock.runFor(10_000);
    await expect(toast).toHaveCount(0);
  });
});
