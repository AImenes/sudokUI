// The finished puzzles a player's number is worked out from
// (docs/sudokui-rating-app.md, section 3), and how two copies of them are
// joined. Every puzzle counts once: the first time it was finished. A line
// holds no time of day, no time taken, no moves and no name.
import type { Parts } from '../sudokuiRating';
import { creditFor, NO_HELP, stepsTook, type Help } from './credit';
import type { Game } from './number';

export interface Line {
  /** a random name of its own, so that a copy brought in twice is not counted twice */
  id: string;
  /** the givens in the puzzle's fixed form: 81 digits, 0 for an open cell */
  puzzle: string;
  /** the day it was finished, and its place among all lines when it was */
  day: string;
  no: number;
  alone: boolean;
  /** absent: none that costs anything */
  help?: Help;
  /**
   * The parts of the puzzle's work, as this version of the engine has them
   * (Kept.version). Absent: still to be worked out. Null: the puzzle is
   * beyond the scale, so it is a finished puzzle and no more.
   */
  parts?: Parts | null;
}

const byText = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * The order the lines count in: the same on every device that holds the same
 * lines. (Two that share a name are one line, unless somebody has edited a
 * file; then what they say decides, so that no order of joining matters.)
 */
const before = (a: Line, b: Line): number => byText(a.day, b.day) || a.no - b.no || byText(a.id, b.id) || byText(lineText(a), lineText(b));

/** the lines of several copies as one: in order, each puzzle once, the first time it was finished */
export function joinLines(...copies: readonly (readonly Line[])[]): Line[] {
  const kept = new Map<string, Line>();
  for (const line of copies.flat()) {
    const had = kept.get(line.puzzle);
    if (!had) kept.set(line.puzzle, line);
    else {
      const first = before(had, line) <= 0 ? had : line;
      const parts = first.parts === undefined ? (first === had ? line : had).parts : first.parts;
      kept.set(line.puzzle, parts === first.parts ? first : { ...first, parts });
    }
  }
  return [...kept.values()].sort(before);
}

/** the last place there is: far more than anyone will finish */
const LAST_PLACE = 999_999_999;

/**
 * The day and the place for a new line: today, but never before the last
 * line's day (a clock that was wrong once, a flight west), so a new line
 * always comes last.
 */
export function nextPlace(lines: readonly Line[], today: string): Pick<Line, 'day' | 'no'> {
  let day = today;
  let no = 0;
  for (const line of lines) {
    if (line.day > day) day = line.day;
    if (line.no > no) no = line.no;
  }
  return { day, no: Math.min(no + 1, LAST_PLACE) };
}

/**
 * A line as the number and the lists see it. Null while its parts are
 * missing, where there are none, and where the help left nothing: that is a
 * solution shown, one step at a time, and says nothing of the player.
 */
export function gameOf(line: Line): Game | null {
  if (!line.parts) return null;
  const help = line.help ?? NO_HELP;
  const credit = creditFor(line.parts, help);
  if (!credit) return null;
  return {
    rating: creditFor(line.parts, NO_HELP),
    credit,
    alone: line.alone,
    shown: help.shown,
    stepsTook: stepsTook(line.parts, help)
  };
}

// ---- as they are kept, and as they travel

/** a run of open cells as one letter, a for one to z for twenty-six: half the length */
const packed = (puzzle: string): string => puzzle.replace(/0{1,26}/g, (run) => String.fromCharCode(96 + run.length));
const unpacked = (text: string): string => text.replace(/[a-z]/g, (c) => '0'.repeat(c.charCodeAt(0) - 96));

/** a line as text: name, puzzle, day, place, help (or "alone"), and the parts where they are known */
export function lineText({ id, puzzle, day, no, alone, help, parts }: Line): string {
  const had = help ? [help.digits, help.simple, help.hard, +help.marks, help.checks, +help.shown].join('.') : '';
  const work = parts ? [parts.open, parts.digits, parts.simple, parts.simpleRounds, parts.hard, parts.hardRounds].join('.') : parts === null ? '-' : '';
  return [id, packed(puzzle), day, no, alone ? 'alone' : had || 'help', work].join(' ');
}

const wholes = (text: string, many: number): number[] | null => {
  const list = text.split('.').map((n) => (/^\d{1,12}$/.test(n) ? Number(n) : NaN));
  return list.length === many && !list.some(Number.isNaN) ? list : null;
};

/** a real day, written as the calendar writes it */
const isDay = (day: string): boolean => /^\d{4}-\d\d-\d\d$/.test(day) && new Date(`${day}T00:00:00Z`).toJSON()?.slice(0, 10) === day;

/** no digit twice in a row, a column or a box, enough givens for one solution, and something left to solve */
function couldBePuzzle(puzzle: string): boolean {
  if (!/^\d{81}$/.test(puzzle)) return false;
  const seen = new Set<string>();
  let givens = 0;
  for (let i = 0; i < 81; i++) {
    const d = puzzle[i];
    if (d === '0') continue;
    givens++;
    const [row, col] = [Math.floor(i / 9), i % 9];
    for (const house of [`r${row}`, `c${col}`, `b${Math.floor(row / 3)}${Math.floor(col / 3)}`]) {
      if (seen.has(house + d)) return false;
      seen.add(house + d);
    }
  }
  return givens >= 17 && givens < 81;
}

/** the line a text says, or null where it says none: nothing in a file or a save is taken on trust */
export function readLine(text: unknown): Line | null {
  if (typeof text !== 'string') return null;
  const [id, form, day, no, how, work, ...rest] = text.split(' ');
  if (rest.length || work === undefined || !/^[a-z0-9]{8,16}$/.test(id) || !/^[a-z1-9]{17,81}$/.test(form)) return null;
  const puzzle = unpacked(form);
  if (!couldBePuzzle(puzzle) || !isDay(day) || !/^[1-9]\d{0,8}$/.test(no)) return null;
  const line: Line = { id, puzzle, day, no: Number(no), alone: how === 'alone' };
  if (how !== 'alone' && how !== 'help') {
    const had = wholes(how, 6);
    if (!had || had[3] > 1 || had[5] > 1) return null;
    line.help = { digits: had[0], simple: had[1], hard: had[2], marks: !!had[3], checks: had[4], shown: !!had[5] };
  }
  if (work === '-') line.parts = null;
  else if (work) {
    const parts = wholes(work, 6);
    if (!parts || parts[0] !== puzzle.split('0').length - 1) return null;
    line.parts = { open: parts[0], digits: parts[1], simple: parts[2], simpleRounds: parts[3], hard: parts[4], hardRounds: parts[5] };
  }
  return line;
}
