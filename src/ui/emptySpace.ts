// The page's empty space (App.tsx): a tap on it clears the selection, the
// way Escape does at a keyboard. A phone has almost no margin round the
// board, so the empty space is all of the page that is nothing else: the
// blank of the top bar, the gaps and backgrounds between and around the
// controls and the Assist box, the margins, a label that does nothing.
//
// Never a control (a tap that misses nothing must do what the control
// does and no more), never the board or what lies over it, never a dialog
// or a notice, and never words the player can select: those are pressed
// to copy or look up a word. A press on the page's own scrollbar is a
// scroll. And a tap, not any touch: the pointer must lift within SLOP_PX
// of where it landed, on empty space both times; a finger that scrolls
// the page ends in a pointercancel and never lifts here at all.
//
// A browser may hand a touch that lands just beside something pressable
// to that thing (Chrome on Android does, within some 16 px). Handed to a
// button, the touch is the button's: it acts, and nothing is cleared, so
// between buttons that stand close a finger finds no empty space at all.
// Handed to the board from the margin beside it, the touch is no cell's
// and the board does nothing with it (Grid.tsx, cellFromEvent): there the
// place is judged by what really lies under the finger, or the margin
// beside the board, all the margin a phone has, would never count.
import { SLOP_PX } from './touchIntent';

/** what is never empty space: a control, the board with its pause card,
 *  Nutella, a dialog and its backdrop, a notice */
const TAKEN = [
  'button',
  'a',
  'input',
  'select',
  'textarea',
  'label',
  'summary',
  '[role="button"]',
  '[role="link"]',
  '[role="switch"]',
  '[role="dialog"]',
  '[role="status"]',
  '[contenteditable]',
  '.grid-wrap',
  '.poodle-wrap',
  '.modal-backdrop',
  '.modal',
  '.toast',
  '.update-bar'
].join(', ');

/** words the player can select (styles.css gives explanations user-select: text; the page itself has none) */
function selectable(el: Element): boolean {
  for (let e: Element | null = el; e; e = e.parentElement) {
    const style = getComputedStyle(e);
    const value = style.userSelect || style.getPropertyValue('-webkit-user-select');
    if (value && value !== 'auto') return value !== 'none';
  }
  return false;
}

/** the point is on the element's own scrollbar: past its content's box, in a box that scrolls */
function onScrollbar(el: Element, x: number, y: number): boolean {
  if (!(el instanceof HTMLElement) || !el.clientWidth) return false;
  const style = getComputedStyle(el);
  if (!/auto|scroll/.test(`${style.overflowX} ${style.overflowY}`)) return false;
  const box = el.getBoundingClientRect();
  return x > box.left + el.clientLeft + el.clientWidth || y > box.top + el.clientTop + el.clientHeight;
}

/** the pointer is on the page's empty space */
export function emptySpace(target: EventTarget | null, x: number, y: number): boolean {
  if (!(target instanceof Element)) return false;
  // a touch the browser handed to the board from beside it (above): what lies under the finger tells
  const at = target.closest('.grid-wrap') ? document.elementFromPoint(x, y) : target;
  return !!at && !at.closest(TAKEN) && !selectable(at) && !onScrollbar(at, x, y);
}

/** where a pointer landed on empty space, and which pointer */
export interface Landing {
  id: number;
  x: number;
  y: number;
}

/** what a pointer event tells of itself here */
interface Pointer {
  target: EventTarget | null;
  pointerId: number;
  clientX: number;
  clientY: number;
  isPrimary: boolean;
  button: number;
}

/** a press that may become a tap on empty space: the first finger or the
 *  main mouse button, landing on it; null for any other */
export function landing(e: Pointer): Landing | null {
  return e.isPrimary && e.button === 0 && emptySpace(e.target, e.clientX, e.clientY) ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null;
}

/** the pointer that landed lifts as a tap: the same one, still on empty space, within the slop */
export function lifted(down: Landing | null, e: Pointer): boolean {
  return !!down && down.id === e.pointerId && stillHere(down, e.clientX, e.clientY) && emptySpace(e.target, e.clientX, e.clientY);
}

/** within SLOP_PX of the landing: a tap in the making, not a drag */
export function stillHere(down: { x: number; y: number }, x: number, y: number): boolean {
  return Math.hypot(x - down.x, y - down.y) <= SLOP_PX;
}
