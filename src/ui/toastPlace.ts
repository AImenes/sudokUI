// Where the toast stands (App.tsx). The stylesheet puts it at the foot of
// the screen (styles.css, .toast), which on a short phone is where the
// number keys are: a notice there would hide them for its seconds, and the
// one a press that put nothing in gives (gameStore.ts, input) says to hold
// one of them. So a toast over a number key the player can see moves up
// above the keys, or down below them where there is room only there. The
// Multi switch while Multi is on is kept clear as a key is (App.tsx): it
// shows how many cells are selected, and the ✕ that clears them.

/** a box on the screen, in CSS pixels from the viewport's top left */
export interface Span {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

/** room kept between the toast and the keys, and the screen's edge */
export const TOAST_GAP = 8;

/**
 * How far the toast moves up (or down, when negative) from where the
 * stylesheet puts it, to stand clear of the keys: 0 when it covers none,
 * or when it fits neither above them nor below (a screen too small for
 * both; it then stays at the foot, as ever). `keys` are the ones the
 * player can see; `view` is the screen's height.
 */
export function clearOfKeys(toast: Span, keys: Span[], view: number, gap = TOAST_GAP): number {
  // the keys in the toast's columns: a key above or below it stays clear
  const below = keys.filter((k) => k.left < toast.right && k.right > toast.left);
  if (!below.some((k) => k.top < toast.bottom && k.bottom > toast.top)) return 0;
  const top = Math.min(...below.map((k) => k.top));
  const bottom = Math.max(...below.map((k) => k.bottom));
  const height = toast.bottom - toast.top;
  // above them, nearest the foot where toasts are looked for
  if (top - gap - height >= gap) return toast.bottom - (top - gap);
  if (bottom + gap + height <= view - gap) return toast.top - (bottom + gap);
  return 0;
}

/** a key's box, when the player can see it: on the screen, and not under a dialog, the pause card or a bar */
function seen(key: HTMLElement, view: number): Span | null {
  const r = key.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return null;
  const top = Math.max(r.top, 0);
  const bottom = Math.min(r.bottom, view);
  if (bottom <= top) return null;
  // the toast takes no touches (pointer-events: none), so it is passed
  // over here: what is found is what stands over the key, or the key
  const at = document.elementFromPoint((r.left + r.right) / 2, (top + bottom) / 2);
  return at && key.contains(at) ? { top: r.top, bottom: r.bottom, left: r.left, right: r.right } : null;
}

/**
 * Moves the toast clear of the number keys the player can see, or back to
 * the stylesheet's place when it covers none. Its own entry animation
 * slides it up 8 px, which its box is measured without.
 */
export function placeToast(toast: HTMLElement, keys: Iterable<HTMLElement>): void {
  toast.style.bottom = '';
  if (typeof document.elementFromPoint !== 'function') return;
  const style = getComputedStyle(toast);
  const at = parseFloat(style.bottom);
  if (!Number.isFinite(at)) return;
  const slide = typeof DOMMatrixReadOnly === 'function' && style.transform && style.transform !== 'none' ? new DOMMatrixReadOnly(style.transform).m42 : 0;
  const r = toast.getBoundingClientRect();
  const box = { top: r.top - slide, bottom: r.bottom - slide, left: r.left, right: r.right };
  const view = window.innerHeight;
  const shown: Span[] = [];
  for (const key of keys) {
    const s = seen(key, view);
    if (s) shown.push(s);
  }
  const lift = clearOfKeys(box, shown, view);
  if (lift) toast.style.bottom = `${at + lift}px`;
}
