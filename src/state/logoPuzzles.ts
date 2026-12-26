import { LEVELS, type Level } from '../engine/ratings';
import { LOGO_COUNT, logoPuzzle } from '../content/logoPuzzles';

export const logoDrawKey = (level: Level) => 'sudokui-logo-v1-' + level;
const indices = Array.from({ length: LOGO_COUNT }, (_, i) => i);
const inMemory = new Map<Level, number[]>();

/**
 * A space after each of these lists, which says nothing to anybody who reads
 * the list. With an entry in the save of the dailies it is how this app
 * knows that an older build has erased the play history (history.ts,
 * erasedByOlder): every build that can erase takes all of these lists away,
 * and one from before the mark never makes it. Such a build that deals from
 * a list writes that one without the space, and the other lists keep theirs.
 */
const MARK = ' ';
const marked = (list: string | null): list is string => !!list?.endsWith(MARK);
/** (throws where the storage is closed) */
export const drawsMarked = (): boolean => LEVELS.some((level) => marked(localStorage.getItem(logoDrawKey(level))));
export function markDraws(store: { setItem: (key: string, text: string) => unknown }): void {
  for (const key of LEVELS.map(logoDrawKey)) {
    const list = localStorage.getItem(key);
    if (!marked(list)) store.setItem(key, (list ?? '[]') + MARK);
  }
}

function drawn(level: Level, key: string): number[] {
  const fallback = inMemory.get(level);
  if (fallback) return fallback;
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (Array.isArray(saved) && saved.length <= LOGO_COUNT && new Set(saved).size === saved.length &&
        saved.every((i) => Number.isInteger(i) && i >= 0 && i < LOGO_COUNT)) return saved;
  } catch { /* No storage, or a damaged save. Start a fresh round. */ }
  return [];
}

/** Deal without replacement within each level, including the first visit.
 * At the start of a new round, also skip the last board of the previous one.
 * A board the player has already (`held`: on the board, or kept aside) is
 * not dealt while there is another. */
export function takeLogoPuzzle(level: Level, ...held: (string | undefined)[]) {
  const key = logoDrawKey(level);
  const previous = drawn(level, key);
  const used = previous.length === LOGO_COUNT ? [] : previous;
  const choices = indices.filter((i) => !used.includes(i) && i !== previous.at(-1));
  // A shared puzzle can put a board on screen without drawing it here.
  let pick = Math.floor(Math.random() * choices.length);
  while (choices.length > 1 && held.includes(logoPuzzle(level, choices[pick]).puzzle)) {
    choices.splice(pick, 1);
    pick = Math.floor(Math.random() * choices.length);
  }
  const index = choices[pick];
  try {
    const list = JSON.stringify([...used, index]);
    localStorage.setItem(key, marked(localStorage.getItem(key)) ? list + MARK : list);
    inMemory.delete(level);
  } catch {
    inMemory.set(level, [...used, index]);
  }
  return logoPuzzle(level, index);
}
