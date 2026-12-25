// A copy of a player's rating history as a file they keep themselves
// (docs/sudokui-rating-app.md, section 3, "A copy of it"): JSON, a line of text for each
// finished puzzle and a few figures for each unfinished one that has had
// help. No name, no time of day, no moves, and nothing about the device.
import type { Account } from './help';
import { lineText, readLine, type Line } from './history';

const KIND = 'sudokUI rating history';
const FORMAT = 1;
/** far more than a lifetime of puzzles: a larger file is something else */
export const COPY_BYTES = 8_000_000;

export interface Copy {
  /** the version of the engine the parts in the lines are from */
  engine: string;
  lines: Line[];
  notes: Record<string, Account>;
}

export type CopyFault = 'other' | 'newer' | 'damaged';

export const copyText = ({ engine, lines, notes }: Copy): string =>
  `${JSON.stringify(
    {
      kind: KIND,
      format: FORMAT,
      engine,
      finished: lines.map(lineText),
      helped: Object.entries(notes).map(([puzzle, n]) => [puzzle, n.digits, n.simple, n.hard, +n.marks, n.checks, +n.shown, +!!n.noCredit].join(' '))
    },
    null,
    1
  )}\n`;

function readNote(text: unknown): [string, Account] | null {
  if (typeof text !== 'string' || !/^\d{81}( \d{1,6}){7}$/.test(text)) return null;
  const [puzzle, ...rest] = text.split(' ');
  const [digits, simple, hard, marks, checks, shown, noCredit] = rest.map(Number);
  if (Math.max(marks, shown, noCredit) > 1) return null;
  return [puzzle, { digits, simple, hard, marks: !!marks, checks, shown: !!shown, ...(noCredit ? { noCredit: true as const } : {}), seen: {} }];
}

/** what a file holds, or why it is not taken: whole or not at all */
export function readCopy(text: string): Copy | CopyFault {
  let file: { kind?: unknown; format?: unknown; engine?: unknown; finished?: unknown; helped?: unknown } | null;
  try {
    file = JSON.parse(text);
  } catch {
    // (one cut off half-way is a copy all the same)
    return text.includes(KIND) ? 'damaged' : 'other';
  }
  if (!file || typeof file !== 'object' || file.kind !== KIND) return 'other';
  if (typeof file.format === 'number' && file.format > FORMAT) return 'newer';
  if (file.format !== FORMAT || typeof file.engine !== 'string' || !Array.isArray(file.finished) || !Array.isArray(file.helped)) return 'damaged';
  const lines = file.finished.map(readLine);
  const notes = file.helped.map(readNote);
  if (lines.some((line) => !line) || notes.some((note) => !note)) return 'damaged';
  return { engine: file.engine, lines: lines as Line[], notes: Object.fromEntries(notes as [string, Account][]) };
}
