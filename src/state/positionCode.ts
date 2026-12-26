// Shareable position links (#s=<payload>): the full board state, entries,
// corner and centre marks, exclusions, colours and the auto-candidates
// flag, bit-packed into a URL-safe string, so a half-solved puzzle can be
// handed to someone exactly as it stands. Worst case about 450
// characters; messengers handle that fine. Kept apart from the store, so
// the rating page (src/ratePage/ratePage.ts) reads a pasted position link
// as Import does without the app (src/content/importRead.ts).
import type { CellState } from './gameStore';

const B64URL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const SHARE_VERSION = 1;

class BitWriter {
  private bits: number[] = [];
  write(value: number, width: number) {
    for (let i = width - 1; i >= 0; i--) this.bits.push((value >> i) & 1);
  }
  toString() {
    let out = '';
    for (let i = 0; i < this.bits.length; i += 6) {
      let v = 0;
      for (let j = 0; j < 6; j++) v = (v << 1) | (this.bits[i + j] ?? 0);
      out += B64URL[v];
    }
    return out;
  }
}

class BitReader {
  private bits: number[] = [];
  private pos = 0;
  constructor(s: string) {
    for (const ch of s) {
      const v = B64URL.indexOf(ch);
      if (v < 0) throw new Error('bad character');
      for (let i = 5; i >= 0; i--) this.bits.push((v >> i) & 1);
    }
  }
  read(width: number) {
    let v = 0;
    for (let i = 0; i < width; i++) v = (v << 1) | (this.bits[this.pos++] ?? 0);
    return v;
  }
  /** read past the end: the payload was cut short (what was read there is not the sender's) */
  get overrun() {
    return this.pos > this.bits.length;
  }
  /** the payload is exactly as long as the bits read need, and what is left of its last character is the writer's zero padding */
  fits() {
    return Math.ceil(this.pos / 6) * 6 === this.bits.length && this.bits.slice(this.pos).every((b) => b === 0);
  }
}

/** Pack a position for sharing. Layout per cell: given(1) value(4)
 *  colours(9), plus corner/centre/excluded (9 each) for open cells. */
export function encodePosition(cells: CellState[], autoCandidates: boolean): string {
  const w = new BitWriter();
  w.write(SHARE_VERSION, 4);
  w.write(autoCandidates ? 1 : 0, 1);
  for (const c of cells) {
    w.write(c.given ? 1 : 0, 1);
    w.write(c.value, 4);
    let colorMask = 0;
    for (const k of c.colors) colorMask |= 1 << k;
    w.write(colorMask, 9);
    if (!c.given && c.value === 0) {
      w.write(c.corner, 9);
      w.write(c.center, 9);
      w.write(c.excluded, 9);
    }
  }
  return w.toString();
}

/** a position link's payload that cannot be loaded: cut short (a chat or a copy lost its end), or unreadable */
export type PositionRefusal = 'cut' | 'unreadable';

/** Inverse of encodePosition; null for corrupt or foreign payloads. */
export function decodePosition(encoded: string): { cells: CellState[]; autoCandidates: boolean } | null {
  const read = readPosition(encoded);
  return 'refused' in read ? null : read;
}

/**
 * Inverse of encodePosition, or why not. The length a payload must have
 * follows from what it says as it is read (an open cell carries its marks,
 * a filled one does not), so a payload cut short, by however little, is
 * refused rather than read with zeros where its end was; and one with
 * characters past its end is refused too.
 */
export function readPosition(encoded: string): { cells: CellState[]; autoCandidates: boolean } | { refused: PositionRefusal } {
  const unreadable = { refused: 'unreadable' } as const;
  try {
    const r = new BitReader(encoded);
    if (r.read(4) !== SHARE_VERSION) return r.overrun ? { refused: 'cut' } : unreadable;
    const autoCandidates = r.read(1) === 1;
    const cells: CellState[] = [];
    for (let i = 0; i < 81; i++) {
      const given = r.read(1) === 1;
      const value = r.read(4);
      if (value > 9 || (given && value === 0)) return r.overrun ? { refused: 'cut' } : unreadable;
      const colorMask = r.read(9);
      const colors: number[] = [];
      for (let k = 0; k < 9; k++) if (colorMask & (1 << k)) colors.push(k);
      const cell: CellState = { given, value, corner: 0, center: 0, excluded: 0, colors };
      if (!given && value === 0) {
        cell.corner = r.read(9);
        cell.center = r.read(9);
        cell.excluded = r.read(9);
      }
      cells.push(cell);
      if (r.overrun) return { refused: 'cut' };
    }
    if (!r.fits()) return unreadable;
    return { cells, autoCandidates };
  } catch {
    return unreadable;
  }
}

/** something stands on the board beside its givens (a digit, a mark, a cross, a colour), or auto candidates are on: a game under way, and not the puzzle from its start */
export const begunOn = (cells: readonly CellState[], autoCandidates: boolean): boolean =>
  autoCandidates || cells.some((c) => c.colors.length > 0 || (!c.given && !!(c.value || c.corner || c.center || c.excluded)));

/** the puzzle of a position with nothing put on it yet; null for any other, and for one that cannot be read */
export function puzzleFromStart(encoded: string): string | null {
  const position = decodePosition(encoded);
  return position && !begunOn(position.cells, position.autoCandidates) ? position.cells.map((c) => (c.given ? String(c.value) : '.')).join('') : null;
}
