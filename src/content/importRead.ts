// What a text pasted to be imported is, and the puzzle Load puzzle would
// open for it: read the way the Import dialog reads it (src/ui/Dialogs.tsx,
// ImportDialog's doImport), for the dialog's rating (src/ui/importRating.ts)
// and for the rating page (src/ratePage/ratePage.ts), which rates a pasted
// puzzle as Import would open it, on the page, without the app. Nothing
// here touches the game, the store or React, so the page can use it as it
// is; what only the app knows (a daily's or a door's lock, which depends
// on the games the page holds: src/ui/links.ts, linkLock) stays the app's.
import { parsePencilGrid, givensOf, candidateLists } from './textGrid';
import type { TextPosition } from './textGrid';
import { puzzleFromLink, findUrl } from './importLinks';
import type { LinkResult, LinkRefusal } from './importLinks';
import { readAppLink, isAppAddress } from './share';
import type { AppLink } from './share';
import { readPosition } from '../state/positionCode';
import type { PositionRefusal } from '../state/positionCode';

/**
 * What the text in the Import box is, read in the order Load puzzle reads
 * it (ImportDialog's doImport): a position drawn as text (a pencil-mark
 * grid, a HoDoKu library string, or the 81 characters with their
 * candidates); an address of the app's own (sudokui.app, or `host`, this
 * copy's); else whatever src/content/importLinks.ts makes of it, a link
 * from another site or the bare 81 characters, null when nothing.
 */
export type ImportText =
  | { kind: 'grid'; position: TextPosition }
  | { kind: 'app'; link: AppLink }
  | { kind: 'link'; link: LinkResult | null };

export function readImportText(text: string, host: string): ImportText {
  const position = parsePencilGrid(text);
  if (position) return { kind: 'grid', position };
  const url = findUrl(text.trim());
  const own = url && isAppAddress(url, host) && readAppLink(url);
  if (own) return { kind: 'app', link: own };
  return { kind: 'link', link: puzzleFromLink(text) };
}

/**
 * The puzzle Load puzzle would open for a text, dots for its empty cells,
 * and whether Load may bring back a game of it the page holds instead of
 * opening it afresh (keptGame): a position drawn as text, or a position
 * link (#s=) with something put on the board, always opens a new game
 * (importText, loadPosition); a puzzle's string or link brings back the game kept of it.
 */
export interface ImportTarget {
  puzzle: string;
  resumes: boolean;
  /**
   * What Load opens instead where it refuses `puzzle`: the puzzle in a
   * position link's address (/p/, #p=), when the position reads but its
   * givens cannot be played (openAppLink, which then opens the puzzle
   * under it from the start)
   */
  fallback?: ImportTarget;
}

/** a position link's givens, or why the position cannot be read */
function positionGivens(payload: string): string | PositionRefusal {
  const position = readPosition(payload);
  if ('refused' in position) return position.refused;
  return position.cells.map((c) => (c.given ? String(c.value) : '.')).join('');
}

/**
 * The puzzle Load would open for an address of the app's own, leaving a
 * day's lock to the caller: a position link opens its own givens; one that
 * cannot be read, or whose givens Load refuses, leaves the puzzle in its
 * address (openAppLink). A daily's or a door's address without a position
 * names a day, not a puzzle: none.
 */
export function appLinkTarget(link: AppLink): ImportTarget | null {
  const givens = link.position ? positionGivens(link.position) : null;
  const under: ImportTarget | null = !link.daily && !link.advent && link.puzzle ? { puzzle: link.puzzle.cells, resumes: true } : null;
  if (givens === null || givens === 'cut' || givens === 'unreadable') return under;
  return under ? { puzzle: givens, resumes: false, fallback: under } : { puzzle: givens, resumes: false };
}

/** the puzzle Load would open for what was read, a day's lock aside (appLinkTarget); null when none */
export function targetOf(read: ImportText): ImportTarget | null {
  if (read.kind === 'grid') return { puzzle: givensOf(read.position), resumes: false };
  if (read.kind === 'link') return read.link?.ok ? { puzzle: read.link.puzzle, resumes: true } : null;
  return appLinkTarget(read.link);
}

/**
 * Why Load refuses a text before any puzzle is checked, as its dialog
 * says it (src/content/importWords.ts): nothing it can read (the text,
 * which says whether it looks like a pencil-mark grid), another site's
 * link that gives no puzzle, or a position link of the app's own whose
 * entries and marks cannot be read and that names no puzzle under them
 */
export type ReadRefusal = { unread: string } | { link: LinkRefusal } | { position: PositionRefusal };

/**
 * A pasted text as the rating page reads it (src/ratePage/ratePage.ts):
 * the puzzle Load would open, to be checked and rated as Load checks it
 * (`position`: the puzzle is a position link's givens with nothing under
 * them, so a refusal of it is the position's, as openAppLink says it;
 * `day`: that position was shared on a daily's or a door's address, which
 * Load opens instead where it refuses the givens); an address of a daily
 * or a door of the app's own, which names a day rather than a puzzle and
 * opens in the app; or why Load refuses it before checking any puzzle.
 */
export type PageRead =
  | { kind: 'puzzle'; target: ImportTarget; position: boolean; day?: AppLink }
  | { kind: 'day'; link: AppLink }
  | { kind: 'refused'; why: ReadRefusal };

export function readForPage(text: string, host: string): PageRead {
  const read = readImportText(text, host);
  if (read.kind === 'app') {
    const link = read.link;
    const target = appLinkTarget(link);
    if (target) {
      const position = !!link.position && !target.resumes && !target.fallback;
      return { kind: 'puzzle', target, position, ...(position && (link.daily || link.advent) ? { day: link } : {}) };
    }
    if (link.daily || link.advent) return { kind: 'day', link };
    const givens = link.position ? positionGivens(link.position) : 'unreadable';
    return { kind: 'refused', why: { position: givens === 'cut' ? 'cut' : 'unreadable' } };
  }
  const target = targetOf(read);
  if (target) return { kind: 'puzzle', target, position: false };
  if (read.kind === 'link' && read.link && !read.link.ok) {
    const { ok: _ok, ...refusal } = read.link;
    return { kind: 'refused', why: { link: refusal } };
  }
  return { kind: 'refused', why: { unread: text } };
}

/** the kinds of text the box reads, as the dialog's chips name them: the 81 characters, a pencil-mark grid, a link of the app's own, another site's link */
export type TextFormat = 'string' | 'grid' | 'app' | 'site';

/** a cell of the board a text gives: its digit (0 for none), whether it is a given, and the marks the board would draw in it (a candidate mask, 0 for none) */
export interface PreviewCell {
  value: number;
  given: boolean;
  marks: number;
}

/**
 * What the Import dialog draws for a text before Load is pressed
 * (src/ui/ImportPreview.tsx): the board the text gives, its givens, and
 * the placed digits and the marks where the text carries them (a
 * pencil-mark grid's candidates, which Load makes centre marks; a position
 * link's entries and marks, or its candidates where it was shared with
 * auto candidates on); an address of a daily or a door of the app's own,
 * which names a day rather than a board; or why Load reads no puzzle in
 * the text (ReadRefusal). Read as Load reads it (readImportText), the
 * day's lock aside, and without checking that the puzzle can be played:
 * a position whose givens Load refuses opens the puzzle under it instead
 * (appLinkTarget), which the preview does not foresee.
 */
export type TextPreview =
  | { kind: 'board'; format: TextFormat; cells: PreviewCell[]; /** the address the board came by, where it is one of the app's own: a day's lock is the caller's to ask (src/ui/links.ts, linkLock) */ link?: AppLink }
  | { kind: 'day'; format: 'app'; link: AppLink }
  | { kind: 'refused'; why: ReadRefusal };

const givenCells = (puzzle: string): PreviewCell[] =>
  [...puzzle].map((ch) => ({ value: ch >= '1' && ch <= '9' ? Number(ch) : 0, given: ch >= '1' && ch <= '9', marks: 0 }));

export function previewOf(text: string, host: string): TextPreview {
  const read = readImportText(text, host);
  if (read.kind === 'grid') {
    const { values, given, cands } = read.position;
    return {
      kind: 'board',
      format: cands ? 'grid' : 'string',
      cells: values.map((value, i) => ({ value, given: !!value && given[i], marks: value ? 0 : (cands?.[i] ?? 0) }))
    };
  }
  if (read.kind === 'link') {
    const link = read.link;
    if (!link) return { kind: 'refused', why: { unread: text } };
    if (!link.ok) {
      const { ok: _ok, ...refusal } = link;
      return { kind: 'refused', why: { link: refusal } };
    }
    return { kind: 'board', format: link.source === null ? 'string' : link.source === 'sudokui' ? 'app' : 'site', cells: givenCells(link.puzzle) };
  }
  const link = read.link;
  const position = link.position ? readPosition(link.position) : null;
  if (position && !('refused' in position)) {
    // (with auto candidates on, the board draws the candidates the digits leave, less the player's strikes; with them off, the player's own marks)
    const auto = position.autoCandidates ? candidateLists(position.cells, true, 'unknown') : null;
    return {
      kind: 'board',
      format: 'app',
      link,
      cells: position.cells.map((c, i) => ({ value: c.value, given: !!c.value && c.given, marks: c.value ? 0 : auto ? auto[i] : c.corner | c.center }))
    };
  }
  if (link.daily || link.advent) return { kind: 'day', format: 'app', link };
  if (link.puzzle) return { kind: 'board', format: 'app', link, cells: givenCells(link.puzzle.cells) };
  return { kind: 'refused', why: { position: position?.refused === 'cut' ? 'cut' : 'unreadable' } };
}
