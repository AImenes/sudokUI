// Sending a link or a line to someone (the win screen's challenge and
// daily line, the Share dialog's Share): on a phone or a tablet, the
// device's own share sheet (navigator.share), which puts it in a chat in
// one tap; elsewhere, and wherever the sheet is missing or refuses, the
// clipboard, as before. The Share dialog offers both where there is a
// sheet, Share and Copy side by side (canShareText), for its link and its
// text alike. A picture of the board (the Share dialog's image) goes the
// same way as a file: the sheet on a phone or a tablet that shares files,
// and beside it a file saved; else the player copies it or saves it. Nothing goes to
// sudokui.app: the sheet hands it to the app the player picks. What the
// caller makes of the outcome is its own: the dialogs count a link or a
// picture that went as a share, by kind and way only
// (src/state/telemetry.ts, shared).

/**
 * How long, in ms, after a button gives way to something else in its
 * place (Reveal rating to the rating's link and tick, Reveal the crux to
 * the link that slides into its row), a click there is taken for the
 * second half of a double click or a double tap on the button, and does
 * nothing: the double-click time most systems use. A picture saved or a
 * page left because a finger tapped twice is one nobody asked for.
 */
export const SETTLE_MS = 500;

/**
 * The press on a button that gave way to something in its place: when the
 * browser took it (its Event.timeStamp, on the clock every event's time is
 * on) and the count of its click (detail: 1 for a click, 2 for a double
 * click's second, 0 for a key's). None yet: { at: -Infinity, count: 0 }.
 */
export interface Press {
  at: number;
  count: number;
}

/**
 * Whether a click where the button was is the second half of a double
 * press on it (SETTLE_MS), and so should do nothing. Judged by when the
 * browser took each press, never by when the handler runs: on a busy or
 * slow device the second click of a double click is handled long after
 * it was made, and would pass a clock read in the handler. A click the
 * browser counts one more than the last of a run begun on the button (a
 * double click's second, a triple's third) is one too, however slowly the
 * player's system lets a double click be made. `key`: the click came
 * from a key on the control itself (Enter, Space), which the caller
 * judges; it ends any run. Each click passed here moves the run on.
 */
export function secondHalf(press: Press, click: { timeStamp: number; detail: number }, key = false): boolean {
  const inRun = press.count > 0 && click.detail === press.count + 1;
  press.count = inRun ? click.detail : 0;
  return inRun || (!key && click.timeStamp - press.at < SETTLE_MS);
}

/** what became of the text or the picture */
export type Sent = 'shared' | 'copied' | 'saved' | 'cancelled' | 'failed';

/** a touch screen is the main way in: a phone or a tablet, not a laptop with a touch screen */
function touchFirst(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
}

/**
 * Hands the text on. Called straight from a tap: the share sheet opens only
 * while the browser still counts the tap, so nothing may be awaited before
 * this. A line with its link inside (a challenge, the daily's line) goes as
 * text, so a chat previews the link; a bare link goes as a link, which an
 * iPhone hands on as one (AirDrop opens it, the sheet shows its page).
 */
export async function sendText(text: string, as: 'text' | 'url' = 'text'): Promise<Sent> {
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  if (nav && touchFirst() && typeof nav.share === 'function') {
    const data: ShareData = as === 'url' ? { url: text } : { text };
    if (typeof nav.canShare !== 'function' || nav.canShare(data)) {
      try {
        await nav.share(data);
        return 'shared';
      } catch (e) {
        // the player closed the sheet, or tapped again while it opened:
        // nothing more to do, and nothing copied behind their back
        if (e instanceof Error && (e.name === 'AbortError' || e.name === 'InvalidStateError')) return 'cancelled';
        // the sheet refused (not allowed here): the clipboard
      }
    }
  }
  return copyText(text);
}

/**
 * A touch-first device whose share sheet takes a link or a line of text:
 * the Share dialog offers the sheet first there, and Copy beside it;
 * elsewhere Copy alone. The same question sendText asks before it opens
 * the sheet, asked ahead with a link or a word of no one's.
 */
export function canShareText(as: 'text' | 'url' = 'text'): boolean {
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  if (!nav || !touchFirst() || typeof nav.share !== 'function') return false;
  if (typeof nav.canShare !== 'function') return true;
  try {
    return nav.canShare(as === 'url' ? { url: 'https://sudokui.app/' } : { text: 'sudokUI' });
  } catch {
    return false;
  }
}

/** puts the text on the clipboard: for what a person pastes into another tool, never a sheet */
export async function copyText(text: string): Promise<Sent> {
  const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
  if (!clipboard) return 'failed';
  try {
    await clipboard.writeText(text);
    return 'copied';
  } catch {
    return 'failed';
  }
}

/**
 * The text on the clipboard, for the Import dialog's Paste (Dialogs.tsx,
 * ImportDialog), or null where the browser hands none over: it has no way
 * to read the clipboard, the player or the browser said no to the
 * question it asks, or the clipboard holds no text. Called straight from
 * the press: a browser lets a page read the clipboard only while it still
 * counts the tap, and some ask the player first (a "Paste" bubble, a
 * permission). The text stays on the device: it goes into the dialog's
 * box, as a paste by hand does, and nowhere else.
 */
export async function readClipboard(): Promise<string | null> {
  const clipboard = typeof navigator !== 'undefined' ? navigator.clipboard : undefined;
  if (typeof clipboard?.readText !== 'function') return null;
  try {
    const text = await clipboard.readText();
    return text.trim() ? text : null;
  } catch {
    return null;
  }
}

/** a touch-first device whose share sheet takes this file */
export function canShareFile(file: File): boolean {
  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  if (!nav || !touchFirst() || typeof nav.share !== 'function' || typeof nav.canShare !== 'function') return false;
  try {
    return nav.canShare({ files: [file] });
  } catch {
    return false;
  }
}

/**
 * Hands a file on: the share sheet on a touch device that shares files,
 * else a download. Called straight from a tap with the file already made:
 * the sheet opens only while the browser still counts the tap, so nothing
 * may be awaited before this. A closed sheet is the player's answer, and
 * nothing is saved behind their back; a sheet that refuses saves it.
 */
export async function sendFile(file: File): Promise<Sent> {
  if (canShareFile(file)) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (e) {
      if (e instanceof Error && (e.name === 'AbortError' || e.name === 'InvalidStateError')) return 'cancelled';
    }
  }
  return saveFile(file);
}

/** saves the file where the browser puts downloads, under its own name */
export function saveFile(file: File): Sent {
  if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return 'failed';
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  // the download has its own copy once it starts
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return 'saved';
}

/** the clipboard can take a picture: a browser with ClipboardItem and clipboard.write */
export function canCopyImage(): boolean {
  return typeof ClipboardItem === 'function' && typeof navigator !== 'undefined' && typeof navigator.clipboard?.write === 'function';
}

/** puts a PNG on the clipboard, for pasting into a post or a chat on a computer */
export async function copyImage(png: Blob): Promise<Sent> {
  if (!canCopyImage()) return 'failed';
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
    return 'copied';
  } catch {
    return 'failed';
  }
}
