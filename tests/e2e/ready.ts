/**
 * The one wait for the app's start that the browser tests share, for a
 * test whose first act is a key.
 *
 * The app draws its board, empty, a moment before it opens what its
 * address names: it first waits to hold the play (a Web Lock,
 * src/state/play.ts), for the page to be seen and for the language's
 * tables (src/ui/App.tsx, the boot). `svg.board` is therefore in sight
 * before any game is on it, and a key pressed in that moment acts on
 * nothing: a page that does not hold the play acts on no key, and the game
 * that then opens starts in Digit mode, unpaused, its marks in sight, with
 * no hint. A click or a tap finds its target by waiting for it; a key
 * waits for nothing. On a quiet machine the board and its game come within
 * a frame of each other; with several browsers at work (the suite's
 * workers, a CI runner) the gap was some 50 ms, and about one run in
 * twenty lost its first key: V for Colour in the set tracker's tests, P
 * for the pause card, B, H, E. A player cannot press a key for a game that
 * is not yet shown, so the app is left as it is and the tests wait for
 * what a player waits for: the game.
 *
 * The game is on the board once the top bar names its level (App.tsx draws
 * the level with a game and never without one), and from then on keys act.
 *
 * Since 1.2.1 a puzzle an address names (#p=, /p/, #s=) is rated in the
 * worker before it opens (docs/import.md), some tens to hundreds of
 * milliseconds after the board is drawn, where it was within a frame: a
 * tap or a key on the board in between finds no game, or the one saved
 * before, which the board shows meanwhile. A test that opens such an
 * address names its puzzle (`puzzle`) and waits until it is the game.
 */
import { expect, Page } from '@playwright/test';

export async function gameOnBoard(page: Page, puzzle?: string): Promise<void> {
  await expect(page.locator('svg.board')).toBeVisible();
  await expect(page.locator('.topbar .game-meta .level-badge')).toBeVisible();
  if (puzzle) await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('sudokui-game-v1') ?? '{}').state?.info?.puzzle ?? null)).toBe(puzzle.replace(/0/g, '.'));
}
