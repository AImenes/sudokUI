import type { Level } from '../engine/ratings';
import { LOGO_COUNT, logoPuzzle } from '../content/logoPuzzles';

export const logoDrawKey = (level: Level) => 'sudokui-logo-v1-' + level;
const indices = Array.from({ length: LOGO_COUNT }, (_, i) => i);
const inMemory = new Map<Level, number[]>();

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
    localStorage.setItem(key, JSON.stringify([...used, index]));
    inMemory.delete(level);
  } catch {
    inMemory.set(level, [...used, index]);
  }
  return logoPuzzle(level, index);
}
