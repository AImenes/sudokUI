// What the pictures show, as this device last left it: the Share dialog's
// three ticks for the board's picture (ShareImage.tsx), whose footer tick
// also governs the sudokui.app line on the picture of the rating gauge,
// in the Import dialog (Dialogs.tsx, RatingStack) and on the rating page
// (src/ratePage/ratePage.ts), each with a tick of its own for it: one
// remembered switch for all of them. Kept on this device only, in its
// storage; nothing of it is sent. And whether the device's share sheet
// takes a picture, so a link can be named for the way it will go. Kept
// apart from React, so the rating page can use it without the app.
import { canShareFile } from './send';

/** where the ticks are remembered, on this device only; the footer's tick also governs the sudokui.app line on the picture of the rating gauge, which the Import dialog and the rating page each have a tick of their own for (keepFooter): one switch for every picture */
export const IMAGE_KEY = 'sudokui-image-v1';

/** what the picture shows: each on until the player turns it off */
export interface ImageChoice {
  /** the candidates or the pencil marks, as the board draws them */
  candidates: boolean;
  colours: boolean;
  footer: boolean;
}

/** the ticks as last left on this device; storage that cannot be read leaves them all on */
export function readChoice(): ImageChoice {
  try {
    const kept = JSON.parse(localStorage.getItem(IMAGE_KEY) ?? '{}') as Partial<ImageChoice> | null;
    return { candidates: kept?.candidates !== false, colours: kept?.colours !== false, footer: kept?.footer !== false };
  } catch {
    return { candidates: true, colours: true, footer: true };
  }
}

/** the Share dialog's three ticks, as the player left them */
export function keepChoice(choice: ImageChoice): void {
  try {
    localStorage.setItem(IMAGE_KEY, JSON.stringify(choice));
  } catch {
    // private browsing or full storage: the choice holds for this dialog only
  }
}

/**
 * The footer's tick alone, as the picture of the rating gauge sets it (the
 * Import dialog's, Dialogs.tsx RatingStack, and the rating page's): the
 * board picture's other ticks stay as they were left, and whatever else
 * the key holds
 */
export function keepFooter(footer: boolean): void {
  let kept: Record<string, unknown> = {};
  try {
    const read = JSON.parse(localStorage.getItem(IMAGE_KEY) ?? '{}') as unknown;
    if (read && typeof read === 'object' && !Array.isArray(read)) kept = read as Record<string, unknown>;
  } catch {
    // unreadable: the tick is written over it
  }
  try {
    localStorage.setItem(IMAGE_KEY, JSON.stringify({ ...kept, footer }));
  } catch {
    // private browsing or full storage: the choice holds for this dialog only
  }
}

/** a PNG of nothing, to ask the device whether its share sheet takes pictures before the real one is made */
const PROBE = typeof File === 'function' ? new File([new Uint8Array(0)], 'sudokui.png', { type: 'image/png' }) : null;

/** the device's share sheet takes pictures: the Import dialog and the rating page name their link for the way it will go before the picture is made */
export const canSharePicture = (): boolean => !!PROBE && canShareFile(PROBE);
