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
// way, a note with the old texts stands beside them until the last one is
// in. The next page that plays finds it, and puts them back. Nothing is
// written without that note: where it finds no room, the answer is no.
import type { StateStorage } from 'zustand/middleware';
import { play, SAVES } from './play';

/** the text each save is to have, by its key; null: no save */
export type Texts = Record<string, string | null>;

/** `full`: the browser did not take it all; `closed`: it keeps nothing for this site. Nothing has changed then */
export type Written = 'in' | 'full' | 'closed';

export const UNDO_KEY = 'sudokui-undo-v1';
const PROBE_KEY = 'sudokui-probe';

/** the old texts, and a word for each new one */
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

function leaveNote(was: Texts, texts: Texts): boolean {
  const now = Object.fromEntries(Object.entries(texts).map(([key, text]) => [key, wordOf(text)]));
  return put({ [UNDO_KEY]: JSON.stringify({ was, now } satisfies Undo) }, play.storage());
}
const dropNote = (): boolean => put({ [UNDO_KEY]: null }, play.storage());

/**
 * All of them, or none. Only the page that holds the play writes, and what
 * it has in memory is its caller's to change, once they are in.
 */
export function writeTogether(texts: Texts): Written {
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
  // the note takes room too, as much as the saves had, and must be there to the letter before any of them is touched
  if (leaveNote(was, texts)) {
    if (put(texts, play.storage())) {
      dropNote();
      return 'in';
    }
    // (where this page has lost the play, the note stays for the one that has it)
    if (!put(was, play.storage())) return no();
  }
  dropNote();
  return no();
}

/**
 * Puts back what a page that died left half written; true when something
 * was. Half of it was in where one of the saves is still as it was before.
 * Where none is, all of them were in and only the note was left: they stay.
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
