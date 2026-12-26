// Several saves written as one (docs/sudokui-rating-app.md, section 5, "All
// of it or nothing"). The browser writes one save at a time, and any of the
// writes can fail: no room, a storage that is closed, another page that has
// taken the play, a phone that runs out between two of them. A copy brought
// in changes four saves, and half of it must never be left behind.
//
// So the texts are made first and nothing in the page's memory is touched.
// They are written straight to the storage, those that shrink before those
// that grow, so there is never less room on the way than at one of its ends.
// Each is read back. If one is not there, the old texts go back the same way:
// they stood there a moment ago, so they fit. For a page that dies on the
// way, a note with the texts of one end stands beside them until the last
// one is in. The next page that plays finds it, and goes to that end.
// Nothing is written without that note: where it finds no room, the answer
// is no.
//
// The end in the note is the one without the copy, whichever way it goes: a
// page that dies on the way in leaves nothing of it, and one that dies on
// the way out is finished by the next. That is the smaller end, so the way
// out takes about the room the way in took, and not twice as much. What it
// takes more, the way in asks for too (`wayOut`): a copy that finds no room
// to go out again does not come in.
import type { StateStorage } from 'zustand/middleware';
import { play, SAVES } from './play';

/** the text each save is to have, by its key; null: no save */
export type Texts = Record<string, string | null>;

/** `full`: the browser did not take it all; `closed`: it keeps nothing for this site. Nothing has changed then */
export type Written = 'in' | 'full' | 'closed';

export const UNDO_KEY = 'sudokui-undo-v1';
const PROBE_KEY = 'sudokui-probe';

/** the texts of the end it goes to, and a word for each of the other end */
interface Undo {
  was: Texts;
  now: Record<string, string>;
}

/** what a save takes of the room, its key with it */
const size = (key: string, text: string | null): number => (text === null ? 0 : key.length + text.length);

/** a text in a word: enough to know it again */
function wordOf(text: string | null): string {
  if (text === null) return '-';
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  return `${text.length}.${(a >>> 0).toString(36)}.${(b >>> 0).toString(36)}`;
}

/** whether each save is as the texts say. (`play.storage()` drops a write of a page that has lost the play, and one to a closed storage, without a word) */
const stand = (texts: Texts): boolean => Object.entries(texts).every(([key, text]) => localStorage.getItem(key) === text);

/** the texts put in place, those that shrink first. False when one of them is not there */
function put(texts: Texts, store: Pick<StateStorage, 'setItem' | 'removeItem'>): boolean {
  try {
    const all = Object.entries(texts).map(([key, text]) => ({ key, text, grows: size(key, text) - size(key, localStorage.getItem(key)) }));
    for (const { key, text } of all.sort((a, b) => a.grows - b.grows)) {
      if (localStorage.getItem(key) === text) continue;
      if (text === null) store.removeItem(key);
      else store.setItem(key, text);
      if (localStorage.getItem(key) !== text) return false;
    }
    return stand(texts);
  } catch {
    return false;
  }
}

/**
 * This browser keeps what the page writes: asked by writing, as a page
 * whose site data is blocked has no storage at all. One that is full keeps
 * what it has.
 */
export function keepsSaves(): boolean {
  try {
    localStorage.setItem(PROBE_KEY, '1');
    const kept = localStorage.getItem(PROBE_KEY) === '1';
    localStorage.removeItem(PROBE_KEY);
    if (kept) return true;
  } catch {
    /* full, or closed */
  }
  try {
    return SAVES.some((key) => localStorage.getItem(key) !== null);
  } catch {
    return false;
  }
}

function noteOf(was: Texts, others: Texts): string {
  const now = Object.fromEntries(Object.entries(others).map(([key, text]) => [key, wordOf(text)]));
  return JSON.stringify({ was, now } satisfies Undo);
}
const leaveNote = (note: string): boolean => put({ [UNDO_KEY]: note }, play.storage());

const sizeOf = (texts: Texts): number => Object.entries(texts).reduce((sum, [key, text]) => sum + size(key, text), 0);

/** what a way there takes at its height: its note, beside the larger of its two ends */
const height = (note: string, from: Texts, to: Texts): number => note.length + Math.max(sizeOf(from), sizeOf(to));
const dropNote = (): boolean => put({ [UNDO_KEY]: null }, play.storage());

/** the way out of what is about to come in: the texts it will write, and how much what came in may have grown by then */
export interface WayOut {
  texts: Texts;
  grows: number;
}

/**
 * All of them, or none. Only the page that holds the play writes, and what
 * it has in memory is its caller's to change, once they are in. `wayOut`:
 * they come in only where there is room to go out again. Without it they are
 * what stood here before the last ones, and a page that dies half way is to
 * end with them.
 */
export function writeTogether(texts: Texts, wayOut?: WayOut): Written {
  const written = tryTogether(texts, wayOut);
  settleFirst();
  return written;
}

/**
 * A note that could not go, or whose end could not be reached: this page has
 * that end in its memory. So before it writes any save again, the others are
 * brought there too. Else one it wrote since would tell the next page
 * nothing, and the rest could stay at the other end.
 */
function settleFirst(): void {
  try {
    if (localStorage.getItem(UNDO_KEY) !== null)
      play.first = () => {
        undoHalfWritten();
        settleFirst();
      };
  } catch {
    /* closed: there is nothing to settle */
  }
}

function tryTogether(texts: Texts, wayOut?: WayOut): Written {
  const back = !wayOut;
  const no = (): Written => (keepsSaves() ? 'full' : 'closed');
  if (!play.mayWrite()) return no();
  undoHalfWritten();
  const was: Texts = {};
  try {
    // (one from before that cannot be put back now: its note is all there is of the old texts)
    if (localStorage.getItem(UNDO_KEY) !== null) return no();
    for (const key of Object.keys(texts)) was[key] = localStorage.getItem(key);
  } catch {
    return 'closed';
  }
  // the note takes room too, as much as the saves at its end, and must be there to the letter before any of them is touched
  let note = back ? noteOf(texts, was) : noteOf(was, texts);
  // (blanks after it: what the way out will take more than this one does)
  if (wayOut) note = note.padEnd(note.length + height(noteOf(wayOut.texts, texts), texts, wayOut.texts) + wayOut.grows - height(note, was, texts));
  if (leaveNote(note)) {
    if (put(texts, play.storage())) {
      dropNote();
      return 'in';
    }
    // Neither end can be reached: another page has taken the play, or the storage takes nothing now. The note stays, and
    // its end is where the next page goes, and this one (settleFirst). It is without the copy: a no on the way in, a yes on the way out
    if (!put(was, play.storage())) return back ? 'in' : no();
  }
  dropNote();
  return no();
}

/**
 * Goes to the end in the note, where a page that died left it half written;
 * true when something was. It is half written where one of the saves is as
 * the note has it, and another is not. Where none is, all of them are at the
 * other end and only the note was left: they stay.
 * A save that is neither what it was nor what it was to be has been written
 * since, by an older build that knows nothing of the note. It stays as it is,
 * and tells nothing of how far that page came.
 *
 * Asked by the page that has taken the play, before it reads the saves
 * again: past the play's own storage (play.ts), so that it finds them
 * changed.
 */
export function undoHalfWritten(): boolean {
  try {
    const note = localStorage.getItem(UNDO_KEY);
    if (note === null || !play.mayWrite()) return false;
    const { was, now } = readNote(note);
    const stands = Object.entries(was).map(([key, text]) => ({ key, text, is: localStorage.getItem(key) }));
    const half = stands.some(({ key, text, is }) => is === text && wordOf(is) !== now[key]);
    const left = stands.flatMap(({ key, text, is }) => (wordOf(is) === now[key] ? [[key, text]] : []));
    if (half && !put(Object.fromEntries(left), localStorage)) return false;
    localStorage.removeItem(UNDO_KEY);
    return half && left.length > 0;
  } catch {
    return false;
  }
}

/** (a note that is damaged tells nothing, and goes) */
function readNote(text: string): Undo {
  try {
    const { was, now } = JSON.parse(text) as Undo;
    if (Object.entries(was).every(([key, one]) => (one === null || typeof one === 'string') && typeof now[key] === 'string')) return { was, now };
  } catch {
    /* as below */
  }
  return { was: {}, now: {} };
}
