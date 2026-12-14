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
 */
import { test, expect, Page } from '@playwright/test';

/** an Easy puzzle of singles: where Hidden Single is first the next step, r2c5 is the app's target and r1c1, r5c5 and r6c9 are hidden singles too */
const SINGLES = { puzzle: '..6..9..78........7..5..9...13.6..4...71.42...5..9.78...1..7..2........44..9..1..', score: 400, level: 'Easy', techs: ['NAKED_SINGLE', 'FULL_HOUSE', 'HIDDEN_SINGLE'] };

const cellOf = (name: string) => (Number(name[1]) - 1) * 9 + Number(name[3]) - 1;

/** a practice of the technique on the pinned puzzle: it waits in the technique's pool, which a practice takes from first */
async function practise(page: Page, tech: string, entry: typeof SINGLES) {
  await page.addInitScript(
    ({ key, entry }) => {
      localStorage.setItem('sudokui-welcomed', '1');
      if (!localStorage.getItem('sudokui-pools-v13')) localStorage.setItem('sudokui-pools-v13', JSON.stringify({ [key]: [entry] }));
    },
    { key: `tech:${tech}`, entry }
  );
  await page.goto(`/#practice=${tech}`);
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
    await expect(page.locator('.practice-found')).toHaveText(/found 🎯/, { timeout: 15_000 });
    await expect(toast(page, 'You found the Hidden Single 🎯')).toBeVisible();
    const after = await game(page);
    expect(after.found).toBe(true);
    expect(after.values[cellOf('r1c1')]).toBe(1);
    // the prepared one is still to be placed
    expect(after.values[cellOf('r2c5')]).toBe(0);
    // and found stays found on a reload
    await page.reload();
    await expect(page.locator('.practice-found')).toHaveText(/found 🎯/);
  });
});
