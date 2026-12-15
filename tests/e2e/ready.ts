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
 */
import { expect, Page } from '@playwright/test';

export async function gameOnBoard(page: Page): Promise<void> {
  await expect(page.locator('svg.board')).toBeVisible();
  await expect(page.locator('.topbar .game-meta .level-badge')).toBeVisible();
}
