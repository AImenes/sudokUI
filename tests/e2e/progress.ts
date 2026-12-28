/**
 * A player with a past, for the browser tests of You and of the player's own
 * rating (you.spec.ts, yourRating.spec.ts and their neighbours): the saves
 * such a player has on the device, written before the app first reads them.
 */
import { expect, type Page } from '@playwright/test';
import { parseGrid, gridToString } from '../../src/engine/board';
import { solve } from '../../src/engine/bruteForce';
import { lineText, type Line } from '../../src/personalRating/history';
import { report } from '../../src/sudokuiRating';
import { VERSION } from '../../src/sudokuiRating/parameters';

export const RATING = 'sudokui-rating-v1';
export const HISTORY = 'sudokui-history-v1';
export const STATS = 'sudokui-stats-v1';
export const DAILY = 'sudokui-daily-v1';
export const GAME = 'sudokui-game-v1';
export const SETTINGS = 'sudokui-settings-v1';

/** a puzzle sudokUI rates 1730 */
export const WORKED = '..6.....3.5.4...7..7.2...61.3.81.6..5.......7..8.59.4.12...4.8..4...8.3.6.....1..';

/**
 * As many finished puzzles as there are ratings, solved alone or not (`helped`),
 * the first at `from` of the 36 different ones there are: two devices with
 * different places have no puzzle in common. `worked` false: the engine's
 * parts are still to be worked out
 */
export function finished(ratings: number[], helped: number[] = [], { from = 0, day = '2026-12-01', worked = true } = {}): string[] {
  const { fixedForm, parts } = report(WORKED);
  const work = parts!.digits + parts!.simple + parts!.hard;
  return ratings.map((rating, k) => {
    const i = from + k;
    // the same puzzle's text with two digits changed places, then its work made to fit the number
    const [a, b] = [1 + (i % 9), 1 + ((i + 1 + Math.floor(i / 9)) % 9)].map(String);
    const puzzle = [...fixedForm!].map((c) => (c === a ? b : c === b ? a : c)).join('');
    const share = (100_000 * (2 ** (rating / 500) - 1)) / work;
    const line: Line = {
      id: i.toString(36).padStart(8, '0'),
      puzzle,
      day,
      no: k + 1,
      alone: !helped.includes(k),
      ...(helped.includes(k) ? { help: { digits: 0, simple: 0, hard: 1, marks: false, checks: 0, shown: false } } : {}),
      ...(worked ? { parts: { ...parts!, digits: Math.round(parts!.digits * share), simple: Math.round(parts!.simple * share), hard: Math.round(parts!.hard * share) } } : {})
    };
    return lineText(line);
  });
}

/** what stands in the browser before the app starts: each save as its store writes it */
export interface Past {
  settings?: Record<string, unknown>;
  lines?: string[];
  /** the highest title reached before, kept beside the lines */
  title?: number | null;
  stats?: Record<string, unknown>;
  daily?: Record<string, unknown>;
  history?: Record<string, unknown>;
}

/** a level's record: finished games, of them alone, and the timed ones' best and total */
export const band = (solves: number, unassisted: number, bestMs = 240_000, before = 0) => ({
  solves,
  unassisted,
  bestMs: before,
  totalMs: before * solves,
  timed: { solves, bestMs, totalMs: bestMs * solves * 2 }
});

const savesOf = ({ settings, lines, title = null, stats, daily, history }: Past): [string, string][] =>
  (
    [
      [SETTINGS, settings && { state: { personalOffered: false, ...settings }, version: 3 }],
      [RATING, lines && { state: { engine: VERSION, rule: 2, lines, notes: {}, title }, version: 1 }],
      [STATS, stats && { state: stats, version: 0 }],
      [DAILY, daily && { state: { tokens: {}, submitted: {}, pending: {}, played: {}, helped: {}, summaries: {}, ...daily }, version: 2 }],
      [HISTORY, history && { state: history, version: 1 }]
    ] as [string, unknown][]
  ).flatMap(([key, save]) => (save ? [[key, JSON.stringify(save)] as [string, string]] : []));

/** the saves put in place before the first page of this browser starts, once: what the app writes after stands */
export async function withPast(page: Page, past: Past): Promise<void> {
  await page.addInitScript((saves) => {
    if (localStorage.getItem('sudokui-welcomed')) return;
    localStorage.setItem('sudokui-welcomed', '1');
    for (const [key, save] of saves) localStorage.setItem(key, save);
  }, savesOf(past));
}

/** a save as it stands */
export const save = (page: Page, key: string) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '{}').state ?? {}, key);

/** puts the first `n` open cells of the game on the board in, by the mouse and the keys */
export async function enter(page: Page, n: number): Promise<void> {
  const { info, cells } = (await save(page, GAME)) as { info: { puzzle: string }; cells: { value: number }[] };
  await enterInto(page, info.puzzle, cells.map(({ value }) => value), n);
}
/** the same where the game can't be read from the storage: into the puzzle as it starts */
export const enterFresh = (page: Page, puzzle: string, n: number): Promise<void> => enterInto(page, puzzle, [...puzzle].map((sign) => Number(sign) || 0), n);
async function enterInto(page: Page, puzzle: string, cells: number[], n: number): Promise<void> {
  const solution = gridToString(solve(parseGrid(puzzle)!)!);
  await page.locator('svg.board').evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const box = (await page.locator('svg.board').boundingBox())!;
  const size = box.width / 9;
  for (const cell of cells.flatMap((value, i) => (value ? [] : [i])).slice(0, n)) {
    await page.mouse.click(box.x + ((cell % 9) + 0.5) * size, box.y + (Math.floor(cell / 9) + 0.5) * size);
    await page.keyboard.press(`Digit${solution[cell]}`);
  }
}

/** solves the game on the board, and waits for the win screen */
export async function solveBoard(page: Page): Promise<void> {
  await enter(page, 81);
  await expect(page.locator('.victory[role=dialog]')).toBeVisible();
}

/** the lines, as they stand, of what `selector` finds: how many there are, and those that begin with the dot between two parts */
export const dottedLines = (page: Page, selector: string): Promise<{ lines: number; dots: string[] }> =>
  page.locator(selector).evaluate((e) => {
    const lines: { top: number; text: string }[] = [];
    const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode(); node; node = walk.nextNode())
      [...node.nodeValue!].forEach((sign, i) => {
        const range = document.createRange();
        range.setStart(node!, i);
        range.setEnd(node!, i + 1);
        const box = [...range.getClientRects()].pop();
        if (!box || !sign.trim()) return;
        const middle = (box.top + box.bottom) / 2;
        const last = lines[lines.length - 1];
        if (last && Math.abs(last.top - middle) < 6) last.text += sign;
        else lines.push({ top: middle, text: sign });
      });
    return { lines: lines.length, dots: lines.map(({ text }) => text).filter((text) => text.startsWith('·')) };
  });

/** the words that are cut in the middle where they stand, each with a stroke at the cut: a new line begins inside them, and no soft hyphen is there */
export const cut = (page: Page, selector: string): Promise<string[]> =>
  page.locator(selector).evaluateAll((all) =>
    all.flatMap((e) => {
      const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      const out: string[] = [];
      for (let node = walk.nextNode(); node; node = walk.nextNode()) {
        const text = node.nodeValue!;
        // (nor what is there for a screen reader alone)
        const unseen = node.parentElement!.closest('.sr-only, thead');
        if (!node.parentElement!.checkVisibility() || (unseen && getComputedStyle(unseen).clipPath !== 'none')) continue;
        const top = (i: number) => {
          const range = document.createRange();
          range.setStart(node!, i);
          range.setEnd(node!, i + 1);
          // (the first letter of a line has the end of the line before as a place too)
          return [...range.getClientRects()].pop()?.top ?? 0;
        };
        let word = text[0];
        let strokes = 0;
        for (let i = 1; i <= text.length; i++) {
          if (i === text.length || !/[\p{L}\d]{2}/u.test(text.slice(i - 1, i + 1))) {
            if (strokes) out.push(word);
            [word, strokes] = ['', 0];
          } else if (top(i) > top(i - 1) + 5) {
            word += '/';
            strokes++;
          }
          word += text[i] ?? '';
        }
      }
      return out;
    })
  );
