/**
 * What a new game's lines say of the player's choices, read as the page
 * sends them: which rating is shown and whether the personal rating is on,
 * at the first move alone, and how the puzzle was chosen, at the first move
 * and at the solve (src/state/telemetry.ts). The other ways to begin a game,
 * and that the Worker takes the lines, are held in tests/playWords.test.ts.
 */
import { test, expect, type Page } from '@playwright/test';
import { EASY } from './aimMenu';
import { GAME, enter, finished, save, solveBoard, withPast } from './progress';
import { gameOnBoard } from './ready';

test.use({ serviceWorkers: 'block', contextOptions: { reducedMotion: 'reduce' } });

type Line = Record<string, unknown> & { event: string };

/** the lines the page sends, as the Worker would take them, with the text they came in */
async function lines(page: Page) {
  const sent: Line[] = [];
  const bodies: string[] = [];
  await page.route('**/api/t', async (route) => {
    const body = route.request().postData() ?? '[]';
    bodies.push(body);
    sent.push(...JSON.parse(body));
    await route.fulfill({ status: 204 });
  });
  return { sent, bodies };
}

async function open(page: Page, settings: Record<string, unknown>) {
  await withPast(page, { settings: { lang: 'en', langNewsSeen: true, ...settings }, lines: finished(Array(21).fill(1550)) });
  await page.goto(`/#p=${EASY}`);
  await gameOnBoard(page, EASY);
}

const dialog = (page: Page) => page.locator('.new-dialog');
/** New, and one of its buttons; the puzzle that is then on the board */
async function choose(page: Page, button: string) {
  await page.locator('.menu-row button').first().click();
  await dialog(page).locator(button).first().click();
  await expect(dialog(page)).toHaveCount(0);
  await expect.poll(async () => (await save(page, GAME)).info.puzzle).not.toBe(EASY);
  const { info } = await save(page, GAME);
  // how it was chosen is for the counts alone: nothing of it is stored on the device
  expect(info).not.toHaveProperty('chosen');
  return info as { puzzle: string; score: number; level: string };
}

test('a level from the list: the first move and the solve say so, and only the first move says which rating is shown', async ({ page }) => {
  const { sent } = await lines(page);
  await open(page, {});
  const info = await choose(page, '.level-rows button');
  expect(info).toMatchObject({ level: 'Easy' });
  expect(sent).toEqual([]);

  await enter(page, 1);
  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toMatchObject({ event: 'started', band: 'Easy', kind: 'new', lang: 'en', shown: 'hodoku', personal: false, chosen: 'level' });

  await solveBoard(page);
  await expect.poll(() => sent.length).toBe(2);
  expect(sent[1]).toMatchObject({ event: 'completed', band: 'Easy', kind: 'new', assisted: false, chosen: 'level' });
  expect(Object.keys(sent[1])).not.toContain('shown');
  expect(Object.keys(sent[1])).not.toContain('personal');
});

test('Challenge me with sudokUI’s rating shown: no puzzle, rating or title is sent, and after a reload the solve says nothing of the choice', async ({ page }) => {
  const { sent, bodies } = await lines(page);
  await open(page, { ratingShown: 'sudokui', personalRating: true });
  const info = await choose(page, '.new-stretch');
  const rating = await page.locator('.topbar .score-btn strong').textContent();
  expect(sent).toEqual([]);

  await enter(page, 1);
  await expect.poll(() => sent.length).toBe(1);
  expect(sent[0]).toMatchObject({ event: 'started', kind: 'new', shown: 'sudokui', personal: true, chosen: 'challenge' });
  // the line's words are all there is: not the puzzle, its rating, nor the player's own
  expect(Object.keys(sent[0]).sort()).toEqual(['band', 'bucket', 'chosen', 'event', 'kind', 'lang', 'personal', 'shown', 'source', 'standalone', 'version']);
  const said = Object.values(sent[0]).map(String);
  for (const own of [info.puzzle, String(info.score), rating!, '1550']) expect(said).not.toContain(own);
  expect(bodies[0]).not.toContain(info.puzzle);
  // the address of the game, which can be shared, says nothing of it either
  expect(page.url()).not.toContain('challenge');

  await page.reload();
  await gameOnBoard(page, info.puzzle);
  // (a game under way comes back paused)
  await page.getByRole('button', { name: 'Resume (P)' }).click();
  await solveBoard(page);
  await expect.poll(() => sent.length).toBe(2);
  expect(sent[1]).toMatchObject({ event: 'completed', kind: 'new' });
  expect(sent[1]).not.toHaveProperty('chosen');
});
